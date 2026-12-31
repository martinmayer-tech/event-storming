// 0000207 row 2: the voice manager on the proximity SDK (ADR-0213).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createProximitySpace, ProximityApiError, type ProximityApi } from "../src/proximity";
import { createVoiceManager, isVoiceHeard, onceVoiceHeard, type VoiceManager, type VoiceState } from "../src/voice";
import { chatError, fakeJoinSpace } from "./fakeProximity";

afterEach(() => {
  vi.useRealTimers();
});

const TICKET = { url: "https://chat.example.test", space: "canvas:abc", ticket: "t", expiresAt: "2026-12-30T12:00:00Z" };

function harness(api: ProximityApi = { ticket: async () => TICKET }) {
  const fake = fakeJoinSpace();
  const space = createProximitySpace({ api, accessToken: () => "token", position: () => ({ x: 5, y: 5 }), joinSpace: fake.joinSpace });
  const manager = createVoiceManager(space);
  return { fake, space, manager, chat: () => fake.chats.at(-1)! };
}

const bob = { peerId: "peer-b", userId: "bob-sub", name: "Bob", position: { x: 10, y: 0 }, voice: "live" as const };
const carol = { peerId: "peer-c", userId: "carol-sub", name: "Carol", position: { x: 20, y: 0 }, voice: "live" as const };

describe("0000207 voice manager (ADR-0213)", () => {
  it("asks for no microphone until join, then joins voice in the shared space", async () => {
    const h = harness();
    expect(h.manager.state()).toEqual({ phase: "idle" });
    await h.space.connect();
    expect(h.chat().joins).toEqual([]);
    await h.manager.join();
    expect(h.chat().joins).toEqual([{ muted: false }]);
    expect(h.manager.state()).toEqual({ phase: "joined", muted: false, talking: [], heard: false });
  });

  it("lists the people this browser hears, and sets heard", async () => {
    const h = harness();
    await h.manager.join();
    h.chat().setPeople([carol, bob]);
    h.chat().setHearing(["peer-c", "peer-b", "peer-me"]);
    expect(h.manager.state()).toEqual({
      phase: "joined",
      muted: false,
      talking: [
        { peerId: "peer-b", name: "Bob" },
        { peerId: "peer-c", name: "Carol" },
      ],
      heard: true,
    });
    h.chat().setHearing([]);
    expect(h.manager.state()).toMatchObject({ talking: [], heard: false });
  });

  it("shows the page's own name for a person when it knows one", async () => {
    const fake = fakeJoinSpace();
    const space = createProximitySpace({ api: { ticket: async () => TICKET }, accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace });
    const manager = createVoiceManager(space, (userId) => (userId === "bob-sub" ? "bob" : undefined));
    await manager.join();
    fake.chats[0]!.setPeople([bob, carol]);
    fake.chats[0]!.setHearing(["peer-b", "peer-c"]);
    expect(manager.state()).toMatchObject({ talking: [{ name: "bob" }, { name: "Carol" }] });
  });

  it("mutes, unmutes, and leaves voice while the page stays in the space", async () => {
    const h = harness();
    await h.manager.join();
    h.manager.setMuted(true);
    expect(h.manager.state()).toMatchObject({ phase: "joined", muted: true });
    h.manager.setMuted(false);
    await vi.waitFor(() => expect(h.manager.state()).toMatchObject({ muted: false }));
    h.manager.leave();
    expect(h.manager.state()).toEqual({ phase: "idle" });
    expect(h.space.status()).toBe("on");
  });

  it("reports a blocked microphone and a full voice", async () => {
    const h = harness();
    await h.space.connect();
    h.chat().voiceError = chatError("microphone-blocked");
    await h.manager.join();
    expect(h.manager.state()).toEqual({ phase: "error", error: "microphone-blocked" });
    h.chat().voiceError = chatError("voice-full");
    await h.manager.join();
    expect(h.manager.state()).toEqual({ phase: "error", error: "voice-full" });
    // A full voice leaves the person in the space, so chat still works (0000209).
    expect(h.space.status()).toBe("on");
    h.chat().voiceError = chatError("audio-unavailable");
    await h.manager.join();
    expect(h.manager.state()).toEqual({ phase: "error", error: "unavailable" });
    await h.manager.join();
    expect(h.manager.state()).toMatchObject({ phase: "joined" });
  });

  it("0000209: a full space and too many connections read as full, with the reason", async () => {
    for (const [code, reason] of [
      ["space-full", "space"],
      ["too-many-connections", "person"],
    ] as const) {
      const h = harness();
      h.fake.failNext(chatError(code));
      await h.manager.join();
      expect(h.manager.state()).toEqual({ phase: "full", reason });
      h.space.close();
    }
  });

  it("0000220: a service of another major version of the contract reads as unavailable, with the reason", async () => {
    const h = harness();
    h.fake.failNext(chatError("contract-mismatch"));
    await h.manager.join();
    expect(h.manager.state()).toEqual({ phase: "unavailable", reason: "mismatch" });
    h.space.close();
  });

  it("0000209: lists a person with two tabs once, and never counts the person's own other tab as heard", async () => {
    const h = harness();
    await h.manager.join();
    const bobAgain = { ...bob, peerId: "peer-b2" };
    const meAgain = { ...h.chat().me, peerId: "peer-me2" };
    h.chat().setPeople([bob, bobAgain, meAgain]);
    h.chat().setHearing(["peer-me2"]);
    expect(h.manager.state()).toEqual({ phase: "joined", muted: false, talking: [], heard: false });
    h.chat().setHearing(["peer-b2", "peer-b", "peer-me2"]);
    expect(h.manager.state()).toEqual({ phase: "joined", muted: false, talking: [{ peerId: "peer-b", name: "Bob" }], heard: true });
  });

  it("says unavailable without the service, and when the service has no audio", async () => {
    const down = harness({ ticket: async () => Promise.reject(new ProximityApiError(503)) });
    await down.manager.join();
    expect(down.manager.state()).toEqual({ phase: "unavailable" });
    expect(down.fake.chats).toEqual([]);
    down.space.close();

    const silent = harness();
    await silent.space.connect();
    silent.chat().setVoice({ status: "off", muted: false, available: false });
    expect(silent.manager.state()).toEqual({ phase: "unavailable" });
  });

  it("ends voice when the person loses access", async () => {
    const h = harness();
    await h.manager.join();
    h.chat().emit("error", chatError("removed") as never);
    expect(h.space.status()).toBe("closed");
    expect(h.manager.state()).toEqual({ phase: "unavailable" });
  });
});

describe("0000030 req-002-voice-step-check: isVoiceHeard", () => {
  it("AC-1 and AC-2: only a joined state with heard reads true", () => {
    expect(isVoiceHeard({ phase: "idle" })).toBe(false);
    expect(isVoiceHeard({ phase: "error", error: "microphone-blocked" })).toBe(false);
    expect(isVoiceHeard({ phase: "joined", muted: false, talking: [], heard: false })).toBe(false);
    expect(isVoiceHeard({ phase: "joined", muted: false, talking: [], heard: true })).toBe(true);
  });
});

describe("0000030 req-002-voice-step-check: onceVoiceHeard", () => {
  function fakeManager(initial: VoiceState = { phase: "idle" }) {
    let state = initial;
    const listeners = new Set<() => void>();
    return {
      manager: {
        join: async () => {},
        setMuted: () => {},
        leave: () => {},
        state: () => state,
        subscribe: (listener: () => void) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
      } satisfies VoiceManager,
      set(next: VoiceState) {
        state = next;
        listeners.forEach((listener) => listener());
      },
      size: () => listeners.size,
    };
  }

  it("AC-2: the first heard state calls the listener once, and leaving voice does not undo it", () => {
    const fake = fakeManager();
    const heard = vi.fn();
    onceVoiceHeard(fake.manager, heard);
    fake.set({ phase: "joined", muted: false, talking: [], heard: false });
    expect(heard).not.toHaveBeenCalled();
    fake.set({ phase: "joined", muted: false, talking: [], heard: true });
    expect(heard).toHaveBeenCalledTimes(1);
    expect(fake.size()).toBe(0);
    fake.set({ phase: "idle" });
    fake.set({ phase: "joined", muted: false, talking: [], heard: true });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("AC-2: a state already heard calls the listener at once, and unsubscribe stops a waiting listener", () => {
    const heardNow = vi.fn();
    onceVoiceHeard(fakeManager({ phase: "joined", muted: false, talking: [], heard: true }).manager, heardNow);
    expect(heardNow).toHaveBeenCalledTimes(1);

    const fake = fakeManager();
    const later = vi.fn();
    const stop = onceVoiceHeard(fake.manager, later);
    stop();
    fake.set({ phase: "joined", muted: false, talking: [], heard: true });
    expect(later).not.toHaveBeenCalled();
  });
});

