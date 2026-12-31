// 0000222: a soft chime when another person joins voice (ADR-0223). The page counts the notes it plays through its own
// Web Audio context, which plays to the speakers and never into the voice service.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { blockingViolations, closeVoice, newCanvasId, openIn, SEEN_WITHIN_MS } from "../voice/icons";
import { joinVoice, share, voicePanel } from "../voice/panel";

/** Counts each note that the page's audio contexts start. */
async function countNotes(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const counter = window as unknown as { __notes: number[] };
    counter.__notes = [];
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function (this: AudioContext) {
      const tone = original.call(this);
      const start = tone.start.bind(tone);
      tone.start = (when?: number) => {
        counter.__notes.push(tone.frequency.value);
        start(when);
      };
      return tone;
    };
  });
}

test.describe("0000222 join and leave sounds", () => {
  const contexts: BrowserContext[] = [];

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("another person joining voice plays a rising chime and says so politely", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(120_000);
    const canvasId = newCanvasId();
    const alice = await openIn(contexts, browser, "alice", canvasId, { before: countNotes });
    await share(alice, "bob@example.test");
    const bob = await openIn(contexts, browser, "bob", canvasId);
    await joinVoice(alice);
    await expect(voicePanel(alice).getByRole("switch", { name: "Join and leave sounds" })).toBeChecked();
    expect(await blockingViolations(alice)).toEqual([]);
    await closeVoice(alice);

    await joinVoice(bob);
    await expect(alice.locator("[aria-live=polite]").filter({ hasText: "Bob joined voice." }).first()).toBeAttached({ timeout: SEEN_WITHIN_MS });
    await expect.poll(() => alice.evaluate(() => (window as unknown as { __notes: number[] }).__notes)).toEqual([659.25, 880]);
  });
});
