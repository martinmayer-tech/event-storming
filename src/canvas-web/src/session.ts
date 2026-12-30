import {
  HocuspocusProvider,
  HocuspocusProviderWebsocket,
  WebSocketStatus,
} from "@hocuspocus/provider";
import { isChatPoint, type LiveCursor, type LiveEditing } from "@event-storming/board-model";
import * as Y from "yjs";
import { RenewalError, type TokenOptions } from "./auth";
import { cleanChatMessage, isChatMessage, type ChatMessage } from "./chatApi";
import { codePointLength, isActorKind, isHistoryEntry, type ActorKind, type HistoryEntry } from "./historyApi";
import { cleanSnapshot, isSnapshot, type Snapshot } from "./snapshotApi";
import type { LastKnownRole, LocalCopy, LocalStore } from "./localStore";
import { createAwarenessPacer } from "./awarenessPacer";
import { parseEpochPush, presentedEpoch, RESTORED_REASON, withEpoch } from "./restoreEpoch";
import { readPeers, type AwarenessView, type OwnEdit, type RemotePeer } from "./livePeers";

/** The link state the page shows (ADR-0016). */
/** `stopped` follows `destroy`. The canvas no longer syncs until a reload (ADR-0066). */
export type ConnectionStatus = "connected" | "reconnecting" | "offline" | "stopped";

/** The provider waits at most this long between reconnect attempts. */
export const MAX_RECONNECT_DELAY_MS = 5000;
/** The provider treats a link with no message for this long as dead. */
export const DEAD_LINK_TIMEOUT_MS = 10_000;
/** The awareness heartbeat keeps a healthy idle link under the dead-link timeout. */
export const HEARTBEAT_INTERVAL_MS = 4000;
/** Renewed tokens the server may refuse in a row before the page asks for a reload. */
const MAX_TOKEN_RETRIES = 3;
/** The first wait before a failed renewal tries again while online (ADR-0073). */
export const RENEWAL_RETRY_FIRST_MS = 1000;
/** The longest wait between renewal tries. */
export const RENEWAL_RETRY_MAX_MS = 30_000;

/**
 * `invalid-update` means the server refused an update from this page (ADR-0020). `canvas-limit` means
 * this person owns the most canvases allowed, so they cannot claim this one (ADR-0151).
 */
export type DenialReason = "canvas-limit" | "forbidden" | "invalid-token" | "invalid-update" | "origin" | "unknown";

/** The document close reason of an update the server refused (REQ-004). */
export const INVALID_UPDATE_REASON = "invalid-update";

/** What the sync server allows this user to do on the canvas. */
export type CanvasAccess =
  | { state: "pending" }
  | { state: "granted"; readOnly: boolean }
  | { state: "denied"; reason: DenialReason };

const KNOWN_REASONS: readonly DenialReason[] = ["canvas-limit", "forbidden", "invalid-token", "origin"];

export function accessFromScope(scope: string): CanvasAccess {
  return { state: "granted", readOnly: scope === "readonly" };
}

/** Keeps only known reasons, so server text never reaches the page. */
export function accessFromFailure(reason: string): CanvasAccess {
  const known = KNOWN_REASONS.find((candidate) => candidate === reason);
  return { state: "denied", reason: known ?? "unknown" };
}

/** The page access a last known role allows before the server answers (ADR-0017). */
function accessFromLastRole(role: LastKnownRole | null): CanvasAccess {
  if (role === "owner" || role === "editor") {
    return { state: "granted", readOnly: false };
  }
  return role === "viewer" ? { state: "granted", readOnly: true } : { state: "pending" };
}

/** The server scope tells only read-write from read-only, so a read-write subject counts as editor. */
function lastRoleFromScope(scope: string): LastKnownRole {
  return scope === "readonly" ? "viewer" : "editor";
}

/** One person or agent on the canvas, as the server's presence push gives it (ADR-0023). */
export interface PresenceActor {
  kind: ActorKind;
  id: string;
  name: string;
  lastSeenAt: string;
}

/** Who this connection is, as the server's self message tells it (ADR-0191). */
export interface SelfInfo {
  /** The OIDC subject, or `agent:{tokenId}`. Ballots, pins, and authors name it. */
  id: string;
  name: string;
  role: "owner" | "editor" | "viewer";
}

/** The narrator's view centre and scale, which follow-me relays (ADR-0191). */
export interface FollowView {
  x: number;
  y: number;
  scale: number;
}

/** The scale range of the board view, so a relayed view stays one the board can show. */
const FOLLOW_MIN_SCALE = 0.1;
const FOLLOW_MAX_SCALE = 4;
/** The farthest centre a relayed view may name. */
const FOLLOW_MAX_OFFSET = 1e9;

function isFollowView(value: Record<string, unknown>): boolean {
  const { x, y, scale } = value;
  return (
    typeof x === "number" &&
    typeof y === "number" &&
    typeof scale === "number" &&
    Math.abs(x) <= FOLLOW_MAX_OFFSET &&
    Math.abs(y) <= FOLLOW_MAX_OFFSET &&
    scale >= FOLLOW_MIN_SCALE &&
    scale <= FOLLOW_MAX_SCALE
  );
}

/** A stateless message the sync server pushes to the browsers of a canvas. */
export type StatelessMessage =
  | { type: "presence"; actors: PresenceActor[] }
  | { type: "self"; self: SelfInfo }
  | { type: "follow-view"; view: FollowView }
  | { type: "history"; entry: HistoryEntry }
  | { type: "chat"; message: ChatMessage }
  | { type: "edit-start"; since: number }
  | { type: "snapshot"; snapshot: Snapshot }
  | VoicePush;

/** A person in voice, as the roster push gives them (0000025, ADR-0036). */
export interface VoicePeer {
  peerId: string;
  name: string;
  x: number;
  y: number;
}

/** A voice push from the sync server (0000025 REQ-002). */
export type VoicePush =
  | { type: "voice-roster"; self: string; peers: VoicePeer[] }
  | { type: "voice-signal"; from: string; signal: Record<string, unknown> }
  | { type: "voice-error"; error: "voice-full" | "voice-refused" };

/** A voice message the browser sends to the sync server (0000025 REQ-002). */
export type VoiceClientMessage =
  | { type: "voice-join"; x: number; y: number }
  | { type: "voice-move"; x: number; y: number }
  | { type: "voice-leave" }
  | { type: "voice-signal"; to: string; signal: Record<string, unknown> };

/** The longest peer id a voice push may name, as the server sets. */
const MAX_VOICE_PEER_ID_LENGTH = 64;
/** A roster holds at most this many peers, as the server caps voice at 50 people. */
const MAX_VOICE_PEERS = 50;

function isPeerId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_VOICE_PEER_ID_LENGTH;
}

function isVoicePeer(value: unknown): value is VoicePeer {
  if (typeof value !== "object" || value === null) return false;
  const { peerId, name, x, y } = value as Record<string, unknown>;
  return (
    isPeerId(peerId) &&
    typeof name === "string" &&
    name.length > 0 &&
    codePointLength(name) <= 64 &&
    isChatPoint(x, y)
  );
}

/** Reads a voice push. A bad shape gives null. The result keeps only the fields of the schema. */
function parseVoicePush(message: Record<string, unknown>): VoicePush | null {
  if (message.type === "voice-roster") {
    const { self, peers } = message;
    if (!isPeerId(self) || !Array.isArray(peers) || peers.length > MAX_VOICE_PEERS || !peers.every(isVoicePeer)) {
      return null;
    }
    return { type: "voice-roster", self, peers: peers.map(({ peerId, name, x, y }) => ({ peerId, name, x, y })) };
  }
  if (message.type === "voice-signal") {
    const { from, signal } = message;
    if (!isPeerId(from) || typeof signal !== "object" || signal === null || Array.isArray(signal)) return null;
    return { type: "voice-signal", from, signal: signal as Record<string, unknown> };
  }
  if (message.type === "voice-error" && (message.error === "voice-full" || message.error === "voice-refused")) {
    return { type: "voice-error", error: message.error };
  }
  return null;
}

function isPresenceActor(value: unknown): value is PresenceActor {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { kind, id, name, lastSeenAt } = value as Record<string, unknown>;
  return (
    isActorKind(kind) &&
    typeof id === "string" &&
    id.length > 0 &&
    typeof name === "string" &&
    name.length > 0 &&
    codePointLength(name) <= 64 &&
    typeof lastSeenAt === "string"
  );
}

/** The server writes `type` first, so a history push starts with this text. */
const HISTORY_PUSH_PREFIX = '{"type":"history"';
/** The server writes `type` first, so a chat push starts with this text. */
const CHAT_PUSH_PREFIX = '{"type":"chat"';
/** The server writes `type` first, so a voice push starts with this text. */
const VOICE_PUSH_PREFIX = '{"type":"voice-';

/**
 * Reads a stateless push. A message of an unknown type or a bad shape gives null, so the page ignores it.
 * The result keeps only the fields of the schema.
 */
export function parseStatelessMessage(payload: string): StatelessMessage | null {
  let body: unknown;
  try {
    body = JSON.parse(payload);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) {
    return null;
  }
  const message = body as Record<string, unknown>;
  if (message.type === "presence") {
    const { actors } = message;
    if (!Array.isArray(actors) || !actors.every(isPresenceActor)) {
      return null;
    }
    return {
      type: "presence",
      actors: actors.map(({ kind, id, name, lastSeenAt }) => ({ kind, id, name, lastSeenAt })),
    };
  }
  if (message.type === "history" && isHistoryEntry(message.entry)) {
    const { id, at, actor, action, stickyId, stickyKind, excerpt } = message.entry;
    return {
      type: "history",
      entry: { id, at, actor: { kind: actor.kind, id: actor.id, name: actor.name }, action, stickyId, stickyKind, excerpt },
    };
  }
  if (message.type === "chat" && isChatMessage(message.message)) {
    return { type: "chat", message: cleanChatMessage(message.message) };
  }
  if (message.type === "self") {
    const { id, name, role } = message;
    if (typeof id !== "string" || id.length === 0 || id.length > 200) return null;
    if (typeof name !== "string" || name.length === 0 || codePointLength(name) > 64) return null;
    if (role !== "owner" && role !== "editor" && role !== "viewer") return null;
    return { type: "self", self: { id, name, role } };
  }
  if (message.type === "snapshot") {
    // A step change saved a snapshot on its own (ADR-0210). The push holds no canDelete, so the list reads it again.
    return isSnapshot(message.snapshot, true) ? { type: "snapshot", snapshot: cleanSnapshot(message.snapshot) } : null;
  }
  if (message.type === "edit-start") {
    // The server time this page's edit began, which the lock rule compares (ADR-0209).
    const { since } = message;
    return typeof since === "number" && Number.isFinite(since) ? { type: "edit-start", since } : null;
  }
  if (message.type === "follow-view") {
    if (!isFollowView(message)) return null;
    return { type: "follow-view", view: { x: message.x as number, y: message.y as number, scale: message.scale as number } };
  }
  return parseVoicePush(message);
}

export type CanvasSession = {
  doc: Y.Doc;
  status: ConnectionStatus;
  access: CanvasAccess;
  /** Local Yjs transactions since the server last acknowledged a sync. */
  unsyncedChanges: number;
  onStatus(listener: (status: ConnectionStatus) => void): () => void;
  onAccess(listener: (access: CanvasAccess) => void): () => void;
  onUnsyncedChanges(listener: (count: number) => void): () => void;
  /** The actors of the last presence push. Absent on a session with no stateless channel. */
  presence?: PresenceActor[];
  /** Receives each presence push (REQ-001). */
  onPresence?(listener: (actors: PresenceActor[]) => void): () => void;
  /** Receives each new or merged history entry the server pushes (REQ-002). */
  onHistory?(listener: (entry: HistoryEntry) => void): () => void;
  /** Receives each chat message the server pushes (0000024 REQ-002). */
  onChat?(listener: (message: ChatMessage) => void): () => void;
  /** Receives each snapshot that a workshop step change saved (ADR-0210). */
  onSnapshot?(listener: (snapshot: Snapshot) => void): () => void;
  /** Receives each voice push (0000025 REQ-004). */
  onVoice?(listener: (push: VoicePush) => void): () => void;
  /** Sends a voice message as a stateless message (0000025 REQ-004). */
  sendVoice?(message: VoiceClientMessage): void;
  /** Who this connection is, once the server's self message arrives (ADR-0191). */
  self?: SelfInfo;
  /** Receives each self message, as after a reconnect with a new role. */
  onSelf?(listener: (self: SelfInfo) => void): () => void;
  /** Receives each narrator view that follow-me relays (ADR-0191). */
  onFollowView?(listener: (view: FollowView) => void): () => void;
  /** Sends this narrator's view. The server relays it only from the narrator the workshop names. */
  sendFollowView?(view: FollowView): void;
  /** Sends the pointer in board units, or null once it leaves the board (ADR-0209). */
  setCursor?(cursor: LiveCursor | null): void;
  /** Sends the stickies this page adds, edits, or drags, or null once it lets them go (ADR-0209). */
  setEditing?(editing: LiveEditing | null): void;
  /** This page's own edit, with the server time it began once known. */
  ownEdit?(): OwnEdit | null;
  /** The other pages on the board. Absent on a session with no awareness. */
  peers?(): ReadonlyMap<number, RemotePeer>;
  /** Hears each change of the other pages, a cursor move included, and of this page's own edit. */
  onPeers?(listener: () => void): () => void;
  destroy(): void;
};

/** Returns an access token for the next connect. Rejects with `RenewalError` when renewal fails. */
export type TokenSource = (options?: TokenOptions) => Promise<string>;

/** The provider settings and callbacks the session hands to `@hocuspocus/provider`. */
export interface ProviderConfig {
  url: string;
  name: string;
  document: Y.Doc;
  token: () => Promise<string>;
  maxDelay: number;
  messageReconnectTimeout: number;
  onStatus: (data: { status: WebSocketStatus }) => void;
  onAuthenticated: (data: { scope: string }) => void;
  onAuthenticationFailed: (data: { reason: string }) => void;
  onUnsyncedChanges: (data: { number: number }) => void;
  /** The server acknowledged a sync of the whole document. */
  onSynced?: (data: { state: boolean }) => void;
  /**
   * The socket or the document closed. A document close always arrives with code 1000 (quirk Q3),
   * so only the reason tells an update refusal apart.
   */
  onClose?: (data: { event: { code: number; reason: string } }) => void;
  /** A stateless message from the server, such as a presence or history push (ADR-0023). */
  onStateless?: (data: { payload: string }) => void;
}

/** The part of the provider the session drives. Tests pass a stub. */
export interface ProviderLike {
  connect(): unknown;
  disconnect(): unknown;
  authenticate(): Promise<void>;
  setAwarenessField(key: string, value: unknown): void;
  /** Sets several awareness fields in one update (ADR-0209). A stub without it gets one call per field. */
  setAwarenessFields?(fields: Record<string, unknown>): void;
  /** The awareness of the document, which shows the other pages (ADR-0209). */
  awareness?: AwarenessView & {
    on(event: "change" | "update", listener: () => void): void;
    off(event: "change" | "update", listener: () => void): void;
  };
  /** Sends a stateless message on the document. Absent on a stub with no stateless channel. */
  sendStateless?(payload: string): void;
  /** Sets the sync URL of the next connection, which names the restore epoch (ADR-0214). */
  setUrl?(url: string): void;
  destroy(): void;
}

export interface ConnectOptions {
  createProvider?: (config: ProviderConfig) => ProviderLike;
  /** Receives the browser `online` and `offline` events. Defaults to `window`. */
  target?: EventTarget;
  isOnline?: () => boolean;
  /** The document to open. Defaults to a new one. */
  doc?: Y.Doc;
  /** The local copy of the canvas. `copy` is the copy already loaded into `doc`, if any. */
  local?: { store: LocalStore; copy: LocalCopy | null };
  /**
   * Runs once the server refused the board for a restore and the local copy is gone (ADR-0214).
   * Defaults to a reload, which opens the restored board.
   */
  onRestored?: () => void;
}

/** The provider and the socket it runs on. The reconnect settings live on the socket. */
export type LinkProvider = ProviderLike & {
  provider: HocuspocusProvider;
  socket: HocuspocusProviderWebsocket;
};

/**
 * Builds the socket with the reconnect settings, then attaches the document provider to it.
 * A provider on an explicit socket does not connect or disconnect it, so this wrapper does.
 */
export function createLinkProvider(config: ProviderConfig): LinkProvider {
  const { url, maxDelay, messageReconnectTimeout, ...documentConfig } = config;
  const socket = new HocuspocusProviderWebsocket({ url, maxDelay, messageReconnectTimeout });
  const provider = new HocuspocusProvider({ ...documentConfig, websocketProvider: socket });
  provider.attach();
  return {
    provider,
    socket,
    connect: () => socket.connect(),
    disconnect: () => socket.disconnect(),
    authenticate: () => provider.authenticate(),
    setAwarenessField: (key, value) => provider.setAwarenessField(key, value),
    setAwarenessFields(fields) {
      const awareness = provider.awareness;
      if (!awareness) return;
      // One local state change gives one update, so the fields share one slot of the pace.
      awareness.setLocalState({ ...(awareness.getLocalState() ?? {}), ...fields });
    },
    ...(provider.awareness ? { awareness: provider.awareness as unknown as NonNullable<ProviderLike["awareness"]> } : {}),
    sendStateless: (payload) => provider.sendStateless(payload),
    setUrl(next) {
      // The socket reads its URL on each connect.
      socket.configuration.url = next;
    },
    destroy() {
      provider.destroy();
      socket.destroy();
    },
  };
}

function browserIsOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

/**
 * Opens the shared canvas document named by the canvas id.
 * The provider calls `getToken` after each socket opens, so a renewal runs only once the server is reachable.
 */
export function connectCanvas(
  canvasId: string,
  url: string,
  getToken: TokenSource,
  options: ConnectOptions = {},
): CanvasSession {
  const createProvider = options.createProvider ?? createLinkProvider;
  const target = options.target ?? (typeof window === "undefined" ? undefined : window);
  const isOnline = options.isOnline ?? browserIsOnline;

  const doc = options.doc ?? new Y.Doc();
  const local = options.local?.store ?? null;
  let localCopy = options.local?.copy ?? null;
  let creatingCopy = false;
  // A forbidden refusal clears the local copy, and no new copy may appear after it.
  let forbidden = false;
  // The restore epoch of the board this page holds (ADR-0214). A restore refusal clears the copy as forbidden does.
  let epoch = localCopy?.epoch ?? null;
  let restored = false;
  let lastRole: LastKnownRole | null = null;
  const statusListeners = new Set<(status: ConnectionStatus) => void>();
  const accessListeners = new Set<(access: CanvasAccess) => void>();
  const countListeners = new Set<(count: number) => void>();
  const presenceListeners = new Set<(actors: PresenceActor[]) => void>();
  const historyListeners = new Set<(entry: HistoryEntry) => void>();
  const chatListeners = new Set<(message: ChatMessage) => void>();
  const snapshotListeners = new Set<(snapshot: Snapshot) => void>();
  const voiceListeners = new Set<(push: VoicePush) => void>();
  const selfListeners = new Set<(self: SelfInfo) => void>();
  const followListeners = new Set<(view: FollowView) => void>();

  let socket = WebSocketStatus.Disconnected;
  // A reconnect attempt failed since the link was last up.
  let retryFailed = false;
  let browserOffline = !isOnline();
  // Renewal failed for a reason other than a refusal. A timer, the next connect, or `online` tries again.
  let renewalPending = false;
  let renewalWait = RENEWAL_RETRY_FIRST_MS;
  let renewalRetry: ReturnType<typeof setTimeout> | null = null;
  // A refusal that lasts until the page reloads.
  let stopped = false;
  let destroyed = false;
  let forceRenewal = false;
  let tokenRetries = 0;
  let tokenError: unknown = null;
  const peerListeners = new Set<() => void>();
  let peers: ReadonlyMap<number, RemotePeer> = new Map();
  let ownEdit: OwnEdit | null = null;
  // The last cursor the page queued, as "x,y", or "" for none.
  let lastCursor = "";
  // One pace for every awareness field: the heartbeat, the edit, and the cursor (ADR-0209).
  const pacer = createAwarenessPacer({
    heartbeatMs: HEARTBEAT_INTERVAL_MS,
    send(fields) {
      if (provider.setAwarenessFields) {
        provider.setAwarenessFields(fields);
        return;
      }
      for (const [key, value] of Object.entries(fields)) provider.setAwarenessField(key, value);
    },
  });
  function notifyPeers(): void {
    for (const listener of peerListeners) listener();
  }

  const session: CanvasSession = {
    doc,
    status: "reconnecting",
    access: accessFromLastRole(localCopy?.lastRole ?? null),
    unsyncedChanges: 0,
    presence: [],
    onStatus(listener) {
      statusListeners.add(listener);
      return () => {
        statusListeners.delete(listener);
      };
    },
    onAccess(listener) {
      accessListeners.add(listener);
      return () => {
        accessListeners.delete(listener);
      };
    },
    onUnsyncedChanges(listener) {
      countListeners.add(listener);
      return () => {
        countListeners.delete(listener);
      };
    },
    onPresence(listener) {
      presenceListeners.add(listener);
      return () => {
        presenceListeners.delete(listener);
      };
    },
    onHistory(listener) {
      historyListeners.add(listener);
      return () => {
        historyListeners.delete(listener);
      };
    },
    onChat(listener) {
      chatListeners.add(listener);
      return () => {
        chatListeners.delete(listener);
      };
    },
    onSnapshot(listener) {
      snapshotListeners.add(listener);
      return () => {
        snapshotListeners.delete(listener);
      };
    },
    onVoice(listener) {
      voiceListeners.add(listener);
      return () => {
        voiceListeners.delete(listener);
      };
    },
    sendVoice(message) {
      if (!destroyed && !stopped) provider.sendStateless?.(JSON.stringify(message));
    },
    onSelf(listener) {
      selfListeners.add(listener);
      return () => {
        selfListeners.delete(listener);
      };
    },
    onFollowView(listener) {
      followListeners.add(listener);
      return () => {
        followListeners.delete(listener);
      };
    },
    sendFollowView(view) {
      if (!destroyed && !stopped) provider.sendStateless?.(JSON.stringify({ type: "follow-view", ...view }));
    },
    setCursor(cursor) {
      if (destroyed || stopped) return;
      // Whole board units keep each update short, and a point already sent goes out once.
      const next = cursor === null ? null : { x: Math.round(cursor.x), y: Math.round(cursor.y) };
      const key = next === null ? "" : `${next.x},${next.y}`;
      if (key === lastCursor) return;
      lastCursor = key;
      pacer.set("cursor", next);
    },
    setEditing(editing) {
      if (destroyed || stopped) return;
      const same =
        (ownEdit === null && editing === null) ||
        (ownEdit !== null && editing !== null && ownEdit.editing.mode === editing.mode && ownEdit.editing.ids.join(" ") === editing.ids.join(" "));
      if (same) return;
      const keepSince = ownEdit !== null && editing !== null && [...ownEdit.editing.ids].sort().join(" ") === [...editing.ids].sort().join(" ");
      ownEdit = editing === null ? null : { clientId: doc.clientID, editing, since: keepSince ? (ownEdit?.since ?? null) : null };
      pacer.set("editing", editing);
      notifyPeers();
    },
    ownEdit: () => ownEdit,
    peers: () => peers,
    onPeers(listener) {
      peerListeners.add(listener);
      return () => {
        peerListeners.delete(listener);
      };
    },
    destroy() {
      destroyed = true;
      clearRenewalRetry();
      target?.removeEventListener("online", handleOnline);
      target?.removeEventListener("offline", handleOffline);
      stopHeartbeat();
      // The page learns the canvas no longer syncs, so a failed sign-out never shows a live link (ADR-0066).
      session.status = "stopped";
      for (const listener of statusListeners) listener("stopped");
      statusListeners.clear();
      accessListeners.clear();
      countListeners.clear();
      presenceListeners.clear();
      historyListeners.clear();
      chatListeners.clear();
      snapshotListeners.clear();
      voiceListeners.clear();
      selfListeners.clear();
      followListeners.clear();
      peerListeners.clear();
      provider.awareness?.off("update", readAwareness);
      provider.destroy();
      void local?.close();
      doc.destroy();
    },
  };

  function linkStatus(): ConnectionStatus {
    if (socket === WebSocketStatus.Connected && !browserOffline && !renewalPending) {
      return "connected";
    }
    return browserOffline || renewalPending || retryFailed ? "offline" : "reconnecting";
  }

  function refresh(): void {
    // A late provider event never changes a stopped session.
    if (destroyed) return;
    const next = linkStatus();
    if (socket === WebSocketStatus.Connected) {
      startHeartbeat();
    } else {
      stopHeartbeat();
    }
    if (session.status === next) {
      return;
    }
    session.status = next;
    for (const listener of statusListeners) {
      listener(next);
    }
  }

  function setAccess(next: CanvasAccess): void {
    session.access = next;
    for (const listener of accessListeners) {
      listener(next);
    }
  }

  function setUnsynced(count: number): void {
    if (session.unsyncedChanges === count) {
      return;
    }
    session.unsyncedChanges = count;
    for (const listener of countListeners) {
      listener(count);
    }
  }

  /** Passes a known stateless push to its listeners and drops any other message. */
  function handleStateless(payload: string): void {
    const pushedEpoch = parseEpochPush(payload);
    if (pushedEpoch !== null) {
      epoch = pushedEpoch;
      provider.setUrl?.(withEpoch(url, epoch));
      void localCopy?.setEpoch(epoch);
      return;
    }
    // A bulk import pushes one history entry per sticky. With no open panel, skip the parse,
    // so thousands of pushes cost the page no parsing or garbage (CI Performance gate).
    if (historyListeners.size === 0 && payload.startsWith(HISTORY_PUSH_PREFIX)) return;
    if (chatListeners.size === 0 && payload.startsWith(CHAT_PUSH_PREFIX)) return;
    if (voiceListeners.size === 0 && payload.startsWith(VOICE_PUSH_PREFIX)) return;
    const message = parseStatelessMessage(payload);
    if (message?.type === "presence") {
      session.presence = message.actors;
      for (const listener of presenceListeners) {
        listener(message.actors);
      }
    } else if (message?.type === "history") {
      for (const listener of historyListeners) {
        listener(message.entry);
      }
    } else if (message?.type === "chat") {
      for (const listener of chatListeners) {
        listener(message.message);
      }
    } else if (message?.type === "self") {
      session.self = message.self;
      for (const listener of selfListeners) listener(message.self);
    } else if (message?.type === "follow-view") {
      for (const listener of followListeners) listener(message.view);
    } else if (message?.type === "snapshot") {
      for (const listener of snapshotListeners) listener(message.snapshot);
    } else if (message?.type === "edit-start") {
      if (ownEdit) {
        ownEdit = { ...ownEdit, since: message.since };
        notifyPeers();
      }
    } else if (message) {
      for (const listener of voiceListeners) {
        listener(message);
      }
    }
  }

  let heartbeat = false;

  function startHeartbeat(): void {
    if (heartbeat || destroyed || stopped) {
      return;
    }
    heartbeat = true;
    // The server echoes each awareness update to its sender, so the link never goes quiet for 10 s.
    // The pacer sends the heartbeat only when no other field went out for 4 s.
    pacer.start();
  }

  function stopHeartbeat(): void {
    if (heartbeat) {
      pacer.stop();
      heartbeat = false;
    }
  }

  /** Reads the other pages after any awareness change or heartbeat (ADR-0209). */
  function readAwareness(): void {
    const awareness = provider.awareness;
    if (!awareness || destroyed) return;
    peers = readPeers(awareness, peers, Date.now());
    notifyPeers();
  }

  /** Keeps the refusal on screen and stops reconnecting until the page reloads. */
  function stop(access: CanvasAccess): void {
    stopped = true;
    clearRenewalRetry();
    stopHeartbeat();
    setAccess(access);
    provider.disconnect();
    if (access.state === "denied" && access.reason === "forbidden" && local) {
      forbidden = true;
      localCopy = null;
      void local.clear();
    }
  }

  /**
   * The server holds a restored board, and this page's board is older (ADR-0214). Sending it would
   * bring back what the restore removed, so the page drops its copy and opens the restored board.
   */
  function discardForRestore(): void {
    stopped = true;
    restored = true;
    clearRenewalRetry();
    stopHeartbeat();
    provider.disconnect();
    localCopy = null;
    const reload = options.onRestored ?? (() => window.location.reload());
    void (local ? local.clear() : Promise.resolve()).then(reload);
  }

  /** Writes the local copy once the server first acknowledges a sync. No copy exists before that. */
  async function createLocalCopy(store: LocalStore): Promise<void> {
    creatingCopy = true;
    const copy = await store.create(doc);
    if (forbidden || restored) {
      // A forbidden refusal arrived while the copy opened.
      await store.clear();
      return;
    }
    if (destroyed) {
      await copy?.close();
      return;
    }
    localCopy = copy;
    if (copy && epoch !== null) {
      await copy.setEpoch(epoch);
    }
    if (copy && lastRole) {
      await copy.setRole(lastRole);
    }
  }

  function handleOnline(): void {
    browserOffline = false;
    // The reconnect below tries the renewal now, so a waiting retry has no work left.
    clearRenewalRetry();
    refresh();
    if (!stopped) {
      void provider.connect();
      void provider.authenticate();
    }
  }

  function handleOffline(): void {
    browserOffline = true;
    refresh();
  }

  async function tokenForConnect(): Promise<string> {
    const renew = forceRenewal;
    forceRenewal = false;
    try {
      return await getToken({ forceRenewal: renew });
    } catch (error) {
      tokenError = error;
      throw error;
    }
  }

  function clearRenewalRetry(): void {
    if (renewalRetry !== null) {
      clearTimeout(renewalRetry);
      renewalRetry = null;
    }
  }

  /** While online, tries the renewal again after a wait that doubles up to 30 s (ADR-0073). */
  function scheduleRenewalRetry(): void {
    clearRenewalRetry();
    if (browserOffline || destroyed || stopped) return;
    const wait = renewalWait;
    renewalWait = Math.min(renewalWait * 2, RENEWAL_RETRY_MAX_MS);
    renewalRetry = setTimeout(() => {
      renewalRetry = null;
      if (destroyed || stopped) return;
      void provider.connect();
      void provider.authenticate();
    }, wait);
  }

  function handleRefusal(reason: string): void {
    if (reason === RESTORED_REASON) {
      discardForRestore();
      return;
    }
    const failedToken = tokenError;
    tokenError = null;
    if (failedToken !== null) {
      if (failedToken instanceof RenewalError && !failedToken.ended) {
        // The provider did not refuse, so the sign-in may still live. Keep the canvas and try again.
        renewalPending = true;
        refresh();
        scheduleRenewalRetry();
        return;
      }
      // Renewal itself failed, so only a reload can sign the user in again.
      stop({ state: "denied", reason: "invalid-token" });
      return;
    }
    const access = accessFromFailure(reason);
    if (access.state === "denied" && access.reason === "invalid-token" && tokenRetries < MAX_TOKEN_RETRIES) {
      // The canvas stays mounted and editable while a renewed token goes out.
      tokenRetries += 1;
      forceRenewal = true;
      void provider.authenticate();
      return;
    }
    stop(access);
  }

  const provider = createProvider({
    url: withEpoch(url, presentedEpoch(doc, epoch)),
    name: canvasId,
    document: doc,
    token: tokenForConnect,
    maxDelay: MAX_RECONNECT_DELAY_MS,
    messageReconnectTimeout: DEAD_LINK_TIMEOUT_MS,
    onStatus: ({ status }) => {
      if (status === socket) {
        // A repeated status is no new event.
        return;
      }
      const previous = socket;
      socket = status;
      if (status === WebSocketStatus.Connected) {
        retryFailed = false;
      } else if (status === WebSocketStatus.Disconnected && previous === WebSocketStatus.Connecting) {
        retryFailed = true;
      }
      refresh();
    },
    onAuthenticated: ({ scope }) => {
      tokenRetries = 0;
      renewalPending = false;
      renewalWait = RENEWAL_RETRY_FIRST_MS;
      clearRenewalRetry();
      lastRole = lastRoleFromScope(scope);
      void localCopy?.setRole(lastRole);
      setAccess(accessFromScope(scope));
      refresh();
    },
    onAuthenticationFailed: ({ reason }) => handleRefusal(reason),
    onUnsyncedChanges: ({ number }) => {
      if (number === 0) {
        setUnsynced(0);
      }
    },
    onClose: ({ event }) => {
      if (event.reason === INVALID_UPDATE_REASON && !stopped) {
        // The server refused an update. Another sync would only send it again.
        stop({ state: "denied", reason: "invalid-update" });
      }
    },
    onStateless: ({ payload }) => handleStateless(payload),
    onSynced: ({ state }) => {
      // A board without an epoch push yet still names one on its next connection.
      if (state && epoch === null) provider.setUrl?.(withEpoch(url, presentedEpoch(doc, null)));
      if (state && local && !localCopy && !creatingCopy && !forbidden && !restored && !destroyed) {
        void createLocalCopy(local);
      }
    },
  });

  doc.on("update", (_update: Uint8Array, _origin: unknown, _doc: Y.Doc, transaction: Y.Transaction) => {
    if (transaction.local) {
      setUnsynced(session.unsyncedChanges + 1);
    }
  });
  target?.addEventListener("online", handleOnline);
  target?.addEventListener("offline", handleOffline);
  // A heartbeat changes no field, so only "update" shows that a holder is still there.
  provider.awareness?.on("update", readAwareness);
  session.status = linkStatus();

  return session;
}

/**
 * Loads the local copy into a new document, then opens the canvas (ADR-0017).
 * The provider connects only after the copy has loaded, so its unsynced edits reach the server.
 */
export async function openCanvas(
  canvasId: string,
  url: string,
  getToken: TokenSource,
  store: LocalStore | null,
  options: ConnectOptions = {},
): Promise<CanvasSession> {
  const doc = options.doc ?? new Y.Doc();
  const copy = store ? await store.load(doc) : null;
  return connectCanvas(canvasId, url, getToken, {
    ...options,
    doc,
    local: store ? { store, copy } : undefined,
  });
}
