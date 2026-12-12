/**
 * The proximity voice peer manager (0000025 REQ-004, ADR-0036). Audio flows between browsers over
 * WebRTC. The sync server only relays the roster and the signals, and never sees the audio.
 */
import { chooseVoiceLinks, isChatPoint, isVoiceOfferer, MAX_VOICE_LINKS, type ChatPoint } from "@event-storming/board-model";
import type { ConnectionStatus, VoiceClientMessage, VoicePeer, VoicePush } from "./session";
import type { IceServer } from "./voiceApi";

export type { VoiceClientMessage, VoicePush } from "./session";

/** The manager reads the view centre this often while in voice. */
export const VOICE_MOVE_INTERVAL_MS = 500;
/** The manager sends `voice-move` once the centre moved this many canvas units. */
export const VOICE_MOVE_MIN_DISTANCE = 50;
/** The manager reads the stats of each connected link this often while in voice (0000030 REQ-001, ADR-0043). */
export const VOICE_HEARD_INTERVAL_MS = 1_000;

/** The view centre before the scene reports one. */
const ORIGIN: ChatPoint = { x: 0, y: 0 };

/** The part of `RTCPeerConnection` the manager drives. Tests pass a fake. */
export interface VoicePeerConnection {
  connectionState: RTCPeerConnectionState;
  onicecandidate: ((event: { candidate: RTCIceCandidate | null }) => void) | null;
  ontrack: ((event: { streams: readonly MediaStream[] }) => void) | null;
  onconnectionstatechange: (() => void) | null;
  addTrack(track: MediaStreamTrack, stream: MediaStream): unknown;
  createOffer(): Promise<RTCSessionDescriptionInit>;
  createAnswer(): Promise<RTCSessionDescriptionInit>;
  setLocalDescription(description: RTCSessionDescriptionInit): Promise<void>;
  setRemoteDescription(description: RTCSessionDescriptionInit): Promise<void>;
  addIceCandidate(candidate: RTCIceCandidateInit): Promise<void>;
  getStats(): Promise<RTCStatsReport>;
  close(): void;
}

/** The voice channel of the canvas session. */
export interface VoiceTransport {
  onVoice(listener: (push: VoicePush) => void): () => void;
  sendVoice(message: VoiceClientMessage): void;
  /** Each change of the canvas link status. A return to `connected` rejoins, and `stopped` ends voice (ADR-0069). */
  onStatus?(listener: (status: ConnectionStatus) => void): () => void;
}

export interface VoiceManagerOptions {
  transport: VoiceTransport;
  iceServers: () => Promise<IceServer[]>;
  /** The canvas point at the centre of the view, or null before the scene starts. */
  viewCentre: () => ChatPoint | null;
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  createPeer?: (config: RTCConfiguration) => VoicePeerConnection;
}

/** A linked person whose link reached `connected`. */
export interface VoiceTalker {
  peerId: string;
  name: string;
  stream: MediaStream | null;
}

export type VoiceError = "microphone-blocked" | "voice-full" | "unavailable";

export type VoiceState =
  | { phase: "idle" }
  | { phase: "joining" }
  | {
      phase: "joined";
      muted: boolean;
      talking: VoiceTalker[];
      /** True when Mute is off and a nearby browser reports that it receives this audio (ADR-0043). */
      heard: boolean;
    }
  | { phase: "error"; error: VoiceError };

export interface VoiceManager {
  /** Opens the microphone and joins voice. It never throws. A failure shows in the state. */
  join(): Promise<void>;
  setMuted(muted: boolean): void;
  /** Sends `voice-leave`, closes every link, and stops every track. */
  leave(): void;
  /** The current state. The object changes only when the state changes. */
  state(): VoiceState;
  subscribe(listener: () => void): () => void;
}

/** True when the state is joined and a nearby browser hears the learner (0000030 REQ-002, ADR-0043). */
export function isVoiceHeard(state: VoiceState): boolean {
  return state.phase === "joined" && state.heard;
}

/**
 * Calls the listener once, the first time a nearby browser hears the learner, then stops listening.
 * The page keeps the result, so leaving voice never undoes a finished voice step (ADR-0043).
 * Returns the unsubscribe.
 */
export function onceVoiceHeard(manager: VoiceManager, listener: () => void): () => void {
  if (isVoiceHeard(manager.state())) {
    listener();
    return () => {};
  }
  const unsubscribe = manager.subscribe(() => {
    if (!isVoiceHeard(manager.state())) return;
    unsubscribe();
    listener();
  });
  return unsubscribe;
}

interface Link {
  peer: VoicePeerConnection;
  stream: MediaStream | null;
  remoteSet: boolean;
  pending: RTCIceCandidateInit[];
  /** Runs the signal steps of one link in order. */
  queue: Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads a session description from a signal. Any other shape gives null. */
function readDescription(signal: Record<string, unknown>): RTCSessionDescriptionInit | null {
  const { description } = signal;
  if (!isRecord(description) || typeof description.sdp !== "string") return null;
  if (description.type !== "offer" && description.type !== "answer") return null;
  return { type: description.type, sdp: description.sdp };
}

/** Reads an ICE candidate from a signal, keeping only its known fields. Any other shape gives null. */
function readCandidate(signal: Record<string, unknown>): RTCIceCandidateInit | null {
  const { candidate } = signal;
  if (!isRecord(candidate)) return null;
  const result: RTCIceCandidateInit = {};
  if (typeof candidate.candidate === "string") result.candidate = candidate.candidate;
  if (typeof candidate.sdpMid === "string" || candidate.sdpMid === null) result.sdpMid = candidate.sdpMid;
  if (typeof candidate.sdpMLineIndex === "number" || candidate.sdpMLineIndex === null) {
    result.sdpMLineIndex = candidate.sdpMLineIndex;
  }
  if (typeof candidate.usernameFragment === "string") result.usernameFragment = candidate.usernameFragment;
  return result;
}

/**
 * True when the report holds a receiver report for audio. A browser lists it once the other side
 * reports the audio it got, so a nearby person receives this microphone (ADR-0043).
 */
export function hasAudioReceiverReport(report: RTCStatsReport): boolean {
  for (const record of report.values() as Iterable<unknown>) {
    if (isRecord(record) && record.type === "remote-inbound-rtp" && record.kind === "audio") return true;
  }
  return false;
}

function browserGetUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia(constraints);
}

function browserCreatePeer(config: RTCConfiguration): VoicePeerConnection {
  return new RTCPeerConnection(config) as unknown as VoicePeerConnection;
}

/** Builds the peer manager. It opens no microphone until `join`. */
export function createVoiceManager(options: VoiceManagerOptions): VoiceManager {
  const { transport, viewCentre } = options;
  const getUserMedia = options.getUserMedia ?? browserGetUserMedia;
  const createPeer = options.createPeer ?? browserCreatePeer;
  const listeners = new Set<() => void>();
  const links = new Map<string, Link>();
  let current: VoiceState = { phase: "idle" };
  let local: MediaStream | null = null;
  let iceServers: IceServer[] = [];
  let muted = false;
  let self = "";
  let roster: VoicePeer[] = [];
  let sentCentre: ChatPoint = ORIGIN;
  let unsubscribe: (() => void) | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let heardTimer: ReturnType<typeof setInterval> | null = null;
  // The last stats poll found a receiver report on a connected link. Mute hides it.
  let reported = false;
  let polling = false;
  // Each join or leave starts a new generation, so a late microphone answer is dropped.
  let generation = 0;
  // A stopped session sends nothing more, so voice cannot start again (ADR-0069).
  let stopped = false;

  function setState(next: VoiceState): void {
    current = next;
    for (const listener of listeners) listener();
  }

  function publish(): void {
    if (current.phase !== "joined") return;
    const names = new Map(roster.map((peer) => [peer.peerId, peer.name]));
    const talking: VoiceTalker[] = [];
    for (const [peerId, link] of links) {
      const name = names.get(peerId);
      if (name !== undefined && link.peer.connectionState === "connected") {
        talking.push({ peerId, name, stream: link.stream });
      }
    }
    setState({ phase: "joined", muted, talking, heard: reported && !muted });
  }

  /** Reads the stats of each connected link. A failed call counts as no report. */
  async function pollHeard(): Promise<void> {
    if (polling || current.phase !== "joined") return;
    polling = true;
    const mine = generation;
    const connected = [...links.values()].filter((link) => link.peer.connectionState === "connected");
    const found = await Promise.all(
      connected.map((link) => link.peer.getStats().then(hasAudioReceiverReport, () => false)),
    );
    polling = false;
    if (generation !== mine || current.phase !== "joined") return;
    const next = found.some(Boolean);
    if (next === reported) return;
    reported = next;
    publish();
  }

  function centre(): ChatPoint {
    const point = viewCentre();
    return point && isChatPoint(point.x, point.y) ? { x: point.x, y: point.y } : ORIGIN;
  }

  function closeLink(peerId: string): void {
    const link = links.get(peerId);
    if (!link) return;
    links.delete(peerId);
    link.peer.onicecandidate = null;
    link.peer.ontrack = null;
    link.peer.onconnectionstatechange = null;
    link.peer.close();
  }

  function openLink(peerId: string): Link {
    const peer = createPeer({ iceServers });
    const link: Link = { peer, stream: null, remoteSet: false, pending: [], queue: Promise.resolve() };
    links.set(peerId, link);
    if (local) {
      for (const track of local.getTracks()) peer.addTrack(track, local);
    }
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        transport.sendVoice({ type: "voice-signal", to: peerId, signal: { candidate: event.candidate.toJSON() } });
      }
    };
    peer.ontrack = (event) => {
      link.stream = event.streams[0] ?? null;
      publish();
    };
    peer.onconnectionstatechange = () => publish();
    return link;
  }

  /** Runs one signal step on a link. A failed step closes the link. */
  function step(peerId: string, link: Link, run: () => Promise<void>): void {
    link.queue = link.queue.then(run).catch(() => {
      if (links.get(peerId) === link) {
        closeLink(peerId);
        publish();
      }
    });
  }

  function offer(peerId: string, link: Link): void {
    step(peerId, link, async () => {
      const description = await link.peer.createOffer();
      await link.peer.setLocalDescription(description);
      transport.sendVoice({
        type: "voice-signal",
        to: peerId,
        signal: { description: { type: description.type, sdp: description.sdp } },
      });
    });
  }

  /** Links to the chosen peers and closes every other link. */
  function relink(): void {
    const chosen = chooseVoiceLinks(centre(), roster, new Set(links.keys()));
    const keep = new Set(chosen);
    for (const peerId of [...links.keys()]) {
      if (!keep.has(peerId)) closeLink(peerId);
    }
    for (const peerId of chosen) {
      if (links.has(peerId)) continue;
      const link = openLink(peerId);
      if (isVoiceOfferer(self, peerId)) offer(peerId, link);
    }
    publish();
  }

  function handleSignal(from: string, signal: Record<string, unknown>): void {
    const description = readDescription(signal);
    let link = links.get(from);
    if (!link) {
      // The other side chose this browser first. Answer only a peer that this browser would choose too,
      // so a far peer cannot open a link to this microphone.
      const eligible = chooseVoiceLinks(centre(), roster, new Set([...links.keys(), from])).includes(from);
      if (description?.type !== "offer" || !eligible || links.size >= MAX_VOICE_LINKS) return;
      link = openLink(from);
    }
    const target = link;
    if (description) {
      step(from, target, async () => {
        await target.peer.setRemoteDescription(description);
        target.remoteSet = true;
        for (const candidate of target.pending.splice(0)) await target.peer.addIceCandidate(candidate);
        if (description.type === "offer") {
          const answer = await target.peer.createAnswer();
          await target.peer.setLocalDescription(answer);
          transport.sendVoice({
            type: "voice-signal",
            to: from,
            signal: { description: { type: answer.type, sdp: answer.sdp } },
          });
        }
      });
      return;
    }
    const candidate = readCandidate(signal);
    if (!candidate) return;
    step(from, target, async () => {
      if (target.remoteSet) await target.peer.addIceCandidate(candidate);
      else target.pending.push(candidate);
    });
  }

  /** Closes every link, stops every track, and stops listening. */
  function teardown(): void {
    generation += 1;
    if (timer) clearInterval(timer);
    timer = null;
    if (heardTimer) clearInterval(heardTimer);
    heardTimer = null;
    reported = false;
    polling = false;
    unsubscribe?.();
    unsubscribe = null;
    for (const peerId of [...links.keys()]) closeLink(peerId);
    for (const track of local?.getTracks() ?? []) track.stop();
    local = null;
    roster = [];
    self = "";
  }

  function handlePush(push: VoicePush): void {
    if (current.phase !== "joined") return;
    if (push.type === "voice-roster") {
      // A new peer id means the server dropped this browser and added it again.
      // The far sides closed their links, so each old link is dead (ADR-0069).
      if (self !== "" && push.self !== self) {
        for (const peerId of [...links.keys()]) closeLink(peerId);
      }
      self = push.self;
      roster = push.peers;
      relink();
    } else if (push.type === "voice-signal") {
      handleSignal(push.from, push.signal);
    } else {
      teardown();
      setState({ phase: "error", error: push.error === "voice-full" ? "voice-full" : "unavailable" });
    }
  }

  function tick(): void {
    const point = centre();
    if (Math.hypot(point.x - sentCentre.x, point.y - sentCentre.y) < VOICE_MOVE_MIN_DISTANCE) return;
    sentCentre = point;
    transport.sendVoice({ type: "voice-move", x: point.x, y: point.y });
    relink();
  }

  function handleStatus(status: ConnectionStatus): void {
    if (status === "stopped") {
      stopped = true;
      if (current.phase === "joining" || current.phase === "joined") {
        teardown();
        setState({ phase: "error", error: "unavailable" });
      }
    } else if (status === "connected" && current.phase === "joined") {
      // A reconnect may have dropped this browser from the roster. A repeat join only moves a member.
      sentCentre = centre();
      transport.sendVoice({ type: "voice-join", x: sentCentre.x, y: sentCentre.y });
    }
  }

  transport.onStatus?.(handleStatus);

  return {
    async join() {
      if (current.phase === "joining" || current.phase === "joined") return;
      if (stopped) {
        setState({ phase: "error", error: "unavailable" });
        return;
      }
      const mine = ++generation;
      setState({ phase: "joining" });
      let stream: MediaStream;
      try {
        stream = await getUserMedia({ audio: true });
      } catch {
        if (generation === mine) setState({ phase: "error", error: "microphone-blocked" });
        return;
      }
      if (generation !== mine) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      local = stream;
      try {
        iceServers = await options.iceServers();
      } catch {
        if (generation === mine) {
          teardown();
          setState({ phase: "error", error: "unavailable" });
        }
        return;
      }
      if (generation !== mine) return;
      muted = false;
      setState({ phase: "joined", muted, talking: [], heard: false });
      unsubscribe = transport.onVoice(handlePush);
      sentCentre = centre();
      transport.sendVoice({ type: "voice-join", x: sentCentre.x, y: sentCentre.y });
      timer = setInterval(tick, VOICE_MOVE_INTERVAL_MS);
      heardTimer = setInterval(() => void pollHeard(), VOICE_HEARD_INTERVAL_MS);
    },
    setMuted(next) {
      if (current.phase !== "joined") return;
      muted = next;
      for (const track of local?.getTracks() ?? []) track.enabled = !next;
      publish();
    },
    leave() {
      const joined = current.phase === "joined";
      teardown();
      if (joined) transport.sendVoice({ type: "voice-leave" });
      setState({ phase: "idle" });
    },
    state: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
