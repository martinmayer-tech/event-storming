// 0000220: turning and the speaking list of SDK 0.90.0, contract 1.1.0 (ADR-0219). Q and E turn the own
// icon, and the other page sees the turn. A person who talks lights their cone. Chromium plays a
// voice-like fake microphone here, since LiveKit never counts the default beep as speech.
import { expect, test, type BrowserContext } from "@playwright/test";
import { fakeVoiceFile } from "../voice/fakeVoice";
import { blockingViolations, closeVoice, iconOf, icons, newCanvasId, openIn, ownIcon, SEEN_WITHIN_MS, shot } from "../voice/icons";
import { joinVoice, share, voicePanel } from "../voice/panel";

/** LiveKit names a speaker within this time. The proximity repository's own test waits 15 s. */
const SPEAKING_WITHIN_MS = 20_000;

// The flags are Chromium's own. Firefox and WebKit refuse them, and skip the test below.
test.use({
  launchOptions: async ({ browserName }, use) => {
    await use(
      browserName === "chromium"
        ? { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${fakeVoiceFile()}`] }
        : {},
    );
  },
});

test.describe("0000220 turning and speaking", () => {
  const contexts: BrowserContext[] = [];

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("Q and E turn the icon, the other page sees the turn, and a talking person's cone lights", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(120_000);
    const canvasId = newCanvasId();
    const alice = await openIn(contexts, browser, "alice", canvasId);
    await share(alice, "bob@example.test");
    const bob = await openIn(contexts, browser, "bob", canvasId);
    await joinVoice(alice);
    await closeVoice(alice);
    await joinVoice(bob);
    await closeVoice(bob);
    await expect.poll(async () => (await icons(alice)).length, { timeout: SEEN_WITHIN_MS }).toBe(2);

    await test.step("Bob turns twice to the right and once to the left, and Alice sees him face 15 degrees", async () => {
      await bob.getByRole("button", { name: "Your voice position", exact: true }).focus();
      await bob.keyboard.press("e");
      await bob.keyboard.press("e");
      await bob.keyboard.press("q");
      await expect.poll(async () => (await ownIcon(bob)).heading).toBe(15);
      await expect(bob.locator("[aria-live=polite]").filter({ hasText: "Your voice icon faces 15 degrees." }).first()).toBeAttached();
      await expect.poll(async () => (await iconOf(alice, "Bob"))?.heading, { timeout: SEEN_WITHIN_MS }).toBe(15);
      await shot(alice, "turned");
    });

    await test.step("each person who talks is in the speaking list, so their cone lights", async () => {
      await expect.poll(async () => (await ownIcon(alice)).speaking, { timeout: SPEAKING_WITHIN_MS }).toBe(true);
      await expect.poll(async () => (await iconOf(alice, "Bob"))?.speaking, { timeout: SPEAKING_WITHIN_MS }).toBe(true);
      await shot(alice, "speaking-live");
    });

    await test.step("a muted person leaves the speaking list", async () => {
      await bob.getByRole("button", { name: "Voice", exact: true }).click();
      await voicePanel(bob).getByRole("button", { name: "Mute" }).click();
      await expect.poll(async () => (await iconOf(alice, "Bob"))?.speaking, { timeout: SPEAKING_WITHIN_MS }).toBe(false);
    });
    expect(await blockingViolations(bob)).toEqual([]);
  });
});
