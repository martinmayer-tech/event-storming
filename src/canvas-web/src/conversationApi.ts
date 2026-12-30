/**
 * Client for direct and group chat (ADR-0216, src/sync-server/docs/openapi.yaml). The sync server
 * stores each message, so the page reads the history from here, and the board's stateless channel
 * brings new ones live.
 */
import type { BearerSource } from "./auth";
import { codePointLength } from "./historyApi";
import { ProximityApiError, type ProximityApi } from "./proximity";

export interface ChatPerson {
  /** An OIDC subject, or `agent:{tokenId}`. */
  id: string;
  kind: "human" | "agent";
  name: string;
}

export interface Conversation {
  id: string;
  kind: "direct" | "group";
  /** The group's name, or the other person's name in a direct pair. Text that people wrote. */
  name: string;
  members: ChatPerson[];
}

export interface ConversationSummary extends Conversation {
  unread: number;
  lastSeq: number;
  lastAt: string | null;
}

export interface ConversationMessage {
  seq: number;
  at: string;
  from: ChatPerson;
  text: string;
}

export interface ConversationApi {
  list(): Promise<ConversationSummary[]>;
  /** Everyone else with access to the board, by name. */
  people(): Promise<ChatPerson[]>;
  /** The direct pair with one person. The server makes it on first use. */
  direct(personId: string): Promise<Conversation>;
  messages(conversationId: string, after?: number): Promise<{ messages: ConversationMessage[]; cursor: number }>;
  send(conversationId: string, text: string): Promise<ConversationMessage>;
  markRead(conversationId: string, seq: number): Promise<void>;
  /** The ticket route of one conversation's side space, for voice. */
  voice(conversationId: string): ProximityApi;
  /** The groups of the board, for its owner. */
  groups(): Promise<Conversation[]>;
  createGroup(name: string, members: string[]): Promise<Conversation>;
  updateGroup(id: string, patch: { name?: string; members?: string[] }): Promise<Conversation>;
  deleteGroup(id: string): Promise<void>;
}

export class ConversationApiError extends Error {
  /**
   * @param status The HTTP status of the refusal, or 0 for a failed call or an answer of a bad shape.
   * @param code The `error` field of the answer, when the server sent one.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The conversation request failed (${status}).`);
    this.name = "ConversationApiError";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isName(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length > 0 && codePointLength(value) <= max;
}

export function isPerson(value: unknown): value is ChatPerson {
  if (!isRecord(value)) return false;
  const { id, kind, name } = value;
  return typeof id === "string" && id.length > 0 && id.length <= 300 && (kind === "human" || kind === "agent") && isName(name, 64);
}

function cleanPerson({ id, kind, name }: ChatPerson): ChatPerson {
  return { id, kind, name };
}

function isConversation(value: unknown): value is Conversation {
  if (!isRecord(value)) return false;
  const { id, kind, name, members } = value;
  return (
    typeof id === "string" &&
    UUID.test(id) &&
    (kind === "direct" || kind === "group") &&
    isName(name, 64) &&
    Array.isArray(members) &&
    members.every(isPerson)
  );
}

function cleanConversation(value: Conversation): Conversation {
  return { id: value.id, kind: value.kind, name: value.name, members: value.members.map(cleanPerson) };
}

function isSummary(value: unknown): value is ConversationSummary {
  if (!isConversation(value)) return false;
  const { unread, lastSeq, lastAt } = value as unknown as Record<string, unknown>;
  return Number.isSafeInteger(unread) && Number.isSafeInteger(lastSeq) && (lastAt === null || typeof lastAt === "string");
}

/** Checks a message from a route or a push. */
export function isConversationMessage(value: unknown): value is ConversationMessage {
  if (!isRecord(value)) return false;
  const { seq, at, from, text } = value;
  return (
    Number.isSafeInteger(seq) &&
    (seq as number) > 0 &&
    typeof at === "string" &&
    !Number.isNaN(Date.parse(at)) &&
    isPerson(from) &&
    typeof text === "string" &&
    text.length > 0 &&
    codePointLength(text) <= 500
  );
}

export function cleanMessage(value: ConversationMessage): ConversationMessage {
  return { seq: value.seq, at: value.at, from: cleanPerson(value.from), text: value.text };
}

async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") return body.error;
  } catch {
    // An empty or non-JSON body carries no code.
  }
  return undefined;
}

/** Builds the conversation client. It calls the routes with the bearer token, as `snapshotApi.ts` does. */
export function createConversationApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): ConversationApi {
  const root = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}`;

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${await getToken()}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    let response: Response;
    try {
      response = await doFetch(`${root}${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    } catch {
      throw new ConversationApiError(0, "network");
    }
    if (!response.ok) throw new ConversationApiError(response.status, await errorCode(response));
    return response;
  }

  async function read(response: Response): Promise<unknown> {
    try {
      return await response.json();
    } catch {
      throw new ConversationApiError(0, "bad-shape");
    }
  }

  function idOf(id: string): string {
    if (!UUID.test(id)) throw new ConversationApiError(0, "bad-id");
    return id;
  }

  async function conversation(response: Response): Promise<Conversation> {
    const body = await read(response);
    if (!isConversation(body)) throw new ConversationApiError(0, "bad-shape");
    return cleanConversation(body);
  }

  return {
    async list() {
      const body = await read(await call("GET", "/conversations"));
      if (!isRecord(body) || !Array.isArray(body.conversations) || !body.conversations.every(isSummary)) {
        throw new ConversationApiError(0, "bad-shape");
      }
      return (body.conversations as ConversationSummary[]).map((entry) => ({
        ...cleanConversation(entry),
        unread: entry.unread,
        lastSeq: entry.lastSeq,
        lastAt: entry.lastAt,
      }));
    },
    async people() {
      const body = await read(await call("GET", "/conversations/people"));
      if (!isRecord(body) || !Array.isArray(body.people) || !body.people.every(isPerson)) throw new ConversationApiError(0, "bad-shape");
      return (body.people as ChatPerson[]).map(cleanPerson);
    },
    async direct(personId) {
      return conversation(await call("POST", "/conversations/direct", { with: personId }));
    },
    async messages(conversationId, after = 0) {
      const query = after > 0 ? `?after=${after}&limit=200` : "?limit=200";
      const body = await read(await call("GET", `/conversations/${idOf(conversationId)}/messages${query}`));
      if (!isRecord(body) || !Array.isArray(body.messages) || !body.messages.every(isConversationMessage) || !Number.isSafeInteger(body.cursor)) {
        throw new ConversationApiError(0, "bad-shape");
      }
      return { messages: (body.messages as ConversationMessage[]).map(cleanMessage), cursor: body.cursor as number };
    },
    async send(conversationId, text) {
      const body = await read(await call("POST", `/conversations/${idOf(conversationId)}/messages`, { text }));
      if (!isConversationMessage(body)) throw new ConversationApiError(0, "bad-shape");
      return cleanMessage(body);
    },
    async markRead(conversationId, seq) {
      await call("PUT", `/conversations/${idOf(conversationId)}/read`, { seq });
    },
    voice(conversationId) {
      return {
        async ticket() {
          let response: Response;
          try {
            response = await call("POST", `/conversations/${idOf(conversationId)}/ticket`);
          } catch (error) {
            // The side space shares the error type of the board's own ticket route, so the space link reads it alike.
            throw new ProximityApiError(error instanceof ConversationApiError ? error.status : 0);
          }
          const body = await response.json().catch(() => undefined);
          if (!isRecord(body)) throw new ProximityApiError(0);
          const { url, space, ticket, expiresAt } = body;
          if (typeof url !== "string" || !/^(https?):\/\/[^\s]+$/.test(url) || typeof space !== "string" || space === "" || typeof ticket !== "string" || ticket === "" || typeof expiresAt !== "string") {
            throw new ProximityApiError(0);
          }
          return { url: url.replace(/\/+$/, ""), space, ticket, expiresAt };
        },
      };
    },
    async groups() {
      const body = await read(await call("GET", "/groups"));
      if (!isRecord(body) || !Array.isArray(body.groups) || !body.groups.every(isConversation)) throw new ConversationApiError(0, "bad-shape");
      return (body.groups as Conversation[]).map(cleanConversation);
    },
    async createGroup(name, members) {
      return conversation(await call("POST", "/groups", { name, members }));
    },
    async updateGroup(id, patch) {
      return conversation(await call("PATCH", `/groups/${idOf(id)}`, patch));
    },
    async deleteGroup(id) {
      await call("DELETE", `/groups/${idOf(id)}`);
    },
  };
}
