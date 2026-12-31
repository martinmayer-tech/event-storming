// 0000221: the microphone indicator's model (ADR-0222).
import { describe, expect, it } from "vitest";
import { micAnnouncement, micLabel, micView, pulseLevel } from "../src/micState";
import type { VoiceState } from "../src/voice";

const joined = (muted: boolean): VoiceState => ({ phase: "joined", muted, talking: [], heard: false });
const group = { kind: "conversation", id: "g1", name: "Facilitators" } as const;

describe("0000221 microphone indicator model", () => {
  it("hides outside voice, and shows live or muted in nearby or conversation voice", () => {
    expect(micView({ active: null, notice: null }, { phase: "idle" }, null)).toEqual({ kind: "hidden" });
    expect(micView({ active: { kind: "nearby" }, notice: null }, joined(false), null).kind).toBe("live");
    expect(micView({ active: group, notice: null }, joined(true), null)).toEqual({ kind: "muted", target: group });
  });

  it("shows a lost microphone for the voice it ended, from the manager or from the switch's notice", () => {
    expect(micView({ active: null, notice: null }, { phase: "error", error: "microphone-lost" }, group)).toEqual({ kind: "lost", target: group });
    expect(micView({ active: null, notice: { target: group, reason: "microphone-lost" } }, { phase: "idle" }, null)).toEqual({ kind: "lost", target: group });
    expect(micView({ active: null, notice: null }, { phase: "error", error: "microphone-blocked" }, null).kind).toBe("hidden");
  });

  it("names who hears the person, and what a select does", () => {
    expect(micLabel({ kind: "live", target: { kind: "nearby" } })).toBe("Microphone on, broadcasting to people near you. Mute");
    expect(micLabel({ kind: "live", target: group })).toBe("Microphone on, broadcasting to Facilitators. Mute");
    expect(micLabel({ kind: "muted", target: group })).toBe("Microphone muted. Unmute");
    expect(micLabel({ kind: "lost", target: group })).toBe("Microphone stopped. Select to retry.");
  });

  it("announces a mute, an unmute, and a lost microphone, and stays quiet on a join or no change", () => {
    const live = { kind: "live", target: { kind: "nearby" } } as const;
    const muted = { kind: "muted", target: { kind: "nearby" } } as const;
    expect(micAnnouncement({ kind: "hidden" }, live)).toBeNull();
    expect(micAnnouncement(live, muted)).toBe("Microphone muted.");
    expect(micAnnouncement(muted, live)).toBe("Microphone on, broadcasting to people near you.");
    expect(micAnnouncement(live, { kind: "lost", target: { kind: "nearby" } })).toBe("Microphone stopped. Select the microphone button to retry.");
    expect(micAnnouncement(live, live)).toBeNull();
  });

  it("follows the level while the person talks, shows 1 when the browser measures nothing, and 0 in silence", () => {
    expect(pulseLevel(true, 0.4)).toBe(0.4);
    expect(pulseLevel(true, 0)).toBe(1);
    expect(pulseLevel(false, 0.7)).toBe(0);
    expect(pulseLevel(true, 3)).toBe(1);
  });
});
