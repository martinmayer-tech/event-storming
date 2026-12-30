import type { IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";
import { isTransactionOrigin } from "@hocuspocus/server";
import {
  DEFAULT_STICKY_KIND,
  STICKIES_ROOT,
  isStickyKind,
  listStickies,
  type Sticky,
  type StickyPatch,
} from "@event-storming/board-model";
import { WebSocket, WebSocketServer, type RawData } from "ws";
import * as Y from "yjs";
import type { AccessStore, Role } from "./access";
import { bearerToken, type Caller, type CallerResolver } from "./api";
import { InvalidTokenError } from "./auth";
import type { ConnectionContext, ConnectionsClosedListener, Logger } from "./index";
import type { RestActor, RestContext } from "./canvasApi";
import { presenceActorOf, type PresenceRegistry } from "./presence";

/**
 * The JSON event stream WebSocket at `/api/v1/canvases/{canvasId}/events` (REQ-003, ADR-0021).
 * `ws` serves it in `noServer` mode behind the Hocuspocus `onUpgrade` hook. Each stream gets a
 * snapshot, then one message per sticky change with its actor.
 */

/** An inbound stream message holds at most 1 MiB. `ws` closes a larger one with 1009. */
export const MAX_STREAM_MESSAGE_BYTES = 1024 * 1024;
/** The subprotocol that the server picks when a client offers it (ADR-0157). */
const STREAM_PROTOCOL = "event-storming.v1";
/** The subprotocol that carries the token of a client with no `Authorization` header. */
const TOKEN_PROTOCOL_PREFIX = "bearer.";
/** The longest token the stream reads. */
export const MAX_STREAM_TOKEN_LENGTH = 8192;
/** WebSocket close code for a stream whose caller lost access or whose token expired. */
export const STREAM_CLOSE_CODE = 4401;
/** WebSocket close code for a stream that ends with the server. */
const GOING_AWAY = 1001;
/** WebSocket close code for a stream whose canvas could not load. */
const INTERNAL_ERROR = 1011;
/** A ping is a small JSON object. The stream skips parsing any longer message. */
const MAX_PING_BYTES = 256;
/** The server waits this long for a close handshake at stop before it drops the socket. */
const STOP_GRACE_MS = 500;
/** setTimeout holds at most a signed 32-bit delay. */
const MAX_TIMER_MS = 2 ** 31 - 1;

const EVENTS_PATH = /^\/api\/v1\/canvases\/([^/]*)\/events$/;
const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const PATCH_FIELDS = ["text", "kind", "note", "x", "y"] as const;

const STATUS_TEXT: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  500: "Internal Server Error",
};

/** A timer holder for scheduleExpiry. */
export interface ExpiryEntry {
  timer?: NodeJS.Timeout;
}

/**
 * Calls `onExpiry` at `expiresAt`. A wait past the setTimeout limit runs in steps, since an
 * agent token lives for up to 365 days.
 */
export function scheduleExpiry(entry: ExpiryEntry, expiresAt: number, onExpiry: () => void): void {
  const remaining = Math.max(expiresAt - Date.now(), 0);
  if (remaining > MAX_TIMER_MS) {
    entry.timer = setTimeout(() => scheduleExpiry(entry, expiresAt, onExpiry), MAX_TIMER_MS);
    return;
  }
  entry.timer = setTimeout(onExpiry, remaining);
}

/** The writer of a change, as each change message names it. */
export type StreamActor = RestActor;

export type EventMessage =
  | { type: "snapshot"; stickies: Sticky[] }
  | { type: "sticky.added"; stickyId: string; sticky: Sticky; actor: StreamActor }
  | { type: "sticky.updated"; stickyId: string; changes: StickyPatch; actor: StreamActor }
  | { type: "sticky.deleted"; stickyId: string; actor: StreamActor };

/** The context of the direct connection that keeps a streamed canvas loaded. */
export interface StreamFeedContext {
  source: "events";
}

/** The part of a Hocuspocus direct connection that the stream uses. */
export interface FeedConnection {
  document: Y.Doc | null;
  disconnect: (options?: { unloadImmediately?: boolean }) => Promise<void>;
}

export interface EventStreamOptions {
  accessStore: AccessStore;
  resolveCaller: CallerResolver;
  allowedOrigins: readonly string[];
  isAllowedOrigin: (origin: string | undefined, allowed: readonly string[]) => boolean;
  /** The access version of a subject on a canvas. closeConnections bumps it (ADR-0014). */
  accessVersion: (canvasId: string, subject: string) => number;
  /** Subscribes to every closeConnections call. */
  onConnectionsClosed: (listener: ConnectionsClosedListener) => () => void;
  openDirectConnection: (canvasId: string, context: StreamFeedContext) => Promise<FeedConnection>;
  /** Keeps the caller of each open stream present on its canvas (ADR-0023). */
  presence?: Pick<PresenceRegistry, "hold">;
  log: Logger;
}

export interface EventStreams {
  /**
   * Serves an upgrade on the event stream path and returns true. Returns false for any other
   * path, so Hocuspocus takes the upgrade.
   */
  handleUpgrade: (request: IncomingMessage, socket: Duplex, head: Buffer) => Promise<boolean>;
  /** Closes every stream and releases every canvas. */
  stop: () => Promise<void>;
}

/** A refusal that fails the upgrade with a status and a JSON `{ error }` body. */
class UpgradeRefusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

interface Stream {
  canvasId: string;
  subject: string;
  kind: Caller["kind"];
  socket: WebSocket;
  /** False until the snapshot leaves. Changes before it sit in the snapshot already. */
  ready: boolean;
  timer?: NodeJS.Timeout;
  /** Ends the stream's presence hold. */
  release?: () => void;
}

interface Feed {
  canvasId: string;
  streams: Set<Stream>;
  opened: Promise<{ connection: FeedConnection; document: Y.Doc; stop: () => void }>;
}

interface Admission {
  canvasId: string;
  caller: Caller;
  version: number;
}

/**
 * Reads one sticky entry as listStickies does. Returns undefined for a malformed entry.
 * An empty or non-string note counts as none, as the Sticky schema sets (ADR-0102).
 */
function readSticky(entry: unknown): Sticky | undefined {
  if (!(entry instanceof Y.Map)) return undefined;
  const sticky = entry.toJSON() as Sticky;
  if ("note" in sticky && (typeof sticky.note !== "string" || sticky.note === "")) delete sticky.note;
  return isStickyKind(sticky.kind) ? sticky : { ...sticky, kind: DEFAULT_STICKY_KIND };
}

/** The fields a patch may name, read from the live sticky. */
function readChanges(entry: Y.Map<unknown>, fields: Iterable<string>): StickyPatch {
  const changes: Record<string, unknown> = {};
  const changed = new Set(fields);
  for (const field of PATCH_FIELDS) {
    if (!changed.has(field)) continue;
    const value = entry.get(field);
    if (field === "note" && value === undefined) {
      // A cleared note removes the key, so the event names it as "" (S-002).
      changes.note = "";
      continue;
    }
    changes[field] = field === "kind" && !isStickyKind(value) ? DEFAULT_STICKY_KIND : value;
  }
  return changes as StickyPatch;
}

function isActor(value: unknown): value is StreamActor {
  const actor = value as { kind?: unknown; id?: unknown } | null | undefined;
  return (
    (actor?.kind === "human" || actor?.kind === "agent") &&
    typeof actor.id === "string" &&
    actor.id.length > 0
  );
}

/**
 * Names the writer of a transaction. A Yjs client update carries its Hocuspocus connection,
 * whose context `onAuthenticate` set. A REST write carries its RestContext as a local origin.
 * Returns null when the origin names no writer.
 */
export function actorOf(origin: unknown): StreamActor | null {
  if (!isTransactionOrigin(origin)) return null;
  if (origin.source === "connection") {
    const context = origin.connection.context as Partial<ConnectionContext> | undefined;
    if (context?.kind === "agent" && context.tokenId) return { kind: "agent", id: context.tokenId };
    if (context?.kind === "human" && context.subject) return { kind: "human", id: context.subject };
    return null;
  }
  if (origin.source === "local") {
    const actor = (origin.context as Partial<RestContext> | undefined)?.actor;
    return isActor(actor) ? { kind: actor.kind, id: actor.id } : null;
  }
  return null;
}

/**
 * Turns the deep events of one transaction on the sticky map into one message per sticky, in
 * the order the transaction first touched each sticky.
 */
export function changeMessages(
  stickies: Y.Map<unknown>,
  events: Y.YEvent<Y.AbstractType<unknown>>[],
  actor: StreamActor,
): EventMessage[] {
  const order: string[] = [];
  const whole = new Map<string, "added" | "replaced" | "deleted">();
  const fields = new Map<string, Set<string>>();
  const touch = (id: string) => {
    if (!whole.has(id) && !fields.has(id)) order.push(id);
  };

  for (const event of events) {
    if (event.target === stickies) {
      for (const [id, change] of event.changes.keys) {
        touch(id);
        whole.set(id, change.action === "add" ? "added" : change.action === "update" ? "replaced" : "deleted");
      }
      continue;
    }
    const id = event.path[0];
    if (typeof id !== "string") continue;
    const keys = [...event.changes.keys.keys()].filter((key) =>
      (PATCH_FIELDS as readonly string[]).includes(key),
    );
    if (keys.length === 0) continue;
    touch(id);
    const known = fields.get(id) ?? new Set<string>();
    for (const key of keys) known.add(key);
    fields.set(id, known);
  }

  const messages: EventMessage[] = [];
  for (const stickyId of order) {
    const action = whole.get(stickyId);
    if (action === "deleted") {
      messages.push({ type: "sticky.deleted", stickyId, actor });
      continue;
    }
    const entry = stickies.get(stickyId);
    if (!(entry instanceof Y.Map)) continue;
    if (action === "added") {
      const sticky = readSticky(entry);
      if (sticky) messages.push({ type: "sticky.added", stickyId, sticky, actor });
      continue;
    }
    // A replaced sticky map changes every field at once.
    const changes = readChanges(entry, action === "replaced" ? PATCH_FIELDS : (fields.get(stickyId) ?? []));
    if (Object.keys(changes).length > 0) messages.push({ type: "sticky.updated", stickyId, changes, actor });
  }
  return messages;
}

/** Fails an upgrade with a plain HTTP response on the raw socket, then drops the socket. */
function refuseUpgrade(socket: Duplex, status: number, code: string): void {
  if (!socket.writable) {
    socket.destroy();
    return;
  }
  const body = JSON.stringify({ error: code });
  socket.once("finish", () => socket.destroy());
  socket.end(
    `HTTP/1.1 ${status} ${STATUS_TEXT[status] ?? "Error"}\r\n` +
      "Connection: close\r\n" +
      "Content-Type: application/json\r\n" +
      `Content-Length: ${Buffer.byteLength(body)}\r\n` +
      "\r\n" +
      body,
  );
}

/**
 * Takes the token from the `Authorization: Bearer` header, or else from the subprotocol `bearer.{token}`.
 * A browser can set only the second. The URL never carries a token, because proxies log URLs (ADR-0157).
 */
function streamToken(request: IncomingMessage): string {
  const header = bearerToken(request);
  if (header) return header;
  const offered = (request.headers["sec-websocket-protocol"] ?? "").split(",").map((name) => name.trim());
  return offered.find((name) => name.startsWith(TOKEN_PROTOCOL_PREFIX))?.slice(TOKEN_PROTOCOL_PREFIX.length) ?? "";
}

export function createEventStreams(options: EventStreamOptions): EventStreams {
  const { accessStore, resolveCaller, allowedOrigins, accessVersion, openDirectConnection, log } = options;
  const server = new WebSocketServer({
    noServer: true,
    maxPayload: MAX_STREAM_MESSAGE_BYTES,
    // By default `ws` answers with the first name, which could echo the token.
    handleProtocols: (offered) => (offered.has(STREAM_PROTOCOL) ? STREAM_PROTOCOL : false),
  });
  const streams = new Set<Stream>();
  const feeds = new Map<string, Feed>();
  /** Canvas releases in flight. stop waits for them before the server unloads documents. */
  const leaving = new Set<Promise<void>>();
  let stopped = false;

  function closeStream(stream: Stream, code: number, reason: string): void {
    clearTimeout(stream.timer);
    if (stream.socket.readyState === WebSocket.OPEN || stream.socket.readyState === WebSocket.CONNECTING) {
      stream.socket.close(code, reason);
    }
  }

  const removeCloseListener = options.onConnectionsClosed((canvasId, subject, cause) => {
    // Both member roles read the stream the same way, so a role change keeps it open (ADR-0084).
    // A rename changes no access either, and presence takes the new name (ADR-0215).
    if (cause === "role-changed" || cause === "renamed") return;
    for (const stream of streams) {
      if (stream.canvasId === canvasId && stream.subject === subject) {
        closeStream(stream, STREAM_CLOSE_CODE, "access-changed");
      }
    }
  });

  function broadcast(feed: Feed, messages: EventMessage[]): void {
    for (const message of messages) {
      const text = JSON.stringify(message);
      for (const stream of feed.streams) {
        if (stream.ready && stream.socket.readyState === WebSocket.OPEN) stream.socket.send(text);
      }
    }
  }

  /** Opens the canvas once for all its streams and observes its sticky map. */
  function openFeed(canvasId: string): Feed {
    const feed: Feed = { canvasId, streams: new Set(), opened: undefined as never };
    feed.opened = openDirectConnection(canvasId, { source: "events" }).then((connection) => {
      const document = connection.document;
      if (!document) throw new Error("direct connection closed");
      const stickies = document.getMap<unknown>(STICKIES_ROOT);
      const observer = (events: Y.YEvent<Y.AbstractType<unknown>>[], transaction: Y.Transaction) => {
        let actor = actorOf(transaction.origin);
        if (!actor) {
          // No writer reached this transaction. Name it unknown rather than drop the change.
          log({ event: "events-actor-unknown", canvasId });
          actor = { kind: "human", id: "unknown" };
        }
        broadcast(feed, changeMessages(stickies, events, actor));
      };
      stickies.observeDeep(observer);
      return { connection, document, stop: () => stickies.unobserveDeep(observer) };
    });
    // A failed load closes the streams. The handler below keeps the rejection handled.
    feed.opened.catch(() => {
      log({ event: "events-error", canvasId });
      for (const stream of feed.streams) closeStream(stream, INTERNAL_ERROR, "canvas-unavailable");
    });
    return feed;
  }

  async function join(stream: Stream): Promise<void> {
    let feed = feeds.get(stream.canvasId);
    if (!feed) {
      feed = openFeed(stream.canvasId);
      feeds.set(stream.canvasId, feed);
    }
    feed.streams.add(stream);
    const { document } = await feed.opened;
    if (stream.socket.readyState !== WebSocket.OPEN || !feed.streams.has(stream)) return;
    // No await sits between the snapshot and ready, so the observer sends every later change.
    stream.socket.send(JSON.stringify({ type: "snapshot", stickies: listStickies(document) } satisfies EventMessage));
    stream.ready = true;
  }

  async function leave(stream: Stream): Promise<void> {
    const feed = feeds.get(stream.canvasId);
    if (!feed || !feed.streams.delete(stream) || feed.streams.size > 0) return;
    feeds.delete(stream.canvasId);
    let opened;
    try {
      opened = await feed.opened;
    } catch {
      return;
    }
    opened.stop();
    // Keep the storage debounce, as the REST routes do.
    await opened.connection.disconnect({ unloadImmediately: false });
  }

  /** Checks the origin, the token, and the role. Throws an UpgradeRefusal for a refusal. */
  async function admit(request: IncomingMessage, rawCanvasId: string): Promise<Admission> {
    if (!options.isAllowedOrigin(request.headers.origin, allowedOrigins)) {
      throw new UpgradeRefusal(403, "origin");
    }
    let canvasId: string;
    try {
      canvasId = decodeURIComponent(rawCanvasId);
    } catch {
      throw new UpgradeRefusal(400, "invalid-body");
    }
    if (!CANVAS_ID_PATTERN.test(canvasId)) throw new UpgradeRefusal(400, "invalid-body");

    const token = streamToken(request);
    if (token.length === 0 || token.length > MAX_STREAM_TOKEN_LENGTH) {
      throw new UpgradeRefusal(401, "invalid-token");
    }
    const authenticate = async (): Promise<Caller> => {
      try {
        return await resolveCaller(token, canvasId);
      } catch (error) {
        if (error instanceof InvalidTokenError) throw new UpgradeRefusal(401, "invalid-token");
        throw error;
      }
    };
    const caller = await authenticate();
    const version = accessVersion(canvasId, caller.subject);
    if (caller.kind === "agent") {
      // A revocation between the first check and the version read bumped the version already.
      // Check the token once more, so that case refuses here.
      await authenticate();
    }

    if (!(await accessStore.canvasExists(canvasId))) throw new UpgradeRefusal(404, "canvas-not-found");
    if (caller.kind === "human") {
      // listAccess reads only: a stream never claims a canvas or accepts an invite.
      const access = await accessStore.listAccess(canvasId);
      const role: Role | undefined = access.members.find((member) => member.subject === caller.subject)?.role;
      if (!role) throw new UpgradeRefusal(403, "forbidden");
    }
    return { canvasId, caller, version };
  }

  function open(socket: WebSocket, admission: Admission): void {
    const { canvasId, caller, version } = admission;
    const stream: Stream = { canvasId, subject: caller.subject, kind: caller.kind, socket, ready: false };
    streams.add(stream);
    log({ event: "events-opened", canvasId, actorKind: caller.kind });

    socket.on("message", (data: RawData, isBinary: boolean) => {
      if (isBinary) return;
      const size = Array.isArray(data) ? data.reduce((sum, part) => sum + part.length, 0) : data.byteLength;
      if (size > MAX_PING_BYTES) return;
      let message: unknown;
      try {
        message = JSON.parse(String(data));
      } catch {
        return;
      }
      if ((message as { type?: unknown } | null)?.type === "ping" && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "pong" }));
      }
    });
    // ws closes the socket on a protocol error, such as a message over maxPayload.
    socket.on("error", () => undefined);
    socket.on("close", (code: number) => {
      clearTimeout(stream.timer);
      stream.release?.();
      streams.delete(stream);
      log({ event: "events-closed", canvasId, actorKind: caller.kind, code });
      const release = leave(stream)
        .catch(() => log({ event: "events-error", canvasId }))
        .finally(() => leaving.delete(release));
      leaving.add(release);
    });

    scheduleExpiry(stream, caller.expiresAt, () => closeStream(stream, STREAM_CLOSE_CODE, "token-expired"));
    if (accessVersion(canvasId, caller.subject) !== version) {
      // Access changed while the role lookup ran: the role may be stale.
      closeStream(stream, STREAM_CLOSE_CODE, "access-changed");
      return;
    }
    stream.release = options.presence?.hold(canvasId, presenceActorOf(caller));
    void join(stream).catch(() => closeStream(stream, INTERNAL_ERROR, "canvas-unavailable"));
  }

  async function handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer): Promise<boolean> {
    const path = (request.url ?? "").split("?")[0] ?? "";
    const match = EVENTS_PATH.exec(path);
    if (!match) return false;

    // A client that leaves during the checks must not raise an unhandled socket error.
    const ignore = () => undefined;
    socket.on("error", ignore);
    if (stopped) {
      socket.destroy();
      return true;
    }
    let admission: Admission;
    try {
      admission = await admit(request, match[1] ?? "");
    } catch (error) {
      socket.off("error", ignore);
      if (error instanceof UpgradeRefusal) {
        // The route and the code only. Never the token or the query string.
        log({ event: "rejected", route: "openEventStream", reason: error.code });
        refuseUpgrade(socket, error.status, error.code);
      } else {
        // A store has logged its own storage-error code.
        log({ event: "events-error" });
        refuseUpgrade(socket, 500, "server-error");
      }
      return true;
    }
    socket.off("error", ignore);
    if (socket.destroyed) return true;
    // An admission that resolves after stop() starts would open a stream stop() never closes (ADR-0145).
    if (stopped) {
      socket.destroy();
      return true;
    }
    server.handleUpgrade(request, socket, head, (webSocket) => open(webSocket, admission));
    return true;
  }

  async function stop(): Promise<void> {
    stopped = true;
    removeCloseListener();
    const closing = [...streams].map(
      (stream) =>
        new Promise<void>((resolve) => {
          if (stream.socket.readyState === WebSocket.CLOSED) {
            resolve();
            return;
          }
          const timer = setTimeout(() => {
            stream.socket.terminate();
            resolve();
          }, STOP_GRACE_MS);
          stream.socket.once("close", () => {
            clearTimeout(timer);
            resolve();
          });
          closeStream(stream, GOING_AWAY, "server-stop");
        }),
    );
    await Promise.all(closing);
    await Promise.all([...leaving]);
    await Promise.allSettled([...feeds.values()].map(async (feed) => {
      feeds.delete(feed.canvasId);
      const opened = await feed.opened;
      opened.stop();
      await opened.connection.disconnect({ unloadImmediately: false });
    }));
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  return { handleUpgrade, stop };
}
