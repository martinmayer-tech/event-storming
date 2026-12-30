/**
 * The agent chat routes, passed to the proximity service (ADR-0213). The service keeps the messages
 * and gives each one an id. Agents read with a number, so this module numbers the ids in memory.
 * Then the agent API of ADR-0035 stays as it was.
 */

import { isChatPoint, isNearChat, normaliseChatText, type ChatPoint } from "@event-storming/board-model";
import { ProximityFault, spaceOf, type ProximityClient } from "./proximity";

/** The service keeps at most this many messages in a space, and lists at most this many at once. */
export const MAX_CHAT_MESSAGES = 200;
/**
 * The send limit of the service for each sender, across every canvas. These are the defaults of the
 * pinned service, and `deploy/proximity/apps.json` keeps them. The service enforces them, not this module.
 */
export const CHAT_RATE_LIMIT = 10;
export const CHAT_RATE_WINDOW_MS = 10_000;
/** The service takes coordinates up to a billion. The agent API allows more, so the server clamps them. */
export const SERVICE_POINT_LIMIT = 1e9;
/** A canvas that nobody read or wrote for this long loses its numbers. The service drops its messages by then. */
export const CHAT_NUMBERS_TTL_MS = 24 * 60 * 60 * 1000;
/** A canvas keeps at most this many numbers, so posts without reads can't grow it. */
const MAX_NUMBERS = 2 * MAX_CHAT_MESSAGES;

/** The sender of a message, named from verified data only (ADR-0023). */
export interface ChatActor {
  kind: "human" | "agent";
  id: string;
  name: string;
}

/** One chat message, as the routes send it. */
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

export interface ChatPage {
  messages: ChatMessage[];
  cursor: number;
}

/** Why a chat call failed. */
export class ChatFault extends Error {
  readonly code: "invalid-body" | "rate-limited" | "proximity-unavailable";
  constructor(code: ChatFault["code"]) {
    super(code);
    this.code = code;
  }
}

export interface ProximityChat {
  /** Checks a message and posts it as an agent. Throws a `ChatFault`. */
  send(canvasId: string, actor: ChatActor, input: ChatInput): Promise<ChatMessage>;
  /**
   * The messages above `after`, oldest first, near `near` when given. An `after` above the latest
   * number counts as 0, so a reader that outlived a restart reads again. Throws a `ChatFault`.
   */
  list(canvasId: string, after: number, near?: ChatPoint): Promise<ChatPage>;
  /** The canvases that hold numbers, for tests. */
  size(): number;
}

/** A message as the service sends it. */
interface ServiceMessage {
  id: string;
  at: string;
  from: { kind: "person" | "agent"; id: string; name: string };
  text: string;
  position: ChatPoint;
}

interface CanvasNumbers {
  seqs: Map<string, number>;
  touchedAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isServiceMessage(value: unknown): value is ServiceMessage {
  if (!isRecord(value) || !isRecord(value.from) || !isRecord(value.position)) return false;
  const { id, at, from, text, position } = value;
  return (
    typeof id === "string" &&
    id !== "" &&
    typeof at === "string" &&
    !Number.isNaN(Date.parse(at)) &&
    (from.kind === "person" || from.kind === "agent") &&
    typeof from.id === "string" &&
    from.id !== "" &&
    typeof from.name === "string" &&
    typeof text === "string" &&
    isChatPoint(position.x, position.y)
  );
}

function clamp(value: number): number {
  return Math.max(-SERVICE_POINT_LIMIT, Math.min(SERVICE_POINT_LIMIT, value));
}

/** Drops the body of an answer that nobody reads, so its connection can serve the next call. */
async function discard(response: Response): Promise<void> {
  await response.body?.cancel();
}

/** Turns a refusal of the service into a fault. Anything but a refused text or a limit means the service is down. */
async function faultOf(response: Response): Promise<ChatFault> {
  await discard(response);
  if (response.status === 429) return new ChatFault("rate-limited");
  if (response.status === 400) return new ChatFault("invalid-body");
  return new ChatFault("proximity-unavailable");
}

export function createProximityChat(options: {
  client: Pick<ProximityClient, "call">;
  log?: (event: Record<string, unknown>) => void;
  now?: () => number;
}): ProximityChat {
  const { client, log = () => {}, now = Date.now } = options;
  /** In order of the last touch, so the stale canvases lead. */
  const canvases = new Map<string, CanvasNumbers>();
  /** One counter for every canvas, so a number never goes back on any of them. */
  let last = 0;

  /** The numbers of a canvas. It moves to the end, and the canvases untouched for a day go. */
  function numbers(canvasId: string): CanvasNumbers {
    const at = now();
    const entry = canvases.get(canvasId) ?? { seqs: new Map<string, number>(), touchedAt: at };
    canvases.delete(canvasId);
    entry.touchedAt = at;
    canvases.set(canvasId, entry);
    for (const [id, stale] of canvases) {
      if (at - stale.touchedAt < CHAT_NUMBERS_TTL_MS) break;
      canvases.delete(id);
    }
    return entry;
  }

  function number(entry: CanvasNumbers, id: string): number {
    let seq = entry.seqs.get(id);
    if (seq === undefined) {
      last += 1;
      seq = last;
      entry.seqs.set(id, seq);
      // A map keeps its order of insertion, so the oldest numbers lead.
      for (const old of entry.seqs.keys()) {
        if (entry.seqs.size <= MAX_NUMBERS) break;
        entry.seqs.delete(old);
      }
    }
    return seq;
  }

  function toMessage(message: ServiceMessage, seq: number): ChatMessage {
    const { from, position } = message;
    return {
      seq,
      at: message.at,
      // The service hides a name that may be an email, so a person can come without one.
      actor: { kind: from.kind === "person" ? "human" : "agent", id: from.id, name: from.name === "" ? "Someone" : from.name },
      text: message.text,
      x: position.x,
      y: position.y,
    };
  }

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    try {
      return await client.call(method, path, body);
    } catch (error) {
      // A failed token request logged its own reason.
      if (!(error instanceof ProximityFault)) {
        log({ event: "proximity-call-failed", step: "chat", reason: error instanceof Error ? error.name : "unknown" });
      }
      throw new ChatFault("proximity-unavailable");
    }
  }

  /** Reads the messages of a space and numbers the new ids. Throws a `ChatFault`. */
  async function numberSpace(canvasId: string): Promise<ChatMessage[]> {
    const response = await call("GET", `${encodeURIComponent(spaceOf(canvasId))}/messages?limit=${MAX_CHAT_MESSAGES}`);
    if (response.status !== 200) throw await faultOf(response);
    const answer: unknown = await response.json().catch(() => undefined);
    if (!isRecord(answer) || !Array.isArray(answer.messages) || !answer.messages.every(isServiceMessage)) {
      throw new ChatFault("proximity-unavailable");
    }
    const live = answer.messages as ServiceMessage[];
    const entry = numbers(canvasId);
    // The service lists oldest first, so new messages get rising numbers in the order people sent them.
    const numbered = live.map((message) => toMessage(message, number(entry, message.id)));
    // The ids the service no longer keeps lose their numbers.
    const kept = new Set(live.map(({ id }) => id));
    for (const id of entry.seqs.keys()) if (!kept.has(id)) entry.seqs.delete(id);
    if (entry.seqs.size === 0) canvases.delete(canvasId);
    return numbered;
  }

  return {
    async send(canvasId, actor, input) {
      const text = normaliseChatText(input.text);
      if (text === null || !isChatPoint(input.x, input.y)) throw new ChatFault("invalid-body");
      const position = { x: clamp(input.x as number), y: clamp(input.y as number) };
      const response = await call("POST", `${encodeURIComponent(spaceOf(canvasId))}/messages`, {
        // The service hides a name with "@" for people only, so an agent named like an email shows as "Agent" (0000209).
        agent: { id: actor.id, name: actor.name.includes("@") ? "Agent" : actor.name },
        text,
        position,
      });
      if (response.status !== 201) throw await faultOf(response);
      const answer: unknown = await response.json().catch(() => undefined);
      if (!isServiceMessage(answer)) throw new ChatFault("proximity-unavailable");
      // People send from the page, so the server may not have numbered their earlier messages yet.
      // It numbers the space in the order of the service first, so a read lists the post after them.
      await numberSpace(canvasId).catch(() => undefined);
      const sent = toMessage(answer, number(numbers(canvasId), answer.id));
      // The agent sees the point it sent, as before, even when the service holds a clamped one.
      return { ...sent, x: input.x as number, y: input.y as number };
    },

    async list(canvasId, after, near) {
      const numbered = await numberSpace(canvasId);
      const from = after > last ? 0 : after;
      const messages = numbered
        .filter((message) => message.seq > from && (near === undefined || isNearChat(message, near)))
        .sort((a, b) => a.seq - b.seq);
      return { messages, cursor: last };
    },

    size: () => canvases.size,
  };
}
