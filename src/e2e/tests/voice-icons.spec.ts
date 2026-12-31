// 0000219: voice icons on the board (ADR-0218). Each person in nearby voice shows as an icon, and the
// icon is their voice position for voice and nearby chat. The Chromium project runs with fake media
// devices, so each browser sends a test tone and no person grants access.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { HOME_OFFSET, openStickies } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";
import { chatPanel, chatRows, joinVoice, openChat, sendChat, share, talkingWith, voicePanel } from "../voice/panel";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
const SHOT_DIR = process.env.E2E_SHOT_DIR;
/** Two pages see each other's moves within this time. */
const SEEN_WITHIN_MS = 10_000;

interface IconData {
  key: string;
  label: string;
  user: string;
  x: number;
  y: number;
  colour: string;
  own: boolean;
}

function newCanvasId(): string {
  return `voice-icons-${randomBytes(5).toString("hex")}`;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

/** The icons the page draws, from the layer's hidden copy of their spots. */
async function icons(page: Page): Promise<IconData[]> {
  return page.locator("[data-testid=voice-icon-data] span").evaluateAll((items) =>
    items.map((item) => {
      const data = (item as HTMLElement).dataset;
      return {
        key: data.key ?? "",
        label: data.label ?? "",
        user: data.user ?? "",
        x: Number(data.x),
        y: Number(data.y),
        colour: data.colour ?? "",
        own: data.own === "true",
      };
    }),
  );
}

async function ownIcon(page: Page): Promise<IconData> {
  const found = (await icons(page)).find((icon) => icon.own);
  if (!found) throw new Error("No own icon");
  return found;
}

async function iconOf(page: Page, label: string): Promise<IconData | undefined> {
  return (await icons(page)).find((icon) => icon.label === label && !icon.own);
}

/** The screen point of a board point at the home view. */
async function onScreen(page: Page, point: { x: number; y: number }): Promise<{ x: number; y: number }> {
  const box = await page.locator(".sticky-scene canvas").boundingBox();
  if (!box) throw new Error("The canvas has no bounding box");
  return { x: box.x + HOME_OFFSET.x + point.x, y: box.y + HOME_OFFSET.y + point.y };
}

/** Drags this page's own icon to a board point at the home view. */
async function dragOwnIcon(page: Page, to: { x: number; y: number }): Promise<void> {
  const box = await page.getByRole("button", { name: "Your voice position", exact: true }).boundingBox();
  if (!box) throw new Error("The own icon has no box");
  const end = await onScreen(page, to);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
}

async function closeVoice(page: Page): Promise<void> {
  if (await voicePanel(page).isVisible()) await page.getByRole("button", { name: "Voice", exact: true }).click();
  await expect(voicePanel(page)).toHaveCount(0);
}

async function shot(page: Page, name: string): Promise<void> {
  if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/goal20-0219-${name}.png` });
}

test.describe("0000219 voice icons on the board", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string, options: { reducedMotion?: boolean; speaking?: Record<string, number> } = {}): Promise<Page> {
    const context = await browser.newContext({
      // Only Chromium knows the microphone permission. The headphones test runs in every browser.
      ...(browser.browserType().name() === "chromium" ? { permissions: ["microphone"] } : {}),
      viewport: { width: 1280, height: 800 },
      ...(options.reducedMotion ? { reducedMotion: "reduce" as const } : {}),
    });
    contexts.push(context);
    const page = await context.newPage();
    if (options.speaking) {
      // The screenshot stub fills the speaking set, as the SDK's speaking list will (ADR-0218).
      await page.addInitScript((levels) => {
        (globalThis as { __eventStormingSpeakingStub?: Record<string, number> }).__eventStormingSpeakingStub = levels;
      }, options.speaking);
    }
    await signIn(page, user, `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
    return page;
  }

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("two people see each other's icons, drag them, move them with keys, and never touch a sticky", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(120_000);
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "bob@example.test");
    const bob = await open(browser, "bob", canvasId);

    await test.step("a sticky under the board, at (40, 40)", async () => {
      await openStickies(alice);
      await alice.getByLabel("Sticky text").fill("Order placed");
      await alice.getByRole("button", { name: "Add sticky" }).click();
      await alice.getByRole("button", { name: "Stickies", exact: true }).click();
    });

    await test.step("each icon appears in its view, beside the others, with the first name", async () => {
      await joinVoice(alice);
      await closeVoice(alice);
      await joinVoice(bob);
      await closeVoice(bob);
      await expect.poll(async () => (await icons(alice)).map((icon) => [icon.label, icon.own]).sort(), { timeout: SEEN_WITHIN_MS }).toEqual([
        ["Alice", true],
        ["Bob", false],
      ]);
      await expect.poll(async () => (await icons(bob)).length, { timeout: SEEN_WITHIN_MS }).toBe(2);
      const mine = await ownIcon(alice);
      const theirs = (await iconOf(alice, "Bob"))!;
      expect(Math.hypot(mine.x - theirs.x, mine.y - theirs.y)).toBeGreaterThanOrEqual(69);
      expect(Math.hypot(mine.x - theirs.x, mine.y - theirs.y)).toBeLessThan(400);
      await shot(alice, "icons-grouped");
    });

    await test.step("a drag over a sticky moves the icon, and selects and moves no sticky", async () => {
      await dragOwnIcon(alice, { x: 110, y: 80 });
      await expect.poll(async () => ownIcon(alice)).toMatchObject({ x: 110, y: 80 });
      // A press on the icon over the sticky starts another icon drag, not a sticky drag.
      await dragOwnIcon(alice, { x: 500, y: 300 });
      await expect.poll(async () => ownIcon(alice)).toMatchObject({ x: 500, y: 300 });
      await expect(alice.getByRole("group", { name: /^Edit menu/ })).toHaveCount(0);
      await expect(alice.getByRole("toolbar", { name: "Selection" })).toHaveCount(0);
      await openStickies(alice);
      await alice.getByRole("button", { name: "Edit Domain event: Order placed", exact: true }).click();
      const form = alice.getByRole("form", { name: "Edit sticky" });
      await expect(form.getByLabel("X", { exact: true })).toHaveValue("40");
      await expect(form.getByLabel("Y", { exact: true })).toHaveValue("40");
      await form.getByRole("button", { name: "Cancel" }).click();
      await alice.getByRole("button", { name: "Stickies", exact: true }).click();
      // The other page eases the icon to the same spot.
      await expect.poll(async () => iconOf(bob, "Alice"), { timeout: SEEN_WITHIN_MS }).toMatchObject({ x: 500, y: 300 });
    });

    await test.step("the arrow keys move the focused icon, and a polite message names who is near", async () => {
      const button = alice.getByRole("button", { name: "Your voice position", exact: true });
      await button.focus();
      for (let step = 0; step < 3; step += 1) await alice.keyboard.press("ArrowRight");
      await alice.keyboard.press("Shift+ArrowDown");
      await expect.poll(async () => ownIcon(alice)).toMatchObject({ x: 530, y: 350 });
      await expect(alice.locator("[aria-live=polite]").filter({ hasText: "Your voice position moved." }).first()).toBeAttached();
      await expect.poll(async () => iconOf(bob, "Alice"), { timeout: SEEN_WITHIN_MS }).toMatchObject({ x: 530, y: 350 });
      await shot(alice, "keyboard-focus");
      expect(await blockingViolations(alice)).toEqual([]);
    });
  });

  test("the edge marker points to the icon out of view, and Move voice brings it back", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    const alice = await open(browser, "alice", newCanvasId());
    await joinVoice(alice);
    await closeVoice(alice);
    const marker = alice.getByRole("button", { name: "Your voice position is out of view. Show it" });
    await expect(marker).toBeHidden();
    const start = await ownIcon(alice);

    const region = alice.getByRole("region", { name: "Canvas view" });
    await region.focus();
    for (let step = 0; step < 6; step += 1) await alice.keyboard.press("Shift+ArrowRight");
    // The icon stays where it was while the view pans.
    await expect(marker).toBeVisible();
    expect(await ownIcon(alice)).toMatchObject({ x: start.x, y: start.y });
    await shot(alice, "edge-marker");
    await marker.click();
    await expect(marker).toBeHidden();
    await expect(alice.getByRole("button", { name: "Your voice position", exact: true })).toBeFocused();

    await region.focus();
    for (let step = 0; step < 6; step += 1) await alice.keyboard.press("Shift+ArrowLeft");
    await expect(marker).toBeVisible();
    await alice.getByRole("button", { name: "Voice", exact: true }).click();
    await voicePanel(alice).getByRole("button", { name: "Move voice" }).click();
    await closeVoice(alice);
    await expect(marker).toBeHidden();
    expect((await ownIcon(alice)).x).toBeLessThan(start.x - 1000);
  });

  test("voice and nearby chat follow the icon, not the view", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(120_000);
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "bob@example.test");
    const bob = await open(browser, "bob", canvasId);
    await joinVoice(alice);
    await joinVoice(bob);
    await expect(talkingWith(bob).getByRole("listitem")).toHaveText(["alice"], { timeout: SEEN_WITHIN_MS });
    await closeVoice(bob);

    // Bob walks his icon 1,500 units away with the keys, past where a voice falls silent. His view stays put.
    await bob.getByRole("button", { name: "Your voice position", exact: true }).focus();
    for (let step = 0; step < 30; step += 1) await bob.keyboard.press("Shift+ArrowRight");
    await expect.poll(async () => (await ownIcon(bob)).x - (await iconOf(bob, "Alice"))!.x, { timeout: SEEN_WITHIN_MS }).toBeGreaterThan(1200);
    await bob.getByRole("button", { name: "Voice", exact: true }).click();
    await expect(voicePanel(bob).getByText("Nobody nearby in voice")).toBeVisible({ timeout: SEEN_WITHIN_MS });
    await closeVoice(bob);

    await closeVoice(alice);
    await openChat(alice);
    await sendChat(alice, "Over here");
    await openChat(bob);
    await expect(chatPanel(bob).getByText("No messages nearby")).toBeVisible();
    await bob.getByRole("button", { name: "Chat", exact: true }).click();

    // Move voice brings Bob's icon back beside Alice's. He hears her, and reads her message.
    await bob.getByRole("button", { name: "Voice", exact: true }).click();
    await voicePanel(bob).getByRole("button", { name: "Move voice" }).click();
    await expect(talkingWith(bob).getByRole("listitem")).toHaveText(["alice"], { timeout: SEEN_WITHIN_MS });
    await closeVoice(bob);
    await openChat(bob);
    await expect(chatRows(bob)).toHaveCount(1);
    await expect(chatRows(bob).first()).toContainText("Over here");
  });

  test("the own colour stays on this screen, and less motion holds the lit cone steady", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(120_000);
    const canvasId = newCanvasId();
    const first = await open(browser, "alice", canvasId);
    await share(first, "bob@example.test");
    await joinVoice(first);
    const colours = voicePanel(first).getByRole("group", { name: "Your icon colour on this screen" });
    await colours.getByRole("radio", { name: "Teal" }).check();
    await expect.poll(async () => (await ownIcon(first)).colour).toBe("teal");
    await shot(first, "colour-picker");
    expect(await blockingViolations(first)).toEqual([]);
    const aliceId = (await ownIcon(first)).user;
    // The choice stays in this browser, so a reload keeps it.
    await first.reload();
    await expect(first.getByRole("status")).toHaveText("Connected");
    await joinVoice(first);
    await expect.poll(async () => (await ownIcon(first)).colour).toBe("teal");
    await expect(voicePanel(first).getByRole("radio", { name: "Teal" })).toBeChecked();
    await voicePanel(first).getByRole("button", { name: "Leave voice" }).click();
    await first.context().close();
    contexts.splice(contexts.indexOf(first.context()), 1);

    // Bob joins first, so Alice's page places her icon beside his.
    const bob = await open(browser, "bob", canvasId);
    await joinVoice(bob);
    await closeVoice(bob);
    const bobId = (await ownIcon(bob)).user;

    // Alice comes back with less motion and a stub that marks both as speaking.
    const alice = await open(browser, "alice", canvasId, { reducedMotion: true, speaking: { [aliceId]: 0.9, [bobId]: 0.3 } });
    await joinVoice(alice);
    await closeVoice(alice);
    await expect(alice.locator("[data-testid=voice-icon-data]")).toHaveAttribute("data-motion", "reduced");
    await expect.poll(async () => (await icons(alice)).length, { timeout: SEEN_WITHIN_MS }).toBe(2);
    await shot(alice, "speaking-less-motion");

    const moving = await open(browser, "alice", canvasId, { speaking: { [aliceId]: 0.9, [bobId]: 0.3 } });
    await joinVoice(moving);
    await closeVoice(moving);
    await expect(moving.locator("[data-testid=voice-icon-data]")).toHaveAttribute("data-motion", "full");
    await expect.poll(async () => (await icons(moving)).length, { timeout: SEEN_WITHIN_MS }).toBeGreaterThanOrEqual(2);
    await shot(moving, "speaking");
  });

  test("Test headphones plays a stereo sound in or out of voice, and the wired headphones tip hides", async ({ browser }) => {
    const alice = await open(browser, "alice", newCanvasId());
    await alice.getByRole("button", { name: "Voice", exact: true }).click();
    const panel = voicePanel(alice);
    const said = panel.getByTestId("headphones-status");
    await expect(panel.getByText(/For the best sound, use wired headphones/)).toBeVisible();
    await shot(alice, "headphones");
    // The keyboard reaches the button, and the sound starts and ends with a polite message.
    await panel.getByRole("button", { name: "Test headphones" }).focus();
    await alice.keyboard.press("Enter");
    await expect(said).toHaveText("Test sound playing, from left to right.");
    await expect(said).toHaveText("Test sound finished.", { timeout: 6000 });
    expect(await blockingViolations(alice)).toEqual([]);
    await panel.getByRole("button", { name: "Hide tip" }).click();
    await expect(panel.getByText(/For the best sound, use wired headphones/)).toHaveCount(0);
  });
});
