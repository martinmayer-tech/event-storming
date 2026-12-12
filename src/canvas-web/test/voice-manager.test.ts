// 0000025 REQ-004: the voice peer manager, the voice pushes, and the ICE client (ADR-0036).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createVoiceApi, VoiceApiError } from "../src/voiceApi";
import {
  createVoiceManager,
  isVoiceHeard,
  onceVoiceHeard,
  type VoiceState,
  VOICE_HEARD_INTERVAL_MS,
  VOICE_MOVE_INTERVAL_MS,
  type VoiceClientMessage,
  type VoicePeerConnection,
  type VoicePush,
  type VoiceManager,
} from "../src/voice";
import { parseStatelessMessage, type ConnectionStatus } from "../src/session";

afterEach(() => {
  vi.useRealTimers();
});

/** A fake audio track. `stop` and `enabled` are what the manager touches. */
function fakeTrack() {
  return { kind: "audio", enabled: true, stopped: false, stop() { this.stopped = true; } };
}

function fakeStream(tracks = [fakeTrack()]) {
  return { getTracks: () => tracks, getAudioTracks: () => tracks, tracks } as unknown as MediaStream & {
    tracks: ReturnType<typeof fakeTrack>[];
  };
}

/** A fake peer connection that records each call. */
class FakePeer implements VoicePeerConnection {
  connectionState: RTCPeerConnectionState = "new";
  remoteDescription: RTCSessionDescriptionInit | null = null;
  localDescription: RTCSessionDescriptionInit | null = null;
  onicecandidate: VoicePeerConnection["onicecandidate"] = null;
  ontrack: VoicePeerConnection["ontrack"] = null;
  onconnectionstatechange: VoicePeerConnection["onconnectionstatechange"] = null;
  tracks: unknown[] = [];
  candidates: RTCIceCandidateInit[] = [];
  closed = false;
  /** The stats records `getStats` returns. Null makes the call reject. */
  stats: Record<string, unknown>[] | null = [];
  statsCalls = 0;
  constructor(readonly config: RTCConfiguration) {}
  async getStats(): Promise<RTCStatsReport> {
    this.statsCalls += 1;
    if (this.stats === null) throw new Error("stats failed");
    return new Map(this.stats.map((record, index) => [String(index), record])) as unknown as RTCStatsReport;
  }
  addTrack(track: MediaStreamTrack): void {
    this.tracks.push(track);
  }
  async createOffer() {
    return { type: "offer" as const, sdp: "offer-sdp" };
  }
  async createAnswer() {
    return { type: "answer" as const, sdp: "answer-sdp" };
  }
  async setLocalDescription(description: RTCSessionDescriptionInit) {
    this.localDescription = description;
  }
  async setRemoteDescription(description: RTCSessionDescriptionInit) {
    this.remoteDescription = description;
  }
  async addIceCandidate(candidate: RTCIceCandidateInit) {
    if (!this.remoteDescription) throw new Error("no remote description");
    this.candidates.push(candidate);
  }
  close(): void {
    this.closed = true;
  }
  connect(): void {
    this.connectionState = "connected";
    this.onconnectionstatechange?.();
  }
}

function harness(options: { centre?: { x: number; y: number }; media?: () => Promise<MediaStream> } = {}) {
  const sent: VoiceClientMessage[] = [];
  const listeners = new Set<(push: VoicePush) => void>();
  const statusListeners = new Set<(status: ConnectionStatus) => void>();
  const peers: FakePeer[] = [];
  const stream = fakeStream();
  let centre = options.centre ?? { x: 0, y: 0 };
  const getUserMedia = vi.fn(options.media ?? (async () => stream));
  const manager = createVoiceManager({
    transport: {
      onVoice: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      sendVoice: (message) => sent.push(message),
      onStatus: (listener) => {
        statusListeners.add(listener);
        return () => statusListeners.delete(listener);
      },
    },
    iceServers: async () => [{ urls: ["stun:localhost:3478"] }],
    getUserMedia,
    createPeer: (config) => {
      const peer = new FakePeer(config);
      peers.push(peer);
      return peer;
    },
    viewCentre: () => centre,
  });
  return {
    manager,
    sent,
    peers,
    stream,
    getUserMedia,
    push: (push: VoicePush) => {
      for (const listener of listeners) listener(push);
    },
    listeners,
    setStatus: (status: ConnectionStatus) => {
      for (const listener of [...statusListeners]) listener(status);
    },
    moveTo: (next: { x: number; y: number }) => {
      centre = next;
    },
  };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("voice manager (REQ-004)", () => {
  it("opens no microphone until join, then sends voice-join with the view centre", async () => {
    const h = harness({ centre: { x: 10, y: 20 } });
    expect(h.getUserMedia).not.toHaveBeenCalled();
    expect(h.manager.state()).toEqual({ phase: "idle" });
    await h.manager.join();
    expect(h.getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(h.sent).toEqual([{ type: "voice-join", x: 10, y: 20 }]);
    expect(h.manager.state()).toMatchObject({ phase: "joined", muted: false, talking: [] });
    h.manager.leave();
  });

  it("links to near peers, offers only to higher ids, and relays ICE candidates", async () => {
    const h = harness();
    await h.manager.join();
    h.push({
      type: "voice-roster",
      self: "m",
      peers: [
        { peerId: "z", name: "bob", x: 100, y: 0 },
        { peerId: "a", name: "ann", x: 0, y: 100 },
        { peerId: "far", name: "carol", x: 5000, y: 0 },
      ],
    });
    await flush();
    expect(h.peers).toHaveLength(2);
    expect(h.peers[0]?.config.iceServers).toEqual([{ urls: ["stun:localhost:3478"] }]);
    expect(h.peers.every((peer) => peer.tracks.length === 1)).toBe(true);
    const offers = h.sent.filter((message) => message.type === "voice-signal");
    expect(offers).toEqual([{ type: "voice-signal", to: "z", signal: { description: { type: "offer", sdp: "offer-sdp" } } }]);

    // The lower id sends the offer. This side answers it.
    const fromA = h.peers.find((peer) => !peer.localDescription)!;
    h.push({ type: "voice-signal", from: "a", signal: { candidate: { candidate: "early", sdpMid: "0" } } });
    h.push({ type: "voice-signal", from: "a", signal: { description: { type: "offer", sdp: "remote-offer" } } });
    await flush();
    expect(fromA.remoteDescription).toEqual({ type: "offer", sdp: "remote-offer" });
    expect(fromA.candidates).toEqual([{ candidate: "early", sdpMid: "0" }]);
    expect(h.sent.at(-1)).toEqual({ type: "voice-signal", to: "a", signal: { description: { type: "answer", sdp: "answer-sdp" } } });

    fromA.onicecandidate?.({ candidate: { toJSON: () => ({ candidate: "mine", sdpMid: "0" }) } as RTCIceCandidate });
    expect(h.sent.at(-1)).toEqual({ type: "voice-signal", to: "a", signal: { candidate: { candidate: "mine", sdpMid: "0" } } });

    fromA.connect();
    expect(h.manager.state()).toMatchObject({ phase: "joined", talking: [{ peerId: "a", name: "ann" }] });
    h.manager.leave();
  });

  it("sends voice-move after a move of 50 units and drops a link out of range", async () => {
    vi.useFakeTimers();
    const h = harness();
    await h.manager.join();
    h.push({ type: "voice-roster", self: "a", peers: [{ peerId: "b", name: "bob", x: 900, y: 0 }] });
    await vi.advanceTimersByTimeAsync(0);
    expect(h.peers).toHaveLength(1);

    h.moveTo({ x: -20, y: 0 });
    await vi.advanceTimersByTimeAsync(VOICE_MOVE_INTERVAL_MS);
    expect(h.sent.filter((message) => message.type === "voice-move")).toEqual([]);

    h.moveTo({ x: -400, y: 0 });
    await vi.advanceTimersByTimeAsync(VOICE_MOVE_INTERVAL_MS);
    expect(h.sent.filter((message) => message.type === "voice-move")).toEqual([{ type: "voice-move", x: -400, y: 0 }]);
    expect(h.peers[0]?.closed).toBe(true);
    h.manager.leave();
  });

  it("leave sends voice-leave, closes every link, and stops every track", async () => {
    const h = harness();
    await h.manager.join();
    h.push({ type: "voice-roster", self: "a", peers: [{ peerId: "b", name: "bob", x: 1, y: 1 }] });
    await flush();
    h.manager.setMuted(true);
    expect(h.stream.tracks[0]?.enabled).toBe(false);
    h.manager.leave();
    expect(h.sent.at(-1)).toEqual({ type: "voice-leave" });
    expect(h.peers[0]?.closed).toBe(true);
    expect(h.stream.tracks[0]?.stopped).toBe(true);
    expect(h.listeners.size).toBe(0);
    expect(h.manager.state()).toEqual({ phase: "idle" });
  });

  it("ignores an offer from a far peer or a peer outside the roster", async () => {
    const h = harness();
    await h.manager.join();
    h.push({ type: "voice-roster", self: "z", peers: [{ peerId: "far", name: "carol", x: 5000, y: 0 }] });
    await flush();
    h.push({ type: "voice-signal", from: "far", signal: { description: { type: "offer", sdp: "o" } } });
    h.push({ type: "voice-signal", from: "ghost", signal: { description: { type: "offer", sdp: "o" } } });
    await flush();
    expect(h.peers).toHaveLength(0);
    expect(h.sent.filter((message) => message.type === "voice-signal")).toEqual([]);
    h.manager.leave();
  });

  it("reports a blocked microphone and a full voice", async () => {
    const blocked = harness({ media: async () => Promise.reject(new DOMException("denied", "NotAllowedError")) });
    await blocked.manager.join();
    expect(blocked.manager.state()).toEqual({ phase: "error", error: "microphone-blocked" });
    expect(blocked.sent).toEqual([]);

    const full = harness();
    await full.manager.join();
    full.push({ type: "voice-error", error: "voice-full" });
    expect(full.manager.state()).toEqual({ phase: "error", error: "voice-full" });
    expect(full.stream.tracks[0]?.stopped).toBe(true);
    expect(full.listeners.size).toBe(0);
  });
});

describe("voice pushes (REQ-004)", () => {
  it("keeps only well-formed voice pushes", () => {
    expect(
      parseStatelessMessage(JSON.stringify({ type: "voice-roster", self: "a", peers: [{ peerId: "b", name: "bob", x: 1, y: 2, extra: 1 }] })),
    ).toEqual({ type: "voice-roster", self: "a", peers: [{ peerId: "b", name: "bob", x: 1, y: 2 }] });
    expect(parseStatelessMessage(JSON.stringify({ type: "voice-signal", from: "b", signal: { candidate: {} } }))).toEqual({
      type: "voice-signal",
      from: "b",
      signal: { candidate: {} },
    });
    expect(parseStatelessMessage(JSON.stringify({ type: "voice-error", error: "voice-full" }))).toEqual({
      type: "voice-error",
      error: "voice-full",
    });
    expect(parseStatelessMessage(JSON.stringify({ type: "voice-roster", self: "a", peers: [{ peerId: "", name: "x", x: 0, y: 0 }] }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "voice-roster", self: "a".repeat(65), peers: [] }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "voice-signal", from: "b", signal: [] }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "voice-error", error: "other" }))).toBeNull();
  });
});

describe("ICE client (REQ-003)", () => {
  it("fetches the ICE servers with the token and checks the shape", async () => {
    const calls: { url: string; auth: string | null }[] = [];
    const body = { iceServers: [{ urls: ["turn:localhost:3478"], username: "1:sub", credential: "c" }], ttl: 3600 };
    const api = createVoiceApi("http://sync.test", "canvas a", () => "token-a", async (input, init) => {
      calls.push({ url: String(input), auth: new Headers(init?.headers).get("Authorization") });
      return new Response(JSON.stringify(body), { status: 200 });
    });
    await expect(api.iceServers()).resolves.toEqual(body.iceServers);
    expect(calls).toEqual([{ url: "http://sync.test/api/v1/canvases/canvas%20a/voice/ice-servers", auth: "Bearer token-a" }]);

    const refused = createVoiceApi("http://sync.test", "c", () => "t", async () => new Response("{}", { status: 403 }));
    await expect(refused.iceServers()).rejects.toBeInstanceOf(VoiceApiError);
    const bad = createVoiceApi("http://sync.test", "c", () => "t", async () => new Response(JSON.stringify({ iceServers: [{ urls: ["http://x"] }], ttl: 1 })));
    await expect(bad.iceServers()).rejects.toBeInstanceOf(VoiceApiError);
  });
});

describe("0000030 req-001-heard-state: the heard state from link stats", () => {
  const RECEIVER_REPORT = { type: "remote-inbound-rtp", kind: "audio", roundTripTime: 0.01 };

  async function linked() {
    vi.useFakeTimers();
    const h = harness();
    await h.manager.join();
    h.push({ type: "voice-roster", self: "a", peers: [{ peerId: "b", name: "bob", x: 100, y: 0 }] });
    await vi.advanceTimersByTimeAsync(0);
    const peer = h.peers[0]!;
    peer.connect();
    return { h, peer };
  }

  const heard = (manager: VoiceManager) => {
    const state = manager.state();
    return state.phase === "joined" ? state.heard : undefined;
  };

  it("AC-1: a receiver report on a connected link sets heard", async () => {
    const { h, peer } = await linked();
    expect(heard(h.manager)).toBe(false);
    peer.stats = [{ type: "outbound-rtp", kind: "audio" }, RECEIVER_REPORT];
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(heard(h.manager)).toBe(true);
    const listener = vi.fn();
    h.manager.subscribe(listener);
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(listener).not.toHaveBeenCalled();
    peer.stats = [];
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(heard(h.manager)).toBe(false);
    h.manager.leave();
  });

  it("AC-2: no report, a video report, a failed call, or Mute keeps heard false", async () => {
    const { h, peer } = await linked();
    peer.stats = [{ type: "outbound-rtp", kind: "audio" }, { type: "remote-inbound-rtp", kind: "video" }];
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(heard(h.manager)).toBe(false);
    peer.stats = null;
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(heard(h.manager)).toBe(false);
    peer.stats = [RECEIVER_REPORT];
    h.manager.setMuted(true);
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(heard(h.manager)).toBe(false);
    h.manager.setMuted(false);
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(heard(h.manager)).toBe(true);
    h.manager.setMuted(true);
    expect(heard(h.manager)).toBe(false);
    h.manager.leave();
  });

  it("AC-2: a link that is not connected is never polled", async () => {
    vi.useFakeTimers();
    const h = harness();
    await h.manager.join();
    h.push({ type: "voice-roster", self: "a", peers: [{ peerId: "b", name: "bob", x: 100, y: 0 }] });
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(h.peers[0]!.statsCalls).toBe(0);
    expect(heard(h.manager)).toBe(false);
    h.manager.leave();
  });

  it("AC-3: leave stops the poll", async () => {
    const { h, peer } = await linked();
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS);
    expect(peer.statsCalls).toBe(1);
    h.manager.leave();
    await vi.advanceTimersByTimeAsync(VOICE_HEARD_INTERVAL_MS * 3);
    expect(peer.statsCalls).toBe(1);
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

describe("0000053 voice after a reconnect or a stop (ADR-0069)", () => {
  const near = { type: "voice-roster" as const, peers: [{ peerId: "b", name: "bob", x: 1, y: 1 }] };

  it("REQ-001 AC-1: a return to connected sends voice-join with the view centre", async () => {
    const h = harness({ centre: { x: 10, y: 20 } });
    await h.manager.join();
    h.moveTo({ x: 30, y: 40 });
    h.setStatus("reconnecting");
    expect(h.sent.filter((message) => message.type === "voice-join")).toHaveLength(1);
    h.setStatus("connected");
    expect(h.sent.at(-1)).toEqual({ type: "voice-join", x: 30, y: 40 });
    expect(h.manager.state()).toMatchObject({ phase: "joined" });
    h.manager.leave();
  });

  it("REQ-001 AC-2: a roster with a new self rebuilds the links, and the same self keeps them", async () => {
    const h = harness();
    await h.manager.join();
    h.push({ ...near, self: "a" });
    await flush();
    expect(h.peers).toHaveLength(1);
    h.push({ ...near, self: "a" });
    await flush();
    expect(h.peers).toHaveLength(1);
    expect(h.peers[0]?.closed).toBe(false);

    h.setStatus("reconnecting");
    h.setStatus("connected");
    h.push({ ...near, self: "c" });
    await flush();
    expect(h.peers[0]?.closed).toBe(true);
    expect(h.peers).toHaveLength(2);
    expect(h.peers[1]?.closed).toBe(false);
    h.manager.leave();
  });

  it("REQ-002 AC-1: a stop ends voice, stops each track, and closes each link", async () => {
    const h = harness();
    await h.manager.join();
    h.push({ ...near, self: "a" });
    await flush();
    h.setStatus("stopped");
    expect(h.manager.state()).toEqual({ phase: "error", error: "unavailable" });
    expect(h.stream.tracks[0]?.stopped).toBe(true);
    expect(h.peers[0]?.closed).toBe(true);
    expect(h.listeners.size).toBe(0);

    // A later join on the stopped session opens no microphone.
    h.getUserMedia.mockClear();
    await h.manager.join();
    expect(h.getUserMedia).not.toHaveBeenCalled();
    expect(h.manager.state()).toEqual({ phase: "error", error: "unavailable" });
  });
});
