// 0000221: the microphone indicator beside Share (ADR-0222). Joining voice shows it, a select mutes and unmutes,
// a stopped microphone turns it into a warning that retries, and leaving voice hides it. Chromium plays a voice-like
// fake microphone, so the ring follows a real level.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { fakeVoiceFile } from "../voice/fakeVoice";
import { blockingViolations, closeVoice, newCanvasId, openIn } from "../voice/icons";
import { joinVoice, voicePanel } from "../voice/panel";

const SHOT_DIR = process.env.E2E_SHOT_DIR;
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

/** Each microphone track the page opens, so the test can end one as a phone call would. */
async function keepTracks(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const tracks: MediaStreamTrack[] = [];
    (window as unknown as { __micTracks: MediaStreamTrack[] }).__micTracks = tracks;
    const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (constraints) => {
      const stream = await original(constraints);
      tracks.push(...stream.getAudioTracks());
      return stream;
    };
  });
}

/** Saves the header at a desktop width and a narrow one. */
async function shots(page: Page, name: string): Promise<void> {
  if (!SHOT_DIR) return;
  const header = page.locator("header").first();
  await header.screenshot({ path: `${SHOT_DIR}/goal20-0221-mic-${name}-desktop.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  await header.screenshot({ path: `${SHOT_DIR}/goal20-0221-mic-${name}-narrow.png` });
  await page.setViewportSize({ width: 1280, height: 800 });
}

test.describe("0000221 microphone indicator", () => {
  const contexts: BrowserContext[] = [];

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("joining voice shows it, a select mutes and unmutes, a stopped microphone retries, and leaving hides it", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(120_000);
    const alice = await openIn(contexts, browser, "alice", newCanvasId(), { before: keepTracks });
    const mic = alice.getByTestId("mic-indicator");
    await expect(mic).toHaveCount(0);

    await joinVoice(alice);
    await closeVoice(alice);
    await expect(alice.getByRole("button", { name: "Microphone on, broadcasting to people near you. Mute" })).toBeVisible();
    await expect(mic).toHaveAttribute("data-state", "live");
    await shots(alice, "live");

    await test.step("the ring follows the person's own voice", async () => {
      await expect(mic).toHaveClass(/mic-speaking/, { timeout: SPEAKING_WITHIN_MS });
      await shots(alice, "speaking");
    });

    await test.step("a select mutes, and another unmutes", async () => {
      await mic.click();
      await expect(alice.getByRole("button", { name: "Microphone muted. Unmute" })).toBeVisible();
      await expect(alice.locator("[aria-live=polite]").filter({ hasText: "Microphone muted." }).first()).toBeAttached();
      await shots(alice, "muted");
      expect(await blockingViolations(alice)).toEqual([]);
      await mic.click();
      await expect(mic).toHaveAttribute("data-state", "live");
    });

    await test.step("a stopped microphone shows a warning, and a select joins again", async () => {
      await alice.evaluate(() => {
        for (const track of (window as unknown as { __micTracks: MediaStreamTrack[] }).__micTracks) {
          track.stop();
          track.dispatchEvent(new Event("ended"));
        }
      });
      await expect(alice.getByRole("button", { name: "Microphone stopped. Select to retry." })).toBeVisible({ timeout: 10_000 });
      await shots(alice, "lost");
      expect(await blockingViolations(alice)).toEqual([]);
      await mic.click();
      await expect(mic).toHaveAttribute("data-state", "live", { timeout: 10_000 });
    });

    await test.step("leaving voice hides it", async () => {
      await alice.getByRole("button", { name: "Voice", exact: true }).click();
      await voicePanel(alice).getByRole("button", { name: "Leave voice" }).click();
      await expect(mic).toHaveCount(0);
    });
  });
});
