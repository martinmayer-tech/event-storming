// 0000025 REQ-001: the voice range rules that the browser uses to pick its peers (ADR-0036).
import { describe, expect, it } from "vitest";
import {
  CHAT_RADIUS,
  MAX_VOICE_LINKS,
  VOICE_DROP_RADIUS,
  VOICE_LINK_RADIUS,
  chooseVoiceLinks,
  isVoiceOfferer,
  type VoicePeerPoint,
} from "../src/index";

const self = { x: 0, y: 0 };

describe("0000025 REQ-001 voice range (ADR-0036)", () => {
  it("holds the agreed limits", () => {
    expect(VOICE_LINK_RADIUS).toBe(CHAT_RADIUS);
    expect(VOICE_DROP_RADIUS).toBe(1200);
    expect(MAX_VOICE_LINKS).toBe(6);
  });

  it("AC-1: no peers gives no links", () => {
    expect(chooseVoiceLinks(self, [], new Set())).toEqual([]);
  });

  it("AC-2: links within 1,000 and keeps a link up to 1,200", () => {
    const peers: VoicePeerPoint[] = [
      { peerId: "far", x: 1300, y: 0 },
      { peerId: "mid", x: 0, y: 1100 },
      { peerId: "near", x: 900, y: 0 },
    ];
    expect(chooseVoiceLinks(self, peers, new Set())).toEqual(["near"]);
    expect(chooseVoiceLinks(self, peers, new Set(["near", "mid", "far"]))).toEqual(["near", "mid"]);
    // The edges count as inside.
    expect(chooseVoiceLinks(self, [{ peerId: "edge", x: 1000, y: 0 }], new Set())).toEqual(["edge"]);
    expect(chooseVoiceLinks(self, [{ peerId: "edge", x: 1200, y: 0 }], new Set(["edge"]))).toEqual(["edge"]);
  });

  it("AC-3: returns the nearest 6, breaks ties by peer id, and skips bad peers", () => {
    const peers: VoicePeerPoint[] = [
      { peerId: "h", x: 800, y: 0 },
      { peerId: "g", x: 700, y: 0 },
      { peerId: "f", x: 600, y: 0 },
      { peerId: "e2", x: 0, y: 500 },
      { peerId: "e1", x: 500, y: 0 },
      { peerId: "d", x: 400, y: 0 },
      { peerId: "c", x: 300, y: 0 },
      { peerId: "b", x: 200, y: 0 },
      { peerId: "bad", x: Number.NaN, y: 0 },
      { peerId: "", x: 1, y: 1 },
    ];
    expect(chooseVoiceLinks(self, peers, new Set())).toEqual(["b", "c", "d", "e1", "e2", "f"]);
    expect(isVoiceOfferer("a", "b")).toBe(true);
    expect(isVoiceOfferer("b", "a")).toBe(false);
    expect(isVoiceOfferer("a", "a")).toBe(false);
  });
});
