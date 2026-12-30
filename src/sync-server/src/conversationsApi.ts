/**
 * The routes of direct and group chat (ADR-0216). Each route checks board access first, then the
 * membership of the conversation, for people and agents alike. Only the board owner manages groups.
 * The text lives in the conversation store. The proximity service carries only the voice of a
 * conversation, in a side space that admits its members by ticket.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import { normaliseChatText } from "@event-storming/board-model";
import type { AccessStore, Role } from "./access";
import { ApiError, bearerToken, readJsonBody, UUID_PATTERN, type Caller, type CallerResolver } from "./api";
import { InvalidTokenError } from "./auth";
import {
  MAX_GROUP_MEMBERS,
  MAX_MESSAGE_PAGE,
  normaliseGroupName,
  type Conversation,
  type ConversationStore,
  type NewMember,
  type StoredMessage,
} from "./conversations";
import type { Logger, RequestHandler } from "./index";
import { callerName } from "./presence";
import { ProximityFault, type ProximityClient, type ProximityTicket } from "./proximity";
import type { CallLimiter, RateLimiter } from "./rateLimit";
import { refuseUpload } from "./uploadDrain";

/** The side space of a conversation (ADR-0216). It names no person and no board, and stays under 128 characters. */
export function conversationSpace(conversationId: string): string {
  return `conversation:${conversationId}`;
}

/** Someone who may take part in the chat of a board: a member or an agent token of it. */
export interface Participant {
  /** The subject: an OIDC subject, or `agent:{tokenId}`. */
  id: string;
  kind: "human" | "agent";
  /** A verified name, never an email (ADR-0023). */
  name: string;
}

/** A body holds at most this many bytes, so 500 emoji fit as escaped JSON (ADR-0098). */
export const MAX_CONVERSATION_BODY_BYTES = 8192;
/** A group body names at most MAX_GROUP_MEMBERS ids of at most 300 bytes each. */
const MAX_GROUP_BODY_BYTES = 32 * 1024;
/** A sender may post this many messages in any span of the window, across every conversation. */
export const CONVERSATION_RATE_LIMIT = 10;
export const CONVERSATION_RATE_WINDOW_MS = 10_000;
const DEFAULT_PAGE = 50;
const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const NUMBER_PATTERN = /^[0-9]{1,15}$/;
const SUBJECT_PATTERN = /^[\x21-\x7e]{1,300}$/;

type Operation =
  | "listConversations"
  | "listChatPeople"
  | "openDirectConversation"
  | "getConversation"
  | "listConversationMessages"
  | "sendConversationMessage"
  | "markConversationRead"
  | "getConversationTicket"
  | "listGroups"
  | "createGroup"
  | "updateGroup"
  | "deleteGroup";

/** The route table. The OpenAPI file lists each method and path. */
export const CONVERSATION_API_ROUTES: readonly { method: string; path: string; operation: Operation }[] = [
  { method: "GET", path: "/api/v1/canvases/{canvasId}/conversations", operation: "listConversations" },
  { method: "GET", path: "/api/v1/canvases/{canvasId}/conversations/people", operation: "listChatPeople" },
  { method: "POST", path: "/api/v1/canvases/{canvasId}/conversations/direct", operation: "openDirectConversation" },
  { method: "GET", path: "/api/v1/canvases/{canvasId}/conversations/{conversationId}", operation: "getConversation" },
  { method: "GET", path: "/api/v1/canvases/{canvasId}/conversations/{conversationId}/messages", operation: "listConversationMessages" },
  { method: "POST", path: "/api/v1/canvases/{canvasId}/conversations/{conversationId}/messages", operation: "sendConversationMessage" },
  { method: "PUT", path: "/api/v1/canvases/{canvasId}/conversations/{conversationId}/read", operation: "markConversationRead" },
  { method: "POST", path: "/api/v1/canvases/{canvasId}/conversations/{conversationId}/ticket", operation: "getConversationTicket" },
  { method: "GET", path: "/api/v1/canvases/{canvasId}/groups", operation: "listGroups" },
  { method: "POST", path: "/api/v1/canvases/{canvasId}/groups", operation: "createGroup" },
  { method: "PATCH", path: "/api/v1/canvases/{canvasId}/groups/{groupId}", operation: "updateGroup" },
  { method: "DELETE", path: "/api/v1/canvases/{canvasId}/groups/{groupId}", operation: "deleteGroup" },
];

/** Routes for people only. Agents hold no microphone, and only a person owns a board. */
const PERSON_ONLY: ReadonlySet<Operation> = new Set(["getConversationTicket", "listGroups", "createGroup", "updateGroup", "deleteGroup"]);
/** Routes for the board owner only. */
const OWNER_ONLY: ReadonlySet<Operation> = new Set(["listGroups", "createGroup", "updateGroup", "deleteGroup"]);
/** Routes that count as writes for the call limiter. */
const WRITES: ReadonlySet<Operation> = new Set(["openDirectConversation", "sendConversationMessage", "createGroup", "updateGroup", "deleteGroup"]);

/** What the server pushes to the pages of the members, through the stateless channel of the board. */
export type ConversationPush =
  | { type: "conversation-message"; conversationId: string; message: MessageView }
  | { type: "conversations-changed" }
  | { type: "conversation-voice"; conversationId: string; name: string };

export interface ConversationApiOptions {
  callLimiter: CallLimiter;
  accessStore: AccessStore;
  resolveCaller: CallerResolver;
  allowedOrigins: readonly string[];
  isAllowedOrigin: (origin: string | undefined, allowed: readonly string[]) => boolean;
  store: ConversationStore;
  /** Everyone with access to the board, people and agent tokens, with verified names. */
  participants: (canvasId: string) => Promise<Participant[]>;
  /** Sends a push to each open page of the given subjects on the board. */
  notify: (canvasId: string, subjects: readonly string[], push: ConversationPush) => void;
  /** Puts a person out of the side space of a conversation (ADR-0216). Absent without the proximity service. */
  removeFromSpace?: (canvasId: string, conversationId: string, subject: string) => void;
  /** The proximity service for the voice tickets. Without it the ticket route answers 503. */
  proximity?: Pick<ProximityClient, "publicUrl" | "ticket">;
  /** Limits the posts of each sender. */
  sendLimiter: RateLimiter;
  /** Hears each authorised call, so the presence registry keeps its caller. */
  onCall?: (canvasId: string, caller: Caller) => void;
  log: Logger;
}

interface Matched {
  operation: Operation;
  /** A known path called with another method. */
  wrongMethod?: true;
  rawCanvasId: string;
  rawId?: string;
}

function match(method: string, path: string): Matched | null {
  const parts = path.split("/").slice(1);
  if (parts.length < 5 || parts.length > 7) return null;
  const [api, version, canvases, rawCanvasId = "", collection, rawId, part] = parts;
  if (api !== "api" || version !== "v1" || canvases !== "canvases") return null;
  let operation: Operation | undefined;
  let id: string | undefined;
  const pick = (options: Partial<Record<string, Operation>>) => options[method];
  if (collection === "conversations") {
    if (rawId === undefined) operation = pick({ GET: "listConversations" });
    else if (rawId === "people" && part === undefined) operation = pick({ GET: "listChatPeople" });
    else if (rawId === "direct" && part === undefined) operation = pick({ POST: "openDirectConversation" });
    else {
      id = rawId;
      if (part === undefined) operation = pick({ GET: "getConversation" });
      else if (part === "messages") operation = pick({ GET: "listConversationMessages", POST: "sendConversationMessage" });
      else if (part === "read") operation = pick({ PUT: "markConversationRead" });
      else if (part === "ticket") operation = pick({ POST: "getConversationTicket" });
    }
  } else if (collection === "groups" && part === undefined) {
    if (rawId === undefined) operation = pick({ GET: "listGroups", POST: "createGroup" });
    else {
      id = rawId;
      operation = pick({ PATCH: "updateGroup", DELETE: "deleteGroup" });
    }
  } else return null;
  if (operation === undefined) {
    // A known path with another method: 404, as for the other routes (ADR-0128). A preflight passes on.
    return method === "OPTIONS" ? null : { operation: "listConversations", rawCanvasId, wrongMethod: true };
  }
  return { operation, rawCanvasId, ...(id !== undefined ? { rawId: id } : {}) };
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw new ApiError(400, "invalid-body");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readBody(request: IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
  let body: unknown;
  try {
    body = await readJsonBody(request, maxBytes);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, "invalid-body");
    throw error;
  }
  if (!isRecord(body)) throw new ApiError(400, "invalid-body");
  return body;
}

function onlyKeys(body: Record<string, unknown>, allowed: readonly string[], required: readonly string[] = allowed): void {
  const keys = Object.keys(body);
  if (keys.some((key) => !allowed.includes(key)) || required.some((key) => !keys.includes(key))) throw new ApiError(400, "invalid-body");
}

/** Reads `after` and `limit` of a message page. */
function parsePage(url: string): { after: number; limit: number } {
  const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  for (const key of params.keys()) if (key !== "after" && key !== "limit") throw new ApiError(400, "invalid-query");
  const after = params.getAll("after");
  const limit = params.getAll("limit");
  if (after.length > 1 || limit.length > 1) throw new ApiError(400, "invalid-query");
  if ((after[0] !== undefined && !NUMBER_PATTERN.test(after[0])) || (limit[0] !== undefined && !NUMBER_PATTERN.test(limit[0]))) {
    throw new ApiError(400, "invalid-query");
  }
  const size = limit[0] === undefined ? DEFAULT_PAGE : Number(limit[0]);
  if (size < 1 || size > MAX_MESSAGE_PAGE) throw new ApiError(400, "invalid-query");
  return { after: Number(after[0] ?? 0), limit: size };
}

/** A message as the routes and the push send it. */
export interface MessageView {
  seq: number;
  at: string;
  from: { id: string; kind: "human" | "agent"; name: string };
  text: string;
}

function messageView(message: StoredMessage): MessageView {
  const { seq, at, sender, text } = message;
  return { seq, at, from: { id: sender.subject, kind: sender.kind, name: sender.name }, text };
}

/** Serves the conversation and group routes. */
export function createConversationApiHandler(options: ConversationApiOptions): RequestHandler {
  const { accessStore, resolveCaller, allowedOrigins, store, log } = options;

  async function authenticate(request: IncomingMessage, canvasId: string): Promise<Caller> {
    try {
      return await resolveCaller(bearerToken(request), canvasId);
    } catch (error) {
      if (!(error instanceof InvalidTokenError)) throw error;
      throw new ApiError(401, "invalid-token");
    }
  }

  async function roleOf(caller: Caller, canvasId: string): Promise<Role> {
    if (!(await accessStore.canvasExists(canvasId))) throw new ApiError(404, "canvas-not-found");
    if (caller.kind === "agent") return caller.role;
    const access = await accessStore.listAccess(canvasId);
    const role = access.members.find((member) => member.subject === caller.subject)?.role;
    if (!role) throw new ApiError(403, "forbidden");
    return role;
  }

  async function requireAccess(request: IncomingMessage, operation: Operation, canvasId: string, counted: boolean): Promise<{ caller: Caller; role: Role }> {
    const caller = await authenticate(request, canvasId);
    if (counted && !options.callLimiter.take(caller.subject, WRITES.has(operation))) throw new ApiError(429, "rate-limited");
    const role = await roleOf(caller, canvasId);
    if (caller.kind !== "human" && PERSON_ONLY.has(operation)) throw new ApiError(403, "forbidden");
    if (OWNER_ONLY.has(operation) && role !== "owner") throw new ApiError(403, "forbidden");
    return { caller, role };
  }

  /** The conversation, when the caller is one of its members. Anyone else gets 404, so ids leak nothing. */
  async function memberOf(canvasId: string, rawId: string | undefined, subject: string): Promise<Conversation> {
    const id = rawId === undefined ? "" : decode(rawId);
    if (!UUID_PATTERN.test(id)) throw new ApiError(404, "conversation-not-found");
    const conversation = await store.get(canvasId, id.toLowerCase());
    if (!conversation || !conversation.members.some((member) => member.subject === subject)) throw new ApiError(404, "conversation-not-found");
    return conversation;
  }

  /** The names of the board's participants, with the stored names as a fallback. */
  function namer(participants: Participant[]): (subject: string, stored: string) => string {
    const names = new Map(participants.map((participant) => [participant.id, participant.name]));
    return (subject, stored) => names.get(subject) ?? stored;
  }

  function conversationView(conversation: Conversation, me: string, name: (subject: string, stored: string) => string, extra: object = {}) {
    const members = conversation.members.map((member) => ({
      id: member.subject,
      kind: member.subject.startsWith("agent:") ? "agent" : "human",
      name: name(member.subject, member.name),
    }));
    // A direct pair takes the other person's name, so each side reads who it talks with.
    const title = conversation.kind === "group" ? conversation.name ?? "" : members.find((member) => member.id !== me)?.name ?? "Someone";
    return { id: conversation.id, kind: conversation.kind, name: title, members, ...extra };
  }

  /** Turns member ids into members that exist on the board. A stranger's id gets 400. */
  async function membersFrom(canvasId: string, value: unknown): Promise<NewMember[]> {
    if (!Array.isArray(value) || value.length > MAX_GROUP_MEMBERS || !value.every((id) => typeof id === "string" && SUBJECT_PATTERN.test(id))) {
      throw new ApiError(400, "invalid-members");
    }
    const byId = new Map((await options.participants(canvasId)).map((participant) => [participant.id, participant]));
    return [...new Set(value as string[])].map((id) => {
      const participant = byId.get(id);
      if (!participant) throw new ApiError(400, "invalid-members");
      return { subject: participant.id, name: participant.name };
    });
  }

  function removeAll(canvasId: string, conversationId: string, subjects: readonly string[]): void {
    for (const subject of subjects) if (!subject.startsWith("agent:")) options.removeFromSpace?.(canvasId, conversationId, subject);
  }

  async function run(
    request: IncomingMessage,
    matched: Matched,
    canvasId: string,
    caller: Caller,
    recheck: () => Promise<void>,
  ): Promise<{ status: number; body?: unknown }> {
    const me = caller.subject;
    const myName = callerName(caller);
    switch (matched.operation) {
      case "listConversations": {
        // A person's name may change in the realm, so each list keeps the stored one fresh.
        await store.rename(canvasId, me, myName);
        const [list, participants] = await Promise.all([store.listFor(canvasId, me), options.participants(canvasId)]);
        const name = namer(participants);
        return {
          status: 200,
          body: {
            conversations: list.map((entry) =>
              conversationView(entry, me, name, { unread: entry.unread, lastSeq: entry.lastSeq, lastAt: entry.lastAt }),
            ),
          },
        };
      }
      case "listChatPeople": {
        const people = (await options.participants(canvasId)).filter((participant) => participant.id !== me);
        return { status: 200, body: { people: people.map(({ id, kind, name }) => ({ id, kind, name })) } };
      }
      case "openDirectConversation": {
        const body = await readBody(request, MAX_CONVERSATION_BODY_BYTES);
        onlyKeys(body, ["with"]);
        const other = typeof body.with === "string" ? body.with : "";
        if (other === me) throw new ApiError(400, "invalid-members");
        const participants = await options.participants(canvasId);
        const target = participants.find((participant) => participant.id === other);
        if (!target) throw new ApiError(400, "invalid-members");
        await recheck();
        const conversation = await store.direct(canvasId, { subject: me, name: myName }, { subject: target.id, name: target.name });
        if (!conversation) throw new ApiError(409, "too-many-conversations");
        return { status: 200, body: conversationView(conversation, me, namer(participants)) };
      }
      case "getConversation": {
        const conversation = await memberOf(canvasId, matched.rawId, me);
        return { status: 200, body: conversationView(conversation, me, namer(await options.participants(canvasId))) };
      }
      case "listConversationMessages": {
        const page = parsePage(request.url ?? "");
        const conversation = await memberOf(canvasId, matched.rawId, me);
        const messages = await store.messages(conversation.id, page.after, page.limit);
        const last = messages[messages.length - 1];
        return { status: 200, body: { messages: messages.map(messageView), cursor: last?.seq ?? page.after } };
      }
      case "sendConversationMessage": {
        const body = await readBody(request, MAX_CONVERSATION_BODY_BYTES);
        onlyKeys(body, ["text"]);
        const text = normaliseChatText(body.text);
        if (text === null) throw new ApiError(400, "invalid-body");
        if (!options.sendLimiter.take(me)) throw new ApiError(429, "rate-limited");
        // A removal that ran while the body came wins (ADR-0149).
        await recheck();
        const conversation = await memberOf(canvasId, matched.rawId, me);
        const stored = await store.post(conversation.id, { subject: me, kind: caller.kind, name: myName }, text);
        // The sender has read their own message.
        await store.markRead(conversation.id, me, stored.seq);
        const view = messageView(stored);
        options.notify(
          canvasId,
          conversation.members.map((member) => member.subject),
          { type: "conversation-message", conversationId: conversation.id, message: view },
        );
        return { status: 201, body: view };
      }
      case "markConversationRead": {
        const body = await readBody(request, MAX_CONVERSATION_BODY_BYTES);
        onlyKeys(body, ["seq"]);
        if (typeof body.seq !== "number" || !Number.isSafeInteger(body.seq) || body.seq < 0) throw new ApiError(400, "invalid-body");
        const conversation = await memberOf(canvasId, matched.rawId, me);
        await store.markRead(conversation.id, me, body.seq);
        // The person's other tabs update their counts.
        options.notify(canvasId, [me], { type: "conversations-changed" });
        return { status: 204 };
      }
      case "getConversationTicket": {
        if (!options.proximity) throw new ApiError(503, "proximity-unavailable");
        const conversation = await memberOf(canvasId, matched.rawId, me);
        let ticket: ProximityTicket;
        const space = conversationSpace(conversation.id);
        try {
          // The person's id comes from the checked token, never from the request.
          ticket = await options.proximity.ticket(space, me);
        } catch (error) {
          if (!(error instanceof ProximityFault)) throw error;
          throw new ApiError(error.code === "rate-limited" ? 429 : 503, error.code);
        }
        // Access or membership may have ended while the ticket came. Then nobody gets it.
        await recheck();
        await memberOf(canvasId, matched.rawId, me);
        const others = conversation.members.map((member) => member.subject).filter((subject) => subject !== me);
        options.notify(canvasId, others, { type: "conversation-voice", conversationId: conversation.id, name: myName });
        return { status: 201, body: { url: options.proximity.publicUrl, space, ...ticket } };
      }
      case "listGroups": {
        const [groups, participants] = await Promise.all([store.groups(canvasId), options.participants(canvasId)]);
        const name = namer(participants);
        return { status: 200, body: { groups: groups.map((group) => conversationView(group, me, name)) } };
      }
      case "createGroup": {
        const body = await readBody(request, MAX_GROUP_BODY_BYTES);
        onlyKeys(body, ["name", "members"]);
        const name = normaliseGroupName(body.name);
        if (name === null) throw new ApiError(400, "invalid-name");
        const members = await membersFrom(canvasId, body.members);
        await recheck();
        const result = await store.createGroup(canvasId, name, members, me);
        if (!result.ok) throw new ApiError(409, result.reason === "full" ? "too-many-groups" : "name-taken");
        options.notify(canvasId, result.conversation.members.map((member) => member.subject), { type: "conversations-changed" });
        return { status: 201, body: conversationView(result.conversation, me, namer(await options.participants(canvasId))) };
      }
      case "updateGroup": {
        const body = await readBody(request, MAX_GROUP_BODY_BYTES);
        onlyKeys(body, ["name", "members"], []);
        if (Object.keys(body).length === 0) throw new ApiError(400, "invalid-body");
        const patch: { name?: string; members?: NewMember[] } = {};
        if (body.name !== undefined) {
          const name = normaliseGroupName(body.name);
          if (name === null) throw new ApiError(400, "invalid-name");
          patch.name = name;
        }
        if (body.members !== undefined) patch.members = await membersFrom(canvasId, body.members);
        const id = decode(matched.rawId ?? "");
        if (!UUID_PATTERN.test(id)) throw new ApiError(404, "group-not-found");
        await recheck();
        const result = await store.updateGroup(canvasId, id.toLowerCase(), patch);
        if (!result.ok) {
          if (result.reason === "not-found") throw new ApiError(404, "group-not-found");
          throw new ApiError(409, "name-taken");
        }
        // Someone who left the group leaves its voice at once.
        removeAll(canvasId, result.conversation.id, result.removed);
        options.notify(canvasId, [...result.conversation.members.map((member) => member.subject), ...result.removed], { type: "conversations-changed" });
        return { status: 200, body: conversationView(result.conversation, me, namer(await options.participants(canvasId))) };
      }
      case "deleteGroup": {
        const id = decode(matched.rawId ?? "");
        if (!UUID_PATTERN.test(id)) throw new ApiError(404, "group-not-found");
        await recheck();
        const members = await store.deleteGroup(canvasId, id.toLowerCase());
        if (members === null) throw new ApiError(404, "group-not-found");
        removeAll(canvasId, id.toLowerCase(), members);
        options.notify(canvasId, members, { type: "conversations-changed" });
        return { status: 204 };
      }
    }
  }

  function send(response: ServerResponse, status: number, body: unknown, headers: Record<string, string>): void {
    if (body === undefined) {
      response.writeHead(status, headers);
      response.end();
      return;
    }
    response.writeHead(status, { ...headers, "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  }

  return async (request, response) => {
    const path = (request.url ?? "").split("?")[0] ?? "";
    const matched = match(request.method ?? "", path);
    if (!matched) return false;
    const origin = request.headers.origin;
    if (!options.isAllowedOrigin(origin, allowedOrigins)) {
      log({ event: "rejected", route: matched.operation, reason: "origin" });
      send(response, 403, { error: "origin" }, {});
      return true;
    }
    const cors: Record<string, string> = origin === undefined ? {} : { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
    if (matched.wrongMethod) {
      send(response, 404, { error: "not-found" }, cors);
      return true;
    }
    let canvasId: string | undefined;
    try {
      const raw = decode(matched.rawCanvasId);
      if (!CANVAS_ID_PATTERN.test(raw)) throw new ApiError(400, "invalid-body");
      canvasId = raw;
      const checked = raw;
      const { caller } = await requireAccess(request, matched.operation, checked, true);
      const recheck = async () => {
        await requireAccess(request, matched.operation, checked, false);
      };
      options.onCall?.(canvasId, caller);
      const reply = await run(request, matched, canvasId, caller, recheck);
      send(response, reply.status, reply.body, cors);
    } catch (error) {
      if (error instanceof ApiError) {
        log({ event: "rejected", route: matched.operation, ...(canvasId !== undefined ? { canvasId } : {}), reason: error.code });
        if (error.code === "body-too-large") await refuseUpload(request, response, error.status, { error: error.code }, cors);
        else send(response, error.status, { error: error.code }, cors);
      } else {
        log({ event: "api-error", route: matched.operation, ...(canvasId !== undefined ? { canvasId } : {}) });
        send(response, 500, { error: "server-error" }, cors);
      }
    }
    return true;
  };
}
