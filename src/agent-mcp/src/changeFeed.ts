import type { Sticky, StickyPatch } from "@event-storming/board-model";
import WebSocket from "ws";
import { ApiError, errorCode } from "./apiClient";
import type { Logger } from "./log";
import { staticTokenSource, type TokenSource } from "./tokenSource";

/**
 * The change feed (REQ-003, ADR-0022). It reads the canvas event stream, numbers each sticky
 * change from 1, and keeps the newest changes in a bounded buffer for `get_changes`.
 */

/** The buffer holds at most this many events. A newer event drops the oldest. */
export const MAX_BUFFERED_EVENTS = 1000;
/** The longest wait one `get_changes` call may ask for. */
export const MAX_WAIT_MS = 30_000;
/** The first reconnect wait after a lost stream. */
export const INITIAL_BACKOFF_MS = 1000;
/** Each reconnect wait doubles up to this cap. */
export const MAX_BACKOFF_MS = 30_000;
/** The sync server closes a stream with this code when the token lost access or expired. */
export const ACCESS_CLOSE_CODE = 4401;

const CHANGE_TYPES = ["sticky.added", "sticky.updated", "sticky.deleted"] as const;
export type ChangeType = (typeof CHANGE_TYPES)[number];

/** The writer of a change, as the event stream names it. */
export interface ChangeActor {
  kind: string;
  id: string;
}

/** One buffered sticky change with its sequence number. */
export interface ChangeEvent {
  seq: number;
  type: ChangeType;
  stickyId: string;
  actor: ChangeActor;
  sticky?: Sticky;
  changes?: StickyPatch;
}

/** The answer of one `get_changes` call. */
export interface ChangePage {
  events: ChangeEvent[];
  cursor: number;
  gap: boolean;
}

/** What a stream connection reports. Each connection reports `closed` or `refused` once. */
export interface StreamHandlers {
  open: () => void;
  message: (text: string) => void;
  /** The socket closed with this code. A failed connect reads 1006. */
  closed: (code: number) => void;
  /** The server refused the upgrade with an HTTP status and its JSON error code. */
  refused: (status: number, code: string) => void;
}

export interface StreamConnection {
  close: () => void;
}

/** Opens one event stream connection. Tests swap it for a fake. */
export type OpenStream = (url: string, token: string, handlers: StreamHandlers) => StreamConnection;

export interface ChangeFeedOptions {
  /** Hands out the stream token. Defaults to the static `token` (ADR-0034). */
  tokens?: TokenSource;
  /** The sync server base URL over HTTP or HTTPS. */
  url: string;
  canvas: string;
  /** Sent in the Authorization header only. Never logged. */
  token: string;
  log: Logger;
  maxEvents?: number;
  initialBackoffMs?: number;
  maxBackoffMs?: number;
  openStream?: OpenStream;
}

export interface ChangeFeed {
  /** Opens the event stream. */
  start: () => void;
  /**
   * Returns the buffered events above `after`. With none and a `waitMs` above 0, it waits for
   * the next event or the end of `waitMs`. Rejects with `401 access-lost` once access ends.
   */
  read: (after?: number, waitMs?: number) => Promise<ChangePage>;
  /** Closes the socket, stops the timers, and ends every wait. */
  close: () => void;
}

/** Turns the sync server base URL into the event stream URL of one canvas. */
export function eventStreamUrl(url: string, canvas: string): string {
  return `${url.replace(/^http/, "ws")}/api/v1/canvases/${encodeURIComponent(canvas)}/events`;
}

/** Opens the stream through `ws` with the token in the Authorization header, never in the URL. */
export const openWsStream: OpenStream = (url, token, handlers) => {
  const socket = new WebSocket(url, { headers: { Authorization: `Bearer ${token}` } });
  let refused = false;
  socket.on("open", () => handlers.open());
  socket.on("message", (data) => handlers.message(String(data)));
  socket.on("unexpected-response", (request, response) => {
    refused = true;
    const status = response.statusCode ?? 0;
    let body = "";
    response.setEncoding("utf8");
    response.on("data", (chunk: string) => {
      body += chunk;
    });
    response.on("end", () => {
      handlers.refused(status, errorCode(body));
      socket.terminate();
    });
    response.on("error", () => request.destroy());
  });
  // The close event follows every error. Its code tells the feed what happened.
  socket.on("error", () => {});
  socket.on("close", (code) => {
    if (!refused) handlers.closed(code);
  });
  return { close: () => socket.terminate() };
};

/** Builds a change feed for one canvas. Call `start` to open the stream. */
export function createChangeFeed(options: ChangeFeedOptions): ChangeFeed {
  const { canvas, token, log } = options;
  const maxEvents = options.maxEvents ?? MAX_BUFFERED_EVENTS;
  const initialBackoff = options.initialBackoffMs ?? INITIAL_BACKOFF_MS;
  const maxBackoff = options.maxBackoffMs ?? MAX_BACKOFF_MS;
  const openStream = options.openStream ?? openWsStream;
  const tokens = options.tokens ?? staticTokenSource(token);
  const url = eventStreamUrl(options.url, canvas);

  const buffer: ChangeEvent[] = [];
  /** The highest sequence number given out so far. */
  let lastSeq = 0;
  /** The highest sequence the buffer has dropped. */
  let droppedThrough = 0;
  /** The highest sequence at the latest reconnect, or -1 before any reconnect. */
  let reconnectSeq = -1;
  let opened = false;
  let accessLost = false;
  let stopped = false;
  let backoff = initialBackoff;
  let attempts = 0;
  let connection: StreamConnection | undefined;
  let retryTimer: NodeJS.Timeout | undefined;
  /** True once a renewal ran since the last good open, so a second refusal ends access. */
  let renewedSinceOpen = false;
  const waiters = new Set<() => void>();

  function wake(): void {
    for (const resolve of [...waiters]) resolve();
  }

  function loseAccess(code: number): void {
    accessLost = true;
    log({ event: "access-lost", canvas, code });
    wake();
  }

  /**
   * A refused or expired token renews once, then reconnects (ADR-0034).
   * A provider that did not answer the grant leaves the refresh token untested, so the feed waits and tries again (ADR-0074).
   * Only a refused grant ends access.
   */
  function renewOrLose(code: number): void {
    if (!tokens.renewable || renewedSinceOpen) {
      loseAccess(code);
      return;
    }
    renewedSinceOpen = true;
    void tokens.renewResult().then((result) => {
      if (stopped) return;
      if (result === "renewed") {
        connect();
      } else if (result === "unreachable") {
        // The next refusal renews again, since no renewal has passed.
        renewedSinceOpen = false;
        retry();
      } else {
        loseAccess(code);
      }
    });
  }

  function retry(): void {
    const delayMs = backoff;
    backoff = Math.min(backoff * 2, maxBackoff);
    log({ event: "stream-retry", canvas, delayMs });
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      connect();
    }, delayMs);
  }

  function accept(text: string): void {
    let message: unknown;
    try {
      message = JSON.parse(text);
    } catch {
      // The log names the canvas only. The message may hold sticky text.
      log({ event: "bad-message", canvas });
      return;
    }
    if (typeof message !== "object" || message === null) return;
    const { type, stickyId, actor, sticky, changes } = message as Record<string, unknown>;
    if (!CHANGE_TYPES.includes(type as ChangeType)) return;
    if (typeof stickyId !== "string" || typeof actor !== "object" || actor === null) return;

    lastSeq += 1;
    const event: ChangeEvent = { seq: lastSeq, type: type as ChangeType, stickyId, actor: actor as ChangeActor };
    if (sticky !== undefined) event.sticky = sticky as Sticky;
    if (changes !== undefined) event.changes = changes as StickyPatch;
    buffer.push(event);
    if (buffer.length > maxEvents) droppedThrough = buffer.shift()?.seq ?? droppedThrough;
    wake();
  }

  function connect(): void {
    if (stopped || accessLost) return;
    // A static token opens at once. A renewable one may renew first.
    if (!tokens.renewable) {
      openWith(token);
      return;
    }
    void tokens.current().then((current) => {
      if (!stopped && !accessLost) openWith(current);
    });
  }

  function openWith(streamToken: string): void {
    attempts += 1;
    log({ event: "stream-connect", canvas, attempt: attempts });
    let done = false;
    const finish = (): boolean => {
      if (done || stopped) return false;
      done = true;
      connection = undefined;
      return true;
    };
    connection = openStream(url, streamToken, {
      open: () => {
        // Changes between the lost stream and this open never reached the buffer.
        if (opened) reconnectSeq = lastSeq;
        opened = true;
        renewedSinceOpen = false;
        backoff = initialBackoff;
        log({ event: "stream-open", canvas });
      },
      message: (text) => {
        if (!done && !stopped) accept(text);
      },
      closed: (code) => {
        if (!finish()) return;
        if (code === ACCESS_CLOSE_CODE) {
          renewOrLose(code);
          return;
        }
        log({ event: "stream-closed", canvas, code });
        retry();
      },
      refused: (status, code) => {
        if (!finish()) return;
        log({ event: "stream-refused", canvas, status, code });
        if (status === 401 && code === "invalid-token") {
          renewOrLose(status);
          return;
        }
        // The caller holds no role on the canvas. A renewed token keeps the subject, so it cannot help (ADR-0133).
        if (status === 403 && code === "forbidden") {
          loseAccess(status);
          return;
        }
        retry();
      },
    });
  }

  function page(after: number): ChangePage {
    const events = buffer.filter((event) => event.seq > after);
    const cursor = events.at(-1)?.seq ?? lastSeq;
    const gap = droppedThrough > after || reconnectSeq >= after || after > lastSeq;
    return { events, cursor, gap };
  }

  /** Ends at the next wake or once `performance.now()` reaches the deadline. A timer that fires early arms again. */
  function wait(waitMs: number): Promise<void> {
    return new Promise((resolve) => {
      const deadline = performance.now() + waitMs;
      const done = () => {
        clearTimeout(timer);
        waiters.delete(done);
        resolve();
      };
      const fire = () => {
        const left = deadline - performance.now();
        if (left > 0) {
          timer = setTimeout(fire, Math.ceil(left));
          return;
        }
        done();
      };
      let timer = setTimeout(fire, waitMs);
      waiters.add(done);
    });
  }

  return {
    start: connect,
    async read(after = 0, waitMs = 0) {
      if (accessLost) throw new ApiError(401, "access-lost");
      if (waitMs > 0 && !stopped && !buffer.some((event) => event.seq > after)) {
        await wait(Math.min(waitMs, MAX_WAIT_MS));
        if (accessLost) throw new ApiError(401, "access-lost");
      }
      return page(after);
    },
    close() {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = undefined;
      connection?.close();
      connection = undefined;
      wake();
    },
  };
}
