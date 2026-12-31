// 0000219: the stereo test sound and the wired headphones tip of the Voice panel (ADR-0218).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HEADPHONES_TIP_KEY, playHeadphoneTest, TEST_SOUND_PEAK, TEST_SOUND_SECONDS, type TestAudioContext, type TestSound } from "../src/headphoneTest";
import { createProximitySpace } from "../src/proximity";
import { createVoiceManager } from "../src/voice";
import { VoicePanel } from "../src/VoicePanel";
import { fakeJoinSpace } from "./fakeProximity";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

type Step = [string, number, number];

function fakeContext() {
  const pan: Step[] = [];
  const gain: Step[] = [];
  const links: string[] = [];
  const tone = {
    type: "",
    frequency: { value: 0 },
    onended: null as (() => void) | null,
    startedAt: -1,
    stoppedAt: -1,
    connect: () => links.push("tone→gain"),
    start(when = 0) {
      this.startedAt = when;
    },
    stop(when = 0) {
      this.stoppedAt = when;
    },
  };
  let closed = false;
  const context: TestAudioContext = {
    currentTime: 10,
    destination: "speakers",
    createOscillator: () => tone,
    createGain: () => ({
      gain: { setValueAtTime: (value, at) => gain.push(["set", value, at]), linearRampToValueAtTime: (value, at) => gain.push(["ramp", value, at]) },
      connect: () => links.push("gain→panner"),
    }),
    createStereoPanner: () => ({
      pan: { setValueAtTime: (value, at) => pan.push(["set", value, at]), linearRampToValueAtTime: (value, at) => pan.push(["ramp", value, at]) },
      connect: (target) => links.push(`panner→${String(target)}`),
    }),
    close: async () => {
      closed = true;
    },
  };
  return { context, pan, gain, links, tone, closed: () => closed };
}

describe("0000219 the stereo test sound", () => {
  it("moves a soft tone from the left ear to the right over 2 s, at a modest level, to the speakers only", async () => {
    const fake = fakeContext();
    const sound = playHeadphoneTest(() => fake.context);
    const start = 10.05;
    expect(fake.pan).toEqual([
      ["set", -1, start],
      ["ramp", 1, start + TEST_SOUND_SECONDS],
    ]);
    expect(Math.max(...fake.gain.map(([, value]) => value))).toBe(TEST_SOUND_PEAK);
    expect(fake.gain[0]).toEqual(["set", 0, start]);
    expect(fake.gain.at(-1)).toEqual(["ramp", 0, start + TEST_SOUND_SECONDS]);
    expect(fake.links).toEqual(["tone→gain", "gain→panner", "panner→speakers"]);
    expect(fake.tone.startedAt).toBe(start);
    expect(fake.tone.stoppedAt).toBe(start + TEST_SOUND_SECONDS);
    fake.tone.onended?.();
    await sound.done;
    expect(fake.closed()).toBe(true);
  });

  it("ends on a timer when the browser never ends the tone, as with no audio output", async () => {
    vi.useFakeTimers();
    try {
      const fake = fakeContext();
      const sound = playHeadphoneTest(() => fake.context);
      vi.advanceTimersByTime((TEST_SOUND_SECONDS + 0.5) * 1000);
      await sound.done;
      expect(fake.closed()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("stops at once and closes its own audio context", async () => {
    const fake = fakeContext();
    const sound = playHeadphoneTest(() => fake.context);
    sound.stop();
    await sound.done;
    expect(fake.closed()).toBe(true);
  });
});

describe("0000219 the headphones check in the Voice panel", () => {
  function setup(playTest: () => TestSound) {
    const fake = fakeJoinSpace();
    const space = createProximitySpace({
      api: { ticket: async () => ({ url: "https://chat.example.test", space: "canvas:a", ticket: "t", expiresAt: "2026-12-31T12:00:00Z" }) },
      accessToken: () => "t",
      position: () => ({ x: 0, y: 0 }),
      joinSpace: fake.joinSpace,
    });
    render(<VoicePanel manager={createVoiceManager(space)} playTest={playTest} />);
    fireEvent.click(screen.getByRole("button", { name: "Voice" }));
    return { region: screen.getByRole("region", { name: "Voice" }), fake };
  }

  it("plays before voice starts, says when it starts and ends, and joins no space", async () => {
    let end: () => void = () => {};
    const { region, fake } = setup(() => ({ done: new Promise<void>((resolve) => (end = resolve)), stop: () => end() }));
    const button = within(region).getByRole("button", { name: "Test headphones" });
    expect(button.getAttribute("aria-describedby")).toBeTruthy();
    fireEvent.click(button);
    expect(within(region).getByTestId("headphones-status").textContent).toBe("Test sound playing, from left to right.");
    expect((button as HTMLButtonElement).disabled).toBe(true);
    await act(async () => end());
    expect(within(region).getByTestId("headphones-status").textContent).toBe("Test sound finished.");
    expect((button as HTMLButtonElement).disabled).toBe(false);
    expect(fake.chats).toEqual([]);
  });

  it("says so when the browser can't play it", () => {
    const { region } = setup(() => {
      throw new Error("no audio");
    });
    fireEvent.click(within(region).getByRole("button", { name: "Test headphones" }));
    expect(within(region).getByTestId("headphones-status").textContent).toBe("This browser can't play the test sound.");
  });

  it("recommends wired headphones until the person hides the tip, and remembers it", () => {
    const { region } = setup(() => ({ done: Promise.resolve(), stop: () => {} }));
    expect(within(region).getByText(/For the best sound, use wired headphones/)).toBeTruthy();
    fireEvent.click(within(region).getByRole("button", { name: "Hide tip" }));
    expect(within(region).queryByText(/For the best sound, use wired headphones/)).toBeNull();
    expect(window.localStorage.getItem(HEADPHONES_TIP_KEY)).toBe("1");
    cleanup();
    const again = setup(() => ({ done: Promise.resolve(), stop: () => {} }));
    expect(within(again.region).queryByText(/For the best sound, use wired headphones/)).toBeNull();
  });
});
