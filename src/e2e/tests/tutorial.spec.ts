// REQ-003 AC-3 of 0000026: two browsers on one canvas, one following the tutorial.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { signIn, type TestUser } from "../auth/signIn";

/** NFR-002: a canvas change shows "Step complete" within this time. */
const STEP_TIMEOUT = 1000;
/** The time a change in one browser may take to show in the other. */
const SYNC_TIMEOUT = 1000;
// 0000029: Chromium sends a test tone from fake devices, so no person grants the microphone.
// The flags change nothing for the tests that never join voice.
test.use({
  launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
});

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) {
    suffix += letters[Math.floor(Math.random() * letters.length)];
  }
  return `e2e-${suffix}`;
}

async function openCanvas(
  browser: Browser,
  canvasId: string,
  user: TestUser = "alice",
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, user, `/c/${canvasId}`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  return { context, page };
}

async function addDomainEvent(page: Page, text: string): Promise<void> {
  await page.getByLabel("Sticky kind").selectOption({ label: "Domain event" });
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

async function blockingIssues(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

function stickyLabels(page: Page): Locator {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

test.describe("0000026 tutorial in the browser", () => {
  test("req-003-tutorial-panel AC-3: one browser follows every step while another sees the work", async ({
    browser,
  }) => {
    const canvasId = randomCanvasId();
    const learner = await openCanvas(browser, canvasId);
    const peer = await openCanvas(browser, canvasId);
    const page = learner.page;
    const panel = page.getByRole("region", { name: "Tutorial" });

    await page.getByRole("button", { name: "Tutorial" }).click();
    await expect(panel).toContainText("Step 1 of 23");
    expect(await blockingIssues(page)).toEqual([]);

    await panel.getByRole("button", { name: "Start" }).click();
    await expect(panel).toContainText("Step 2 of 23");
    // A new canvas opens at Big Picture, so the phase step is complete at once.
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Step 3 of 23");
    await expect(panel).toContainText("Not done yet");
    await addDomainEvent(page, "Order placed");
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    expect(await blockingIssues(page)).toEqual([]);
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Step 4 of 23");
    for (const text of ["Payment taken", "Order shipped", "Order delivered", "Invoice sent"]) {
      await addDomainEvent(page, text);
    }
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Step 5 of 23");
    const move = page.getByRole("button", { name: "Move Domain event: Order placed", exact: true });
    await move.click();
    await move.press("Shift+ArrowRight");
    await move.press("Enter");
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Step 6 of 23");
    await expect(panel).toContainText("Enforce the timeline");

    await expect(stickyLabels(peer.page)).toHaveCount(5, { timeout: SYNC_TIMEOUT });
    await expect(stickyLabels(peer.page)).toContainText([
      "Domain event: Order placed",
      "Domain event: Payment taken",
      "Domain event: Order shipped",
      "Domain event: Order delivered",
      "Domain event: Invoice sent",
    ]);

    // A reload keeps the current step (REQ-004).
    await page.reload();
    await expect(page.getByRole("status")).toHaveText("Connected");
    await page.getByRole("button", { name: "Tutorial" }).click();
    await expect(panel).toContainText("Step 6 of 23");

    await learner.context.close();
    await peer.context.close();
  });

  test("0000027 req-001-big-picture-steps AC-3: a peer's hotspot completes the learner's step", async ({
    browser,
  }) => {
    const canvasId = randomCanvasId();
    const learner = await openCanvas(browser, canvasId);
    const peer = await openCanvas(browser, canvasId);
    const page = learner.page;
    const panel = page.getByRole("region", { name: "Tutorial" });

    await page.getByRole("button", { name: "Tutorial" }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    // Skip to the hotspot step. Step 2 completes at once on a new Big Picture canvas.
    await panel.getByRole("button", { name: "Next" }).click();
    for (let step = 3; step < 8; step += 1) {
      await panel.getByRole("button", { name: "Skip step" }).click();
    }
    await expect(panel).toContainText("Step 8 of 23");
    await expect(panel).toContainText("Mark hotspots");
    await expect(panel).toContainText("Not done yet");

    await peer.page.getByLabel("Sticky kind").selectOption({ label: "Hotspot" });
    await peer.page.getByLabel("Sticky text").fill("Who approves refunds?");
    await peer.page.getByRole("button", { name: "Add sticky" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(page.getByTestId("tutorial-section")).toHaveText("Process Modelling");
    await page.getByLabel("Phase").selectOption({ label: "Process Modelling" });
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Add a command");
    await page.getByLabel("Sticky kind").selectOption({ label: "Command" });
    await page.getByLabel("Sticky text").fill("Place order");
    await page.getByRole("button", { name: "Add sticky" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    expect(await blockingIssues(page)).toEqual([]);

    await learner.context.close();
    await peer.context.close();
  });

  test("0000028 req-003-presence-step AC-1: the owner shares, sees a second person, and reads the history", async ({
    browser,
  }) => {
    const canvasId = randomCanvasId();
    const owner = await openCanvas(browser, canvasId);
    const page = owner.page;
    const panel = page.getByRole("region", { name: "Tutorial" });

    await page.getByRole("button", { name: "Tutorial" }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    // Skip each session step. A step with no check offers Next only.
    while (!((await panel.textContent()) ?? "").includes("Share the canvas")) {
      const skip = panel.getByRole("button", { name: "Skip step" });
      await ((await skip.count()) > 0 ? skip : panel.getByRole("button", { name: "Next" })).click();
    }
    await expect(panel).toContainText("Step 17 of 23");
    await expect(page.getByTestId("tutorial-section")).toHaveText("Collaboration");
    await expect(panel).toContainText("Not done yet");

    const sharing = page.getByRole("region", { name: "Sharing" });
    await sharing.getByRole("button", { name: "Share" }).click();
    await sharing.getByLabel("Email").fill("bob@example.test");
    await sharing.getByLabel("Role").selectOption("editor");
    await sharing.getByRole("button", { name: "Invite" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("See who is here");
    await expect(panel).toContainText("Not done yet");
    const guest = await openCanvas(browser, canvasId, "bob");
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    expect(await blockingIssues(page)).toEqual([]);
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Read the history");
    await expect(panel).toContainText("Not done yet");
    await page.getByRole("button", { name: "History" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();
    await expect(panel).toContainText("Step 20 of 23");
    await expect(page.getByTestId("tutorial-section")).toHaveText("Proximity");

    await owner.context.close();
    await guest.context.close();
  });
});

test.describe("0000029 proximity tutorial in the browser", () => {
  test("req-003-voice-step AC-1: the learner sends a chat message and joins voice", async ({ browser }) => {
    const context = await browser.newContext({ permissions: ["microphone"] });
    const page = await context.newPage();
    await signIn(page, "alice", `/c/${randomCanvasId()}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    const panel = page.getByRole("region", { name: "Tutorial" });

    await page.getByRole("button", { name: "Tutorial" }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    while (!((await panel.textContent()) ?? "").includes("Send a chat message")) {
      const skip = panel.getByRole("button", { name: "Skip step" });
      await ((await skip.count()) > 0 ? skip : panel.getByRole("button", { name: "Next" })).click();
    }
    await expect(panel).toContainText("Step 21 of 23");
    await expect(page.getByTestId("tutorial-section")).toHaveText("Proximity");
    await expect(panel).toContainText("Not done yet");

    await page.getByRole("button", { name: "Chat", exact: true }).click();
    const chat = page.getByRole("region", { name: "Chat" });
    await chat.getByRole("textbox", { name: "Message" }).fill("Who owns refunds?");
    await chat.getByRole("button", { name: "Send" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Join voice");
    await expect(panel).toContainText("Not done yet");
    await page.getByRole("button", { name: "Voice", exact: true }).click();
    const voice = page.getByRole("region", { name: "Voice" });
    await voice.getByRole("button", { name: "Join voice" }).click();
    await expect(voice.getByRole("button", { name: "Leave voice" })).toBeVisible();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    expect(await blockingIssues(page)).toEqual([]);
    await voice.getByRole("button", { name: "Leave voice" }).click();
    await panel.getByRole("button", { name: "Next" }).click();
    await expect(panel).toContainText("Step 23 of 23");

    await context.close();
  });
});
