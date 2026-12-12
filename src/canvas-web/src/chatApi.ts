/** Client for the proximity chat routes (ADR-0035, src/sync-server/docs/openapi.yaml). */
import type { BearerSource } from "./auth";
import { isChatPoint, normaliseChatText, type ChatPoint } from "@event-storming/board-model";
import { codePointLength, isActorKind, type ActorKind } from "./historyApi";

/** The sender of a message. The name comes from a verified token, never from an email. */
export interface ChatActor {
  kind: ActorKind;
  id: string;
  name: string;
}

/** One chat message. Its text comes from other people or agents. */
export interface ChatMessage {
  seq: number;
  at: string;
  actor: ChatActor;
  text: string;
  x: number;
  y: number;
}

/** The messages above a cursor, oldest first. */
export interface ChatPage {
  messages: ChatMessage[];
  cursor: number;
}

export interface ChatQuery {
  after?: number;
  near?: ChatPoint;
}

export interface ChatApi {
  sendChat(text: string, point: ChatPoint): Promise<ChatMessage>;
  listChat(query: ChatQuery): Promise<ChatPage>;
}

export class ChatApiError extends Error {
  /**
   * @param status The HTTP status of the refusal, or 0 for a response of a bad shape.
   * @param code The `error` field of the response body, when the server sent one.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The chat call failed (${status}).`);
    this.name = "ChatApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Checks a message from the route or the push against the `ChatMessage` schema. */
export function isChatMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value) || !isRecord(value.actor)) return false;
  const { seq, at, actor, text, x, y } = value;
  return (
    typeof seq === "number" &&
    Number.isSafeInteger(seq) &&
    seq >= 1 &&
    typeof at === "string" &&
    !Number.isNaN(Date.parse(at)) &&
    isActorKind(actor.kind) &&
    typeof actor.id === "string" &&
    actor.id.length > 0 &&
    typeof actor.name === "string" &&
    actor.name.length > 0 &&
    codePointLength(actor.name) <= 64 &&
    typeof text === "string" &&
    normaliseChatText(text) === text &&
    isChatPoint(x, y)
  );
}

/** Keeps only the fields of the schema. */
export function cleanChatMessage(value: ChatMessage): ChatMessage {
  const { seq, at, actor, text, x, y } = value;
  return { seq, at, actor: { kind: actor.kind, id: actor.id, name: actor.name }, text, x, y };
}

function isChatPage(value: unknown): value is ChatPage {
  return (
    isRecord(value) &&
    Array.isArray(value.messages) &&
    value.messages.every(isChatMessage) &&
    typeof value.cursor === "number" &&
    Number.isSafeInteger(value.cursor) &&
    value.cursor >= 0
  );
}

async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") return body.error;
  } catch {
    // A body that is not JSON carries no code.
  }
  return undefined;
}

/** Builds the chat client. It calls the routes with the bearer token, as `historyApi.ts` does. */
export function createChatApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): ChatApi {
  const chatPath = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}/chat`;

  return {
    async sendChat(text, point) {
      const response = await doFetch(chatPath, {
        method: "POST",
        headers: new Headers({ Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" }),
        body: JSON.stringify({ text, x: point.x, y: point.y }),
      });
      if (!response.ok) throw new ChatApiError(response.status, await errorCode(response));
      const body: unknown = await response.json();
      if (!isChatMessage(body)) throw new ChatApiError(0, "bad-shape");
      return cleanChatMessage(body);
    },
    async listChat({ after, near }) {
      const params = new URLSearchParams();
      if (after !== undefined) params.set("after", String(after));
      if (near !== undefined) {
        params.set("x", String(near.x));
        params.set("y", String(near.y));
      }
      const query = params.toString();
      const response = await doFetch(query ? `${chatPath}?${query}` : chatPath, {
        method: "GET",
        headers: new Headers({ Authorization: `Bearer ${await getToken()}` }),
      });
      if (!response.ok) throw new ChatApiError(response.status, await errorCode(response));
      const body: unknown = await response.json();
      if (!isChatPage(body)) throw new ChatApiError(0, "bad-shape");
      return { messages: body.messages.map(cleanChatMessage), cursor: body.cursor };
    },
  };
}
