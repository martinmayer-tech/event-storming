// REQ-003 AC-3 of 0000026: two browsers on one canvas, one following the tutorial.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { chooseRole, closeShare, pickFormat, chooseKind } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

/** NFR-002: a canvas change shows "Step complete" within this time. */
const STEP_TIMEOUT = 1000;
/** The time a change in one browser may take to show in the other. */
const SYNC_TIMEOUT = 1000;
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
  await chooseKind(page.getByLabel("Sticky kind"), "Domain event");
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

    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await expect(panel).toContainText("Step 1 of 27");
    await expect(panel).toContainText("milestones");
    expect(await blockingIssues(page)).toEqual([]);

    await panel.getByRole("button", { name: "Start" }).click();
    await expect(panel).toContainText("Step 2 of 27");
    // A new canvas opens at Big Picture, so the format step is complete at once.
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    // 0000176: the board starts from milestones, not a blank board.
    await expect(panel).toContainText("Step 3 of 27");
    await expect(panel).toContainText("Start from milestones");
    await expect(panel).toContainText("Not done yet");
    await panel.getByRole("button", { name: "Add milestones" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await expect(panel.getByRole("button", { name: "Add milestones" })).toHaveCount(0);
    expect(await blockingIssues(page)).toEqual([]);
    await panel.getByRole("button", { name: "Next" }).click();

    // The hotspot hold belongs to the Workshop panel, which the workshop spec covers.
    await expect(panel).toContainText("Step 4 of 27");
    await expect(panel).toContainText("Hold hotspots back");
    await panel.getByRole("button", { name: "Skip step" }).click();

    await expect(panel).toContainText("Step 5 of 27");
    await expect(panel).toContainText("Not done yet");
    for (const text of ["Order placed", "Payment taken", "Order shipped", "Order delivered", "Invoice sent"]) {
      await addDomainEvent(page, text);
    }
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Step 6 of 27");
    await expect(panel).toContainText("Enforce the timeline");
    for (const name of ["Order placed", "Payment taken"]) {
      const move = page.getByRole("button", { name: `Move Domain event: ${name}`, exact: true });
      await move.click();
      await move.press("Shift+ArrowRight");
      await move.press("Enter");
    }
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Step 7 of 27");
    await expect(panel).toContainText("Mark pivotal events and lanes");

    // Four milestones and five events reach the peer.
    await expect(stickyLabels(peer.page)).toHaveCount(9, { timeout: SYNC_TIMEOUT });
    await expect(stickyLabels(peer.page)).toContainText([
      "Domain event: Need noticed",
      "Domain event: Commitment made",
      "Domain event: Service delivered",
      "Domain event: Payment settled",
      "Domain event: Order placed",
      "Domain event: Payment taken",
      "Domain event: Order shipped",
      "Domain event: Order delivered",
      "Domain event: Invoice sent",
    ]);

    // A reload keeps the current step (REQ-004).
    await page.reload();
    await expect(page.getByRole("status")).toHaveText("Connected");
    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await expect(panel).toContainText("Step 7 of 27");

    await learner.context.close();
    await peer.context.close();
  });

  test("0000027 req-001-big-picture-steps AC-3: a peer's hotspot and opportunity complete the learner's step", async ({
    browser,
  }) => {
    const canvasId = randomCanvasId();
    const learner = await openCanvas(browser, canvasId);
    const peer = await openCanvas(browser, canvasId);
    const page = learner.page;
    const panel = page.getByRole("region", { name: "Tutorial" });

    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    // Skip to the problems step. Step 2 completes at once on a new Big Picture canvas.
    await panel.getByRole("button", { name: "Next" }).click();
    for (let step = 3; step < 10; step += 1) {
      await panel.getByRole("button", { name: "Skip step" }).click();
    }
    await expect(panel).toContainText("Step 10 of 27");
    await expect(panel).toContainText("Find problems and opportunities");
    await expect(panel).toContainText("Not done yet");

    await chooseKind(peer.page.getByLabel("Sticky kind"), "Hotspot");
    await peer.page.getByLabel("Sticky text").fill("Who approves refunds?");
    await peer.page.getByRole("button", { name: "Add sticky" }).click();
    await expect(panel).toContainText("Not done yet");
    await chooseKind(peer.page.getByLabel("Sticky kind"), "Opportunity");
    await peer.page.getByLabel("Sticky text").fill("Refund in one click");
    await peer.page.getByRole("button", { name: "Add sticky" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    // The vote and wrap-up steps need the owner's Workshop panel, so the learner skips them here.
    for (const title of ["Vote on what matters", "Check the result"]) {
      await expect(panel).toContainText(title);
      await panel.getByRole("button", { name: "Skip step" }).click();
    }

    await expect(page.getByTestId("tutorial-section")).toHaveText("Process Modelling");
    await pickFormat(page, "Process Modelling");
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    await expect(panel).toContainText("Add a command");
    await chooseKind(page.getByLabel("Sticky kind"), "Command");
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

    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    // Skip each session step. A step with no check offers Next only.
    while (!((await panel.textContent()) ?? "").includes("Share the canvas")) {
      const skip = panel.getByRole("button", { name: "Skip step" });
      await ((await skip.count()) > 0 ? skip : panel.getByRole("button", { name: "Next" })).click();
    }
    await expect(panel).toContainText("Step 21 of 27");
    await expect(page.getByTestId("tutorial-section")).toHaveText("Collaboration");
    await expect(panel).toContainText("Not done yet");

    const sharing = page.getByRole("region", { name: "Sharing" });
    await sharing.getByRole("button", { name: "Share" }).click();
    await sharing.getByLabel("Email").fill("bob@example.test");
    await chooseRole(sharing, "editor");
    await sharing.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    // The share dialog is modal, so it closes before the learner goes back to the tutorial.
    await closeShare(page);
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
    await expect(panel).toContainText("Step 24 of 27");
    await expect(page.getByTestId("tutorial-section")).toHaveText("Proximity");

    await owner.context.close();
    await guest.context.close();
  });
});

/** 0000030 NFR-001: the voice step completes within this time of a second person joining near. */
const HEARD_TIMEOUT = 10_000;

test.describe("0000029 proximity tutorial in the browser", () => {
  test("0000030 req-002-voice-step-check AC-3: the voice step completes once a second person hears the learner", async ({
    browser,
    browserName,
  }) => {
    // Only Chromium offers a fake microphone that sends a test tone (ADR-0137).
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    const canvasId = randomCanvasId();
    const learnerContext = await browser.newContext({ permissions: ["microphone"] });
    const page = await learnerContext.newPage();
    await signIn(page, "alice", `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    const panel = page.getByRole("region", { name: "Tutorial" });

    const sharing = page.getByRole("region", { name: "Sharing" });
    await sharing.getByRole("button", { name: "Share" }).click();
    await sharing.getByLabel("Email").fill("bob@example.test");
    await chooseRole(sharing, "editor");
    await sharing.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(sharing.getByRole("list", { name: "Pending invites" })).toContainText("bob@example.test");
    await closeShare(page);

    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    while (!((await panel.textContent()) ?? "").includes("Send a chat message")) {
      const skip = panel.getByRole("button", { name: "Skip step" });
      await ((await skip.count()) > 0 ? skip : panel.getByRole("button", { name: "Next" })).click();
    }
    await expect(panel).toContainText("Step 25 of 27");
    await expect(page.getByTestId("tutorial-section")).toHaveText("Proximity");
    await expect(panel).toContainText("Not done yet");

    await page.getByRole("button", { name: "Chat", exact: true }).click();
    const chat = page.getByRole("region", { name: "Chat" });
    await chat.getByRole("textbox", { name: "Message" }).fill("Who owns refunds?");
    await chat.getByRole("button", { name: "Send" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await panel.getByRole("button", { name: "Next" }).click();

    // AC-1: joining voice alone leaves the step open.
    await expect(panel).toContainText("Join voice");
    await expect(panel).toContainText("second person");
    const voice = page.getByRole("region", { name: "Voice" });
    await page.getByRole("button", { name: "Voice", exact: true }).click();
    await voice.getByRole("button", { name: "Join voice" }).click();
    await expect(voice.getByRole("button", { name: "Leave voice" })).toBeVisible();
    await page.waitForTimeout(2_000);
    await expect(panel).toContainText("Not done yet");
    await expect(panel.getByRole("button", { name: "Skip step" })).toBeVisible();

    // AC-3: a second person joins voice near the learner, and their browser receives the audio.
    const listenerContext = await browser.newContext({ permissions: ["microphone"] });
    const listener = await listenerContext.newPage();
    await signIn(listener, "bob", `/c/${canvasId}`);
    await expect(listener.getByRole("status")).toHaveText("Connected");
    const listenerVoice = listener.getByRole("region", { name: "Voice" });
    await listener.getByRole("button", { name: "Voice", exact: true }).click();
    await listenerVoice.getByRole("button", { name: "Join voice" }).click();
    await expect(listenerVoice.getByRole("button", { name: "Leave voice" })).toBeVisible();
    await expect(panel).toContainText("Step complete", { timeout: HEARD_TIMEOUT });
    expect(await blockingIssues(page)).toEqual([]);

    await voice.getByRole("button", { name: "Leave voice" }).click();
    await panel.getByRole("button", { name: "Next" }).click();
    await expect(panel).toContainText("Step 27 of 27");

    await listenerContext.close();
    await learnerContext.close();
  });
});

test.describe("0000031 tutorial actions survive a reload", () => {
  test("req-001-saved-step-actions AC-3: the history step stays complete after a reload", async ({ browser }) => {
    const { context, page } = await openCanvas(browser, randomCanvasId());
    const panel = page.getByRole("region", { name: "Tutorial" });

    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    while (!((await panel.textContent()) ?? "").includes("Read the history")) {
      const skip = panel.getByRole("button", { name: "Skip step" });
      await ((await skip.count()) > 0 ? skip : panel.getByRole("button", { name: "Next" })).click();
    }
    await expect(panel).toContainText("Not done yet");
    // The skips above can meet the server's rate limit, so the reload waits until the history action is saved.
    const saved = page.waitForResponse(
      (response) =>
        response.url().includes("/tutorial-progress") &&
        response.request().method() === "PUT" &&
        response.ok() &&
        (response.request().postData() ?? "").includes("history-opened"),
      { timeout: 30_000 },
    );
    await page.getByRole("button", { name: "History" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await saved;

    await page.reload();
    await expect(page.getByRole("status")).toHaveText("Connected");
    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await expect(panel).toContainText("Read the history");
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    await expect(panel.getByRole("button", { name: "Next" })).toBeEnabled();

    await context.close();
  });
});

test.describe("0000032 tutorial progress on the sync server", () => {
  test("req-001-server-progress AC-3: a second browser resumes at the saved step", async ({ browser }) => {
    const canvasId = randomCanvasId();
    const first = await openCanvas(browser, canvasId);
    const panel = first.page.getByRole("region", { name: "Tutorial" });

    await first.page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await panel.getByRole("button", { name: "Start" }).click();
    while (!((await panel.textContent()) ?? "").includes("Read the history")) {
      const skip = panel.getByRole("button", { name: "Skip step" });
      await ((await skip.count()) > 0 ? skip : panel.getByRole("button", { name: "Next" })).click();
    }
    // The save after the History action reaches the server before the second browser starts.
    const saved = first.page.waitForResponse(
      (response) => response.url().endsWith("/tutorial-progress") && response.request().method() === "PUT",
    );
    await first.page.getByRole("button", { name: "History" }).click();
    await expect(panel).toContainText("Step complete", { timeout: STEP_TIMEOUT });
    expect((await saved).status()).toBe(204);

    // A new context holds no localStorage, so the step comes from the server.
    const second = await openCanvas(browser, canvasId);
    const secondPanel = second.page.getByRole("region", { name: "Tutorial" });
    await second.page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await expect(secondPanel).toContainText("Read the history");
    await expect(secondPanel).toContainText("Step complete", { timeout: STEP_TIMEOUT });

    await second.context.close();
    await first.context.close();
  });
});
