/**
 * The proximity chat store (0000024 REQ-001, ADR-0035). It keeps one list per canvas in memory.
 * Nothing stores it, so it resets when the server restarts.
 */

import { isChatPoint, isNearChat, normaliseChatText, type ChatPoint } from "@event-storming/board-model";
import { createRateLimiter } from "./rateLimit";

/** A canvas keeps at most this many messages. */
export const MAX_CHAT_MESSAGES = 200;
/** A message drops this long after it was sent. */
export const CHAT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** An actor may send this many messages on one canvas per window. */
export const CHAT_RATE_LIMIT = 10;
/** The sliding window of the send limit. */
export const CHAT_RATE_WINDOW_MS = 10_000;
/** The store sweeps every canvas at most this often (ADR-0054). */
export const CHAT_SWEEP_MS = 60_000;

/** The sender of a message, named from verified data only (ADR-0023). */
export interface ChatActor {
  kind: "human" | "agent";
  id: string;
  name: string;
}

/** One chat message, as the routes and the push send it. */
export interface ChatMessage {
  seq: number;
  at: string;
  actor: ChatActor;
  text: string;
  x: number;
  y: number;
}

/** The body of a send, before the checks. */
export interface ChatInput {
  text: unknown;
  x: unknown;
  y: unknown;
}

export type ChatAddResult =
  | { ok: true; message: ChatMessage }
  | { ok: false; error: "invalid-body" | "rate-limited" };

export interface ChatPage {
  messages: ChatMessage[];
  cursor: number;
}

export interface ChatStore {
  /** Checks and stores a message. A refused send stores nothing. */
  add: (canvasId: string, actor: ChatActor, input: ChatInput) => ChatAddResult;
  /**
   * The messages above `after`, oldest first, near `near` when given. An `after` above the
   * latest sequence number counts as 0, so a reader that outlived a restart reads again.
   */
  list: (canvasId: string, after: number, near?: ChatPoint) => ChatPage;
  /** The canvases and the senders the store holds, for tests. */
  size: () => { canvases: number; senders: number };
}

interface CanvasChat {
  messages: ChatMessage[];
  lastSeq: number;
}

export function createChatStore(options: { now?: () => number } = {}): ChatStore {
  const now = options.now ?? Date.now;
  const canvases = new Map<string, CanvasChat>();
  // One key per canvas and actor. The limiter drops idle keys itself (ADR-0049).
  const sends = createRateLimiter({ limit: CHAT_RATE_LIMIT, windowMs: CHAT_RATE_WINDOW_MS, now });
  /** The highest `lastSeq` of a dropped canvas. A new entry starts here, above any reader cursor. */
  let seqFloor = 0;
  let lastSweep = Number.NEGATIVE_INFINITY;

  function canvas(canvasId: string): CanvasChat {
    let entry = canvases.get(canvasId);
    if (!entry) {
      entry = { messages: [], lastSeq: seqFloor };
      canvases.set(canvasId, entry);
    }
    return entry;
  }

  /** Drops messages past the age cap. Messages arrive in time order, so the old ones lead. */
  function prune(entry: CanvasChat, at: number): void {
    const oldest = at - CHAT_MAX_AGE_MS;
    const keepFrom = entry.messages.findIndex((message) => Date.parse(message.at) >= oldest);
    if (keepFrom === -1) entry.messages.length = 0;
    else if (keepFrom > 0) entry.messages.splice(0, keepFrom);
  }

  /** Prunes every canvas and drops the empty ones, at most once per `CHAT_SWEEP_MS` (ADR-0054). */
  function sweep(at: number): void {
    if (at - lastSweep < CHAT_SWEEP_MS) return;
    lastSweep = at;
    for (const [canvasId, entry] of canvases) {
      prune(entry, at);
      if (entry.messages.length === 0) {
        seqFloor = Math.max(seqFloor, entry.lastSeq);
        canvases.delete(canvasId);
      }
    }
  }

  return {
    add(canvasId, actor, input) {
      const text = normaliseChatText(input.text);
      if (text === null || !isChatPoint(input.x, input.y)) return { ok: false, error: "invalid-body" };
      const at = now();
      sweep(at);
      // A JSON key keeps a canvas id and an actor id apart whatever characters they hold.
      if (!sends.take(JSON.stringify([canvasId, actor.kind, actor.id]))) return { ok: false, error: "rate-limited" };
      const entry = canvas(canvasId);

      entry.lastSeq += 1;
      const message: ChatMessage = {
        seq: entry.lastSeq,
        at: new Date(at).toISOString(),
        actor: { kind: actor.kind, id: actor.id, name: actor.name },
        text,
        x: input.x as number,
        y: input.y as number,
      };
      entry.messages.push(message);
      prune(entry, at);
      if (entry.messages.length > MAX_CHAT_MESSAGES) entry.messages.splice(0, entry.messages.length - MAX_CHAT_MESSAGES);
      return { ok: true, message };
    },

    list(canvasId, after, near) {
      const at = now();
      sweep(at);
      const entry = canvases.get(canvasId);
      // A dropped canvas keeps its cursor: no reader ever sees a number go back (ADR-0054).
      if (!entry) return { messages: [], cursor: seqFloor };
      prune(entry, at);
      const from = after > entry.lastSeq ? 0 : after;
      const messages = entry.messages.filter(
        (message) => message.seq > from && (near === undefined || isNearChat(message, near)),
      );
      return { messages, cursor: entry.lastSeq };
    },

    size: () => ({ canvases: canvases.size, senders: sends.size() }),
  };
}
