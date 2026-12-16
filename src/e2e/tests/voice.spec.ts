// 0000025 REQ-004: proximity voice between two near browsers and a far browser (ADR-0036).
// The Chromium project runs with fake media devices, so each browser sends a test tone and no person grants access.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { signIn, type TestUser } from "../auth/signIn";

/** AC-2: the near browsers list each other within this time. */
const LINK_WITHIN_MS = 10_000;
/** The WCAG rule sets of 0000011 REQ-005. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

function newCanvasId(): string {
  return `voice-${randomBytes(5).toString("hex")}`;
}

function voicePanel(page: Page) {
  return page.getByRole("region", { name: "Voice" });
}

function talkingWith(page: Page) {
  return voicePanel(page).getByRole("list", { name: "Talking with" });
}

async function share(owner: Page, email: string): Promise<void> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  if ((await panel.getByLabel("Email").count()) === 0) {
    await panel.getByRole("button", { name: "Share" }).click();
  }
  await panel.getByLabel("Email").fill(email);
  await panel.getByLabel("Role").selectOption("editor");
  await panel.getByRole("button", { name: "Invite" }).click();
  await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(email);
}

async function joinVoice(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Voice", exact: true }).click();
  await expect(voicePanel(page)).toBeVisible();
  await voicePanel(page).getByRole("button", { name: "Join voice" }).click();
  await expect(voicePanel(page).getByRole("button", { name: "Leave voice" })).toBeVisible();
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

test.describe("0000025 proximity voice in the browser", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext({ permissions: ["microphone"] });
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: "Add sticky" })).toBeVisible();
    // Reset view turns on once the canvas scene runs. Before that, the Canvas view drops pan keys (ADR-0067).
    await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
    return page;
  }

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("REQ-004: near browsers link in voice and a far browser talks with nobody", async ({ browser, browserName }) => {
    // Only Chromium offers a fake microphone that sends a test tone (ADR-0137).
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "bob@example.test");
    await share(alice, "carol@example.test");
    const bob = await open(browser, "bob", canvasId);
    const carol = await open(browser, "carol", canvasId);

    // Carol pans 1,200 screen pixels at zoom 1, so her view centre lies past the 1,000-unit link radius.
    const region = carol.getByRole("region", { name: "Canvas view" });
    await region.focus();
    for (let i = 0; i < 6; i += 1) await carol.keyboard.press("Shift+ArrowRight");

    // AC-1: the panel before join shows the note and Join voice.
    await alice.getByRole("button", { name: "Voice", exact: true }).click();
    await expect(voicePanel(alice).getByText(/Voice links your browser directly/)).toBeVisible();
    await expect(voicePanel(alice).getByRole("button", { name: "Join voice" })).toBeVisible();
    await alice.getByRole("button", { name: "Voice", exact: true }).click();

    for (const page of [alice, bob, carol]) await joinVoice(page);

    // AC-2: Alice and Bob list each other. Carol reads the empty text.
    await expect(talkingWith(alice).getByRole("listitem")).toHaveText(["bob"], { timeout: LINK_WITHIN_MS });
    await expect(talkingWith(bob).getByRole("listitem")).toHaveText(["alice"], { timeout: LINK_WITHIN_MS });
    await expect(voicePanel(carol).getByText("Nobody nearby in voice")).toBeVisible();
    await expect(talkingWith(carol).getByRole("listitem")).toHaveCount(0);
    expect(await blockingViolations(alice)).toEqual([]);

    // Mute marks the button pressed. Leave returns the panel to Join voice.
    const mute = voicePanel(alice).getByRole("button", { name: "Mute" });
    await mute.click();
    await expect(mute).toHaveAttribute("aria-pressed", "true");
    await voicePanel(alice).getByRole("button", { name: "Leave voice" }).click();
    await expect(voicePanel(alice).getByRole("button", { name: "Join voice" })).toBeVisible();
    await expect(voicePanel(bob).getByText("Nobody nearby in voice")).toBeVisible({ timeout: LINK_WITHIN_MS });
  });
});
