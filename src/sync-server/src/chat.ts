/**
 * The proximity chat store (0000024 REQ-001, ADR-0035). It keeps one list per canvas in memory.
 * Nothing stores it, so it resets when the server restarts.
 */

import { isChatPoint, isNearChat, normaliseChatText, type ChatPoint } from "@event-storming/board-model";

/** A canvas keeps at most this many messages. */
export const MAX_CHAT_MESSAGES = 200;
/** A message drops this long after it was sent. */
export const CHAT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
/** An actor may send this many messages on one canvas per window. */
export const CHAT_RATE_LIMIT = 10;
/** The sliding window of the send limit. */
export const CHAT_RATE_WINDOW_MS = 10_000;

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
}

interface CanvasChat {
  messages: ChatMessage[];
  lastSeq: number;
  /** Send times per actor, newest last, within the rate window. */
  sends: Map<string, number[]>;
}

export function createChatStore(options: { now?: () => number } = {}): ChatStore {
  const now = options.now ?? Date.now;
  const canvases = new Map<string, CanvasChat>();

  function canvas(canvasId: string): CanvasChat {
    let entry = canvases.get(canvasId);
    if (!entry) {
      entry = { messages: [], lastSeq: 0, sends: new Map() };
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

  return {
    add(canvasId, actor, input) {
      const text = normaliseChatText(input.text);
      if (text === null || !isChatPoint(input.x, input.y)) return { ok: false, error: "invalid-body" };
      const at = now();
      const entry = canvas(canvasId);
      const key = `${actor.kind}:${actor.id}`;
      const recent = (entry.sends.get(key) ?? []).filter((time) => time > at - CHAT_RATE_WINDOW_MS);
      if (recent.length >= CHAT_RATE_LIMIT) {
        entry.sends.set(key, recent);
        return { ok: false, error: "rate-limited" };
      }
      recent.push(at);
      entry.sends.set(key, recent);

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
      const entry = canvases.get(canvasId);
      if (!entry) return { messages: [], cursor: 0 };
      prune(entry, now());
      const from = after > entry.lastSeq ? 0 : after;
      const messages = entry.messages.filter(
        (message) => message.seq > from && (near === undefined || isNearChat(message, near)),
      );
      return { messages, cursor: entry.lastSeq };
    },
  };
}
