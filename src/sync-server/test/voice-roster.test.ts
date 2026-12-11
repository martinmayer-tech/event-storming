// 0000025 REQ-002: the voice roster rules, with a fake clock and fixed peer ids (ADR-0036).
import { describe, expect, it } from "vitest";
import {
  MAX_VOICE_PEOPLE,
  MAX_VOICE_SIGNAL_BYTES,
  VOICE_RATE_LIMIT,
  VOICE_RATE_WINDOW_MS,
  createVoiceRoster,
  parseVoiceMessage,
} from "../src/voice";

function roster() {
  let clock = 1_000_000;
  let next = 0;
  const voice = createVoiceRoster({ now: () => clock, newPeerId: () => `peer-${String(next++).padStart(3, "0")}` });
  return { voice, tick: (ms: number) => (clock += ms) };
}

describe("0000025 REQ-002 voice roster (ADR-0036)", () => {
  it("holds the agreed limits", () => {
    expect(MAX_VOICE_PEOPLE).toBe(50);
    expect(MAX_VOICE_SIGNAL_BYTES).toBe(16 * 1024);
    expect(VOICE_RATE_LIMIT).toBe(100);
    expect(VOICE_RATE_WINDOW_MS).toBe(10_000);
  });

  it("parses the four messages and refuses bad ones", () => {
    expect(parseVoiceMessage('{"type":"voice-join","x":1,"y":2}')).toEqual({ ok: true, message: { type: "voice-join", x: 1, y: 2 } });
    expect(parseVoiceMessage('{"type":"voice-move","x":-1,"y":0}')).toEqual({ ok: true, message: { type: "voice-move", x: -1, y: 0 } });
    expect(parseVoiceMessage('{"type":"voice-leave"}')).toEqual({ ok: true, message: { type: "voice-leave" } });
    expect(parseVoiceMessage('{"type":"voice-signal","to":"peer-001","signal":{"candidate":null}}')).toEqual({
      ok: true,
      message: { type: "voice-signal", to: "peer-001", signal: { candidate: null } },
    });
    for (const bad of [
      "not json",
      "[]",
      '{"type":"chat"}',
      '{"type":"voice-join","x":"1","y":2}',
      '{"type":"voice-join","x":1e11,"y":2}',
      '{"type":"voice-join","x":1,"y":2,"extra":1}',
      '{"type":"voice-signal","to":"","signal":{}}',
      `{"type":"voice-signal","to":"${"p".repeat(65)}","signal":{}}`,
      '{"type":"voice-signal","to":"peer-001","signal":[]}',
      '{"type":"voice-signal","to":"peer-001","signal":"offer"}',
    ]) {
      expect(parseVoiceMessage(bad), bad).toEqual({ ok: false, reason: "bad-message" });
    }
    const big = JSON.stringify({ type: "voice-signal", to: "peer-001", signal: { sdp: "x".repeat(MAX_VOICE_SIGNAL_BYTES) } });
    expect(parseVoiceMessage(big)).toEqual({ ok: false, reason: "too-large" });
  });

  it("AC-1: a join pushes a roster to each person in voice on that canvas only", () => {
    const { voice } = roster();
    expect(voice.handle({ key: "a", canvasId: "c1", name: "alice" }, { type: "voice-join", x: 0, y: 0 })).toEqual({
      pushes: [{ key: "a", payload: { type: "voice-roster", self: "peer-000", peers: [] } }],
    });
    voice.handle({ key: "z", canvasId: "c2", name: "zoe" }, { type: "voice-join", x: 0, y: 0 });
    const second = voice.handle({ key: "b", canvasId: "c1", name: "bob" }, { type: "voice-join", x: 10, y: 20 });
    expect(second.pushes).toEqual([
      { key: "a", payload: { type: "voice-roster", self: "peer-000", peers: [{ peerId: "peer-002", name: "bob", x: 10, y: 20 }] } },
      { key: "b", payload: { type: "voice-roster", self: "peer-002", peers: [{ peerId: "peer-000", name: "alice", x: 0, y: 0 }] } },
    ]);
  });

  it("AC-2: relays a signal to the named peer, and pushes moves, leaves, and closes", () => {
    const { voice } = roster();
    const a = { key: "a", canvasId: "c1", name: "alice" };
    const b = { key: "b", canvasId: "c1", name: "bob" };
    voice.handle(a, { type: "voice-join", x: 0, y: 0 });
    voice.handle(b, { type: "voice-join", x: 5, y: 5 });
    expect(voice.handle(a, { type: "voice-signal", to: "peer-001", signal: { description: { type: "offer", sdp: "v=0" } } })).toEqual({
      pushes: [{ key: "b", payload: { type: "voice-signal", from: "peer-000", signal: { description: { type: "offer", sdp: "v=0" } } } }],
    });
    expect(voice.handle(b, { type: "voice-move", x: 300, y: 400 }).pushes).toEqual([
      { key: "a", payload: { type: "voice-roster", self: "peer-000", peers: [{ peerId: "peer-001", name: "bob", x: 300, y: 400 }] } },
      { key: "b", payload: { type: "voice-roster", self: "peer-001", peers: [{ peerId: "peer-000", name: "alice", x: 0, y: 0 }] } },
    ]);
    expect(voice.close("b")).toEqual([{ key: "a", payload: { type: "voice-roster", self: "peer-000", peers: [] } }]);
    expect(voice.handle(a, { type: "voice-leave" })).toEqual({ pushes: [] });
    expect(voice.size("c1")).toBe(0);
    expect(voice.close("never-joined")).toEqual([]);
  });

  it("AC-3: refuses cross-canvas and unknown signals, a full canvas, and a flood", () => {
    const { voice, tick } = roster();
    const a = { key: "a", canvasId: "c1", name: "alice" };
    const outsider = { key: "z", canvasId: "c2", name: "zoe" };
    expect(voice.handle(a, { type: "voice-move", x: 0, y: 0 })).toEqual({ pushes: [], drop: "not-in-voice" });
    expect(voice.handle(a, { type: "voice-signal", to: "peer-000", signal: {} })).toEqual({ pushes: [], drop: "not-in-voice" });
    voice.handle(a, { type: "voice-join", x: 0, y: 0 });
    voice.handle(outsider, { type: "voice-join", x: 0, y: 0 });
    expect(voice.handle(outsider, { type: "voice-signal", to: "peer-000", signal: {} })).toEqual({ pushes: [], drop: "unknown-peer" });
    expect(voice.handle(a, { type: "voice-signal", to: "peer-999", signal: {} })).toEqual({ pushes: [], drop: "unknown-peer" });

    for (let i = 2; i <= MAX_VOICE_PEOPLE; i += 1) {
      voice.handle({ key: `p${i}`, canvasId: "c1", name: `p${i}` }, { type: "voice-join", x: i, y: 0 });
    }
    expect(voice.size("c1")).toBe(MAX_VOICE_PEOPLE);
    expect(voice.handle({ key: "late", canvasId: "c1", name: "late" }, { type: "voice-join", x: 0, y: 0 })).toEqual({
      pushes: [{ key: "late", payload: { type: "voice-error", error: "voice-full" } }],
      drop: "voice-full",
    });

    for (let i = 0; i < VOICE_RATE_LIMIT; i += 1) expect(voice.allow("flood")).toBe(true);
    expect(voice.allow("flood")).toBe(false);
    tick(VOICE_RATE_WINDOW_MS + 1);
    expect(voice.allow("flood")).toBe(true);
    voice.close("flood");
  });
});
