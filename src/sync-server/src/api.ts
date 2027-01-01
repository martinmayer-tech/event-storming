import type { IncomingMessage, ServerResponse } from "node:http";
import type { AccessStore, InviteRole, Role } from "./access";
import {
  AGENT_TOKEN_PATTERN,
  AgentTokenError,
  type AgentToken,
  type AgentTokenRole,
  type AgentTokenScope,
  type AgentTokenStatus,
  type AgentTokenStore,
} from "./agentTokens";
import { InvalidTokenError, type TokenVerifier, type VerifiedToken } from "./auth";
import type { CloseCause, Logger, RequestHandler } from "./index";
import { deliverInvite, type AccountChoice, type Inviter, type InviteDeliveryDeps } from "./inviteDelivery";
import type { CallLimiter } from "./rateLimit";
import { refuseUpload } from "./uploadDrain";

/** The sharing API reads at most this many body bytes (ADR-0015). */
export const MAX_BODY_BYTES = 4096;
/**
 * The cap for the sticky write routes (ADR-0029). JSON can escape each UTF-16 code unit as 6 bytes,
 * so 500 text and 500 note code units take 6,000 bytes before the keys.
 */
export const MAX_STICKY_BODY_BYTES = 8192;
const MAX_EMAIL_LENGTH = 254;
const MAX_SUBJECT_LENGTH = 255;
const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
/** One `@`, a non-empty local part and domain, no spaces or control characters. */
export const EMAIL_PATTERN = /^[^\s@\p{Cc}]+@[^\s@\p{Cc}]+$/u;
export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AGENT_TOKEN_FIELDS: readonly string[] = ["name", "role", "expiresInHours", "expiresIn", "expiresInDays"];
const EXPIRY_KEYS: readonly string[] = ["expiresInHours", "expiresIn", "expiresInDays"];
export const PREFLIGHT_HEADERS = {
  "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE",
  "Access-Control-Allow-Headers": "Authorization, Content-Type",
  "Access-Control-Max-Age": "600",
};

/** A person signed in through OIDC. */
export interface HumanCaller {
  kind: "human";
  subject: string;
  /** The verified claims, for the role lookup on the canvas. */
  verified: VerifiedToken;
  /** Milliseconds since the epoch. */
  expiresAt: number;
}

/** An agent token bound to one canvas and one role (ADR-0019). */
export interface AgentCaller {
  kind: "agent";
  /** `agent:{tokenId}`. Access versions and closeConnections use this subject. */
  subject: string;
  tokenId: string;
  /** The token name that its owner chose, the agent's display name (ADR-0023). */
  name: string;
  role: AgentTokenRole;
  /** A canvas token or a team token (ADR-0194). */
  scope?: AgentTokenScope;
  /** Milliseconds since the epoch. */
  expiresAt: number;
}

export type Caller = HumanCaller | AgentCaller;

/**
 * Turns a bearer token into a caller for one canvas. Rejects with an InvalidTokenError for a
 * bad token or an agent token of another canvas. Rejects with any other error when a store fails.
 */
export type CallerResolver = (token: string, canvasId: string) => Promise<Caller>;

export interface CallerResolverOptions {
  verifier: TokenVerifier;
  agentTokens: AgentTokenStore;
  log: Logger;
  /** True for a person removed from the team whose token has not expired yet (ADR-0169). */
  isBlocked?: (subject: string) => boolean;
}

/**
 * The display name of an agent: its token name, or "Agent " plus the first 8 characters of the
 * token id when a stored name holds `@`. Never an email (ADR-0130).
 */
export function agentName(tokenId: string, name: string): string {
  return name.includes("@") ? `Agent ${tokenId.slice(0, 8)}` : name;
}

/** The subject of an agent token in access versions and connection logs. */
export function agentSubject(tokenId: string): string {
  return `agent:${tokenId}`;
}

/**
 * Sends an `esa_` token to the agent token store and any other token to the OIDC verifier.
 * The API routes and the Yjs `onAuthenticate` hook share it.
 */
export function createCallerResolver(options: CallerResolverOptions): CallerResolver {
  const { verifier, agentTokens, log, isBlocked } = options;
  return async (token, canvasId) => {
    if (AGENT_TOKEN_PATTERN.test(token)) {
      // A store failure rejects with its own error. The store has logged its code.
      const grant = await agentTokens.verify(token);
      if (!grant) throw new InvalidTokenError("unknown agent token");
      // A canvas token reaches its own board. A team token reaches only the boards it created (ADR-0194).
      if (!grant.canvases.includes(canvasId)) throw new InvalidTokenError("agent token of another canvas");
      return {
        kind: "agent",
        subject: agentSubject(grant.tokenId),
        tokenId: grant.tokenId,
        name: agentName(grant.tokenId, grant.name),
        role: grant.role,
        scope: grant.scope,
        expiresAt: grant.expiresAt.getTime(),
      };
    }
    try {
      const verified = await verifier.verify(token);
      if (isBlocked?.(verified.subject)) throw new InvalidTokenError("removed");
      return { kind: "human", subject: verified.subject, verified, expiresAt: verified.expiresAt };
    } catch (error) {
      if (error instanceof InvalidTokenError) throw error;
      // The key set or the network failed. Never log the token.
      log({ event: "auth-error", canvasId });
      throw new InvalidTokenError("unverifiable");
    }
  };
}

export interface ApiHandlerOptions {
  /** Limits the REST calls of each caller (ADR-0151). */
  callLimiter: CallLimiter;
  accessStore: AccessStore;
  agentTokens: AgentTokenStore;
  resolveCaller: CallerResolver;
  allowedOrigins: readonly string[];
  isAllowedOrigin: (origin: string | undefined, allowed: readonly string[]) => boolean;
  /** Closes a member's open connections after a role change or a removal. */
  closeConnections: (canvasId: string, subject: string, cause?: CloseCause) => number;
  /** Shows an agent's new name on each of its boards after a rename (ADR-0215). Without it, the name shows at the next connection. */
  onAgentRenamed?: AgentRenamedListener;
  /** Emails each invite (ADR-0232). Without it an invite sends no email and `delivery` reads `off`. */
  invites?: InviteDeliveryDeps;
  log: Logger;
}

/** Hears a rename of an agent token, with the token's boards, after the store took it (ADR-0215). */
export type AgentRenamedListener = (tokenId: string, name: string, canvasIds: readonly string[]) => Promise<void>;

/** A refusal that ends the request with a status and a JSON `{ error }` body. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code);
  }
}

type Route =
  | { kind: "agent-tokens"; canvasId: string }
  | { kind: "agent-token"; canvasId: string; tokenId: string }
  | { kind: "agent-token-rotate"; canvasId: string; tokenId: string }
  | { kind: "agent-token-rename"; canvasId: string; tokenId: string }
  | { kind: "list-members"; canvasId: string }
  | { kind: "team-tokens"; canvasId: string }
  | { kind: "invite"; canvasId: string; email: string }
  | { kind: "invite-email"; canvasId: string; email: string }
  | { kind: "member"; canvasId: string; subject: string };

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw new ApiError(400, "invalid-path");
  }
}

/** Matches the agent token routes. A malformed id there reads `invalid-body`, as the spec says. */
function matchAgentTokenRoute(
  method: string,
  rawCanvasId: string | undefined,
  rawTokenId: string | undefined,
  action: string | undefined,
): Route | null {
  const list = rawTokenId === undefined && action === undefined && (method === "GET" || method === "POST");
  const revoke = rawTokenId !== undefined && action === undefined && method === "DELETE";
  // Rotate gives a token a new secret, and regenerates an expired one (ADR-0211).
  const rotate = rawTokenId !== undefined && action === "rotate" && method === "POST";
  // Rename changes only the name (ADR-0215).
  const rename = rawTokenId !== undefined && action === undefined && method === "PATCH";
  if (!list && !revoke && !rotate && !rename) return null;
  const canvasId = decode(rawCanvasId ?? "");
  if (!CANVAS_ID_PATTERN.test(canvasId)) throw new ApiError(400, "invalid-body");
  if (list) return { kind: "agent-tokens", canvasId };
  const tokenId = decode(rawTokenId ?? "");
  if (!UUID_PATTERN.test(tokenId)) throw new ApiError(400, "invalid-body");
  const kind = rotate ? "agent-token-rotate" : rename ? "agent-token-rename" : "agent-token";
  return { kind, canvasId, tokenId: tokenId.toLowerCase() };
}

/** Matches the path against the sharing and agent token routes. Returns null for any other path. */
function matchRoute(method: string, path: string): Route | null {
  const parts = path.split("/").slice(1);
  if (parts.length < 5 || parts[0] !== "api" || parts[1] !== "v1" || parts[2] !== "canvases") {
    return null;
  }
  const [, , , rawCanvasId, collection, rawTarget, ...rest] = parts;
  if (collection === "agent-tokens" && rest.length <= 1) {
    return matchAgentTokenRoute(method, rawCanvasId, rawTarget, rest[0]);
  }
  // Sends the invite email again (ADR-0232).
  const resend = collection === "invites" && rawTarget !== undefined && rest.length === 1 && rest[0] === "email";
  if (rest.length > 0 && !resend) return null;
  let kind: Route["kind"];
  if (resend) {
    if (method !== "POST") return null;
    kind = "invite-email";
  } else if (collection === "members" && rawTarget === undefined && method === "GET") {
    kind = "list-members";
  } else if (collection === "team-tokens" && rawTarget === undefined && method === "GET") {
    kind = "team-tokens";
  } else if (
    collection === "invites" &&
    rawTarget !== undefined &&
    (method === "PUT" || method === "DELETE")
  ) {
    kind = "invite";
  } else if (collection === "members" && rawTarget !== undefined && method === "DELETE") {
    kind = "member";
  } else {
    return null;
  }

  const canvasId = decode(rawCanvasId ?? "");
  if (!CANVAS_ID_PATTERN.test(canvasId)) throw new ApiError(400, "invalid-canvas-id");
  if (kind === "list-members" || kind === "team-tokens") return { kind, canvasId };
  const target = decode(rawTarget ?? "");
  if (kind === "invite" || kind === "invite-email") {
    // Lower case first: a few characters, such as U+0130, grow (ADR-0099).
    const email = target.toLowerCase();
    // The spec and the database count code points (ADR-0124).
    if (Array.from(email).length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
      throw new ApiError(400, "invalid-email");
    }
    return { kind, canvasId, email };
  }
  if (target.length === 0 || Array.from(target).length > MAX_SUBJECT_LENGTH) {
    throw new ApiError(400, "invalid-subject");
  }
  return { kind, canvasId, subject: target };
}

/** Reads a JSON body of at most `maxBytes`. Stops reading at the first byte over the cap. */
export async function readJsonBody(request: IncomingMessage, maxBytes = MAX_BODY_BYTES): Promise<unknown> {
  const contentType = (request.headers["content-type"] ?? "").split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json") throw new ApiError(400, "invalid-content-type");
  const declared = Number(request.headers["content-length"]);
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new ApiError(400, "body-too-large");
  }
  const chunks: Buffer[] = [];
  let size = 0;
  // A break must not destroy the request, or the client never gets the answer (ADR-0159).
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > maxBytes) throw new ApiError(400, "body-too-large");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    throw new ApiError(400, "invalid-json");
  }
}

/** True when the email is the caller's own verified address, in any letter case. */
function isOwnEmail(verified: VerifiedToken, email: string): boolean {
  return verified.emailVerified && verified.email?.toLowerCase() === email.toLowerCase();
}

/** Reads the optional `account` of an invite body: the team state of a new account (ADR-0231). */
function parseAccount(body: Record<string, unknown>): AccountChoice | undefined {
  if (!("account" in body)) return undefined;
  if (body.account !== "guest" && body.account !== "member") throw new ApiError(400, "invalid-account");
  return body.account;
}

function parseInviteBody(body: unknown): { role: InviteRole; account?: AccountChoice } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ApiError(400, "invalid-body");
  }
  const fields = body as Record<string, unknown>;
  const keys = Object.keys(fields);
  const role = fields.role;
  if (!keys.includes("role") || !keys.every((key) => key === "role" || key === "account")) {
    throw new ApiError(400, "invalid-role");
  }
  if (role !== "editor" && role !== "viewer") throw new ApiError(400, "invalid-role");
  const account = parseAccount(fields);
  return account === undefined ? { role } : { role, account };
}

/** Reads the body of a resend: empty, or `{ "account": ... }` (ADR-0232). */
function parseResendBody(body: unknown): AccountChoice | undefined {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ApiError(400, "invalid-body");
  const fields = body as Record<string, unknown>;
  if (!Object.keys(fields).every((key) => key === "account")) throw new ApiError(400, "invalid-body");
  return parseAccount(fields);
}

/** The expiry fields of a token issue body (ADR-0197). The store checks their ranges and that only one is set. */
export interface ExpiryFields {
  expiresInHours?: number;
  expiresIn?: string;
  expiresInDays?: number;
}

/** Checks the type of each expiry field that a token issue body holds. */
export function expiryShapeValid(fields: Record<string, unknown>): boolean {
  return (
    (!("expiresInHours" in fields) || typeof fields.expiresInHours === "number") &&
    (!("expiresIn" in fields) || typeof fields.expiresIn === "string") &&
    (!("expiresInDays" in fields) || typeof fields.expiresInDays === "number")
  );
}

/** Copies the expiry fields of a checked body for the store. */
export function expiryFields(fields: Record<string, unknown>): ExpiryFields {
  const result: ExpiryFields = {};
  if (typeof fields.expiresInHours === "number") result.expiresInHours = fields.expiresInHours;
  if (typeof fields.expiresIn === "string") result.expiresIn = fields.expiresIn;
  if (typeof fields.expiresInDays === "number") result.expiresInDays = fields.expiresInDays;
  return result;
}

interface AgentTokenRequest {
  name: string;
  role: AgentTokenRole;
  expiresInHours?: number;
  expiresIn?: string;
  expiresInDays?: number;
}

/** Checks the shape of a create body. The store checks the limits of each field. */
function parseAgentTokenRequest(body: unknown): AgentTokenRequest {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ApiError(400, "invalid-body");
  }
  const fields = body as Record<string, unknown>;
  const { name, role } = fields;
  const valid =
    Object.keys(fields).every((key) => AGENT_TOKEN_FIELDS.includes(key)) &&
    typeof name === "string" &&
    (role === "editor" || role === "viewer") &&
    expiryShapeValid(fields);
  if (!valid) throw new ApiError(400, "invalid-body");
  return { name, role, ...expiryFields(fields) };
}

/** The public form of a token record, with ISO times, and its status in a list (ADR-0211). */
function agentTokenBody(token: AgentToken & { status?: AgentTokenStatus }): Record<string, string> {
  return {
    id: token.id,
    name: token.name,
    role: token.role,
    createdBy: token.createdBy,
    createdAt: token.createdAt.toISOString(),
    expiresAt: token.expiresAt.toISOString(),
    status: token.status ?? "active",
  };
}

/** Reads a rotate body: an object with at most one expiry field (ADR-0211). The store checks the range. */
/** Reads a rename body: `{ name }` and nothing else. The store checks the name itself (ADR-0215). */
export async function readRenameBody(request: IncomingMessage): Promise<string> {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, "invalid-body");
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ApiError(400, "invalid-body");
  const fields = body as Record<string, unknown>;
  const keys = Object.keys(fields);
  if (keys.length !== 1 || keys[0] !== "name" || typeof fields.name !== "string") throw new ApiError(400, "invalid-body");
  return fields.name;
}

export async function readRotateBody(request: IncomingMessage): Promise<ExpiryFields> {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, "invalid-body");
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ApiError(400, "invalid-body");
  const fields = body as Record<string, unknown>;
  const known = Object.keys(fields).every((key) => EXPIRY_KEYS.includes(key));
  if (!known || !expiryShapeValid(fields)) throw new ApiError(400, "invalid-body");
  return expiryFields(fields);
}

export function bearerToken(request: IncomingMessage): string {
  const match = /^Bearer +(\S+)\s*$/i.exec(request.headers.authorization ?? "");
  return match?.[1] ?? "";
}

/** Serves the sharing and agent token API under `/api` (ADR-0015, ADR-0019). */
export function createApiHandler(options: ApiHandlerOptions): RequestHandler {
  const { accessStore, agentTokens, resolveCaller, allowedOrigins, closeConnections, onAgentRenamed, log } =
    options;

  function send(
    response: ServerResponse,
    status: number,
    body: unknown,
    headers: Record<string, string>,
  ): void {
    if (body === undefined) {
      response.writeHead(status, headers);
      response.end();
      return;
    }
    response.writeHead(status, { ...headers, "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  }

  async function authenticate(request: IncomingMessage, canvasId: string): Promise<Caller> {
    try {
      return await resolveCaller(bearerToken(request), canvasId);
    } catch (error) {
      // A store failure ends as a 500 in the request handler.
      if (!(error instanceof InvalidTokenError)) throw error;
      // Never log the token.
      log({ event: "rejected", reason: "invalid-token" });
      throw new ApiError(401, "invalid-token");
    }
  }

  async function callerRole(canvasId: string, subject: string): Promise<Role> {
    if (!(await accessStore.canvasExists(canvasId))) throw new ApiError(404, "canvas-not-found");
    // listAccess reads only: an API call never claims a canvas or accepts an invite.
    const access = await accessStore.listAccess(canvasId);
    const role = access.members.find((member) => member.subject === subject)?.role;
    if (!role) throw new ApiError(403, "not-member");
    return role;
  }

  /** The team state of each subject, or a lookup that answers null when the server can't tell. */
  async function teamStates(): Promise<(subject: string) => "guest" | "member" | null> {
    const directory = options.invites?.directory;
    if (!directory) return () => null;
    try {
      const people = new Map((await directory.list()).map((p) => [p.id, p.role]));
      return (subject) => {
        const teamRole = people.get(subject);
        if (teamRole === undefined) return null;
        return teamRole === "guest" ? "guest" : "member";
      };
    } catch {
      log({ event: "invite-directory-error" });
      return () => null;
    }
  }

  /**
   * Refuses a request for a new team member from anyone but a team Owner or Admin (ADR-0231).
   * Agents create guests only. A server with no team directory creates no account, so it ignores the choice.
   */
  async function checkAccountChoice(caller: Caller, account: AccountChoice | undefined): Promise<void> {
    if (account !== "member") return;
    if (caller.kind === "agent") throw new ApiError(403, "member-needs-team-admin");
    const directory = options.invites?.directory;
    if (!directory) return;
    let teamRole;
    try {
      teamRole = (await directory.get(caller.subject))?.role;
    } catch {
      throw new ApiError(502, "directory-error");
    }
    if (teamRole !== "owner" && teamRole !== "admin") throw new ApiError(403, "member-needs-team-admin");
  }

  /** Runs the delivery of one stored invite. */
  async function deliver(
    caller: Caller,
    canvasId: string,
    email: string,
    inviteRole: InviteRole,
    account: AccountChoice | undefined,
  ) {
    if (!options.invites) return { account: "unknown", team: null, mail: "off", reason: "team-off" } as const;
    const inviter: Inviter =
      caller.kind === "agent" ? { kind: "agent", name: caller.name } : { kind: "human", subject: caller.subject };
    return deliverInvite(options.invites, {
      canvasId,
      email,
      role: inviteRole,
      inviter,
      ...(account !== undefined ? { account } : {}),
    });
  }

  /** The owner routes for agent tokens. OIDC owner only (ADR-0019). */
  async function handleAgentTokens(
    request: IncomingMessage,
    route: Extract<Route, { kind: "agent-tokens" | "agent-token" | "agent-token-rotate" | "agent-token-rename" }>,
    caller: Caller,
  ): Promise<{ status: number; body?: unknown }> {
    if (caller.kind === "agent") throw new ApiError(403, "human-only");
    const role = await callerRole(route.canvasId, caller.subject);
    if (role !== "owner") throw new ApiError(403, "not-owner");
    const { canvasId } = route;

    if (route.kind === "agent-token-rotate") {
      const expiry = await readRotateBody(request);
      let renewed;
      try {
        renewed = await agentTokens.renew(route.tokenId, expiry, canvasId);
      } catch (error) {
        if (!(error instanceof AgentTokenError)) throw error;
        throw error.reason === "token-limit" ? new ApiError(409, "token-limit") : new ApiError(400, "invalid-body");
      }
      if (!renewed) throw new ApiError(404, "token-not-found");
      // The old secret has stopped, so its open connections close. The secret leaves only in this body.
      closeConnections(canvasId, agentSubject(route.tokenId));
      return { status: 200, body: { ...agentTokenBody(renewed.token), token: renewed.secret } };
    }

    if (route.kind === "agent-token-rename") {
      const name = await readRenameBody(request);
      let renamed;
      try {
        renamed = await agentTokens.rename(route.tokenId, name, canvasId);
      } catch (error) {
        if (!(error instanceof AgentTokenError)) throw error;
        throw new ApiError(400, "invalid-body");
      }
      if (!renamed) throw new ApiError(404, "token-not-found");
      // The secret stays, so the body holds none. Each board shows the new name (ADR-0215).
      await onAgentRenamed?.(route.tokenId, renamed.name, renamed.canvases);
      return { status: 200, body: agentTokenBody(renamed) };
    }

    if (route.kind === "agent-token") {
      if (!(await agentTokens.revoke(canvasId, route.tokenId))) {
        throw new ApiError(404, "token-not-found");
      }
      // The store has logged the revocation by token id.
      closeConnections(canvasId, agentSubject(route.tokenId));
      return { status: 204 };
    }

    if (request.method === "GET") {
      return { status: 200, body: (await agentTokens.list(canvasId)).map(agentTokenBody) };
    }

    let body: unknown;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      // The spec names only `invalid-body` and `body-too-large` for this route.
      if (error instanceof ApiError && error.code !== "body-too-large") {
        throw new ApiError(400, "invalid-body");
      }
      throw error;
    }
    const input = parseAgentTokenRequest(body);
    try {
      const { token, secret } = await agentTokens.issue({
        canvasId,
        ...input,
        createdBy: caller.subject,
      });
      // The store has logged the issue by token id. The secret leaves only in this body.
      return { status: 201, body: { ...agentTokenBody(token), token: secret } };
    } catch (error) {
      if (!(error instanceof AgentTokenError)) throw error;
      switch (error.reason) {
        case "token-limit":
          throw new ApiError(409, "token-limit");
        case "invalid-input":
          throw new ApiError(400, "invalid-body");
        case "canvas-not-found":
          throw new ApiError(404, "canvas-not-found");
      }
    }
  }

  async function handle(
    request: IncomingMessage,
    route: Route,
  ): Promise<{ status: number; body?: unknown }> {
    const caller = await authenticate(request, route.canvasId);
    if (!options.callLimiter.take(caller.subject, request.method !== "GET")) {
      throw new ApiError(429, "rate-limited");
    }
    if (
      route.kind === "agent-tokens" ||
      route.kind === "agent-token" ||
      route.kind === "agent-token-rotate" ||
      route.kind === "agent-token-rename"
    ) {
      return handleAgentTokens(request, route, caller);
    }
    if (route.kind === "team-tokens" && caller.kind === "agent") throw new ApiError(403, "human-only");
    const actor = caller.subject;
    const { canvasId } = route;
    // An agent subject holds no member row, so the sharing routes refuse it as `not-member`. An
    // agent invites with its token role, as a person editor does (ADR-0232).
    const agentInvites =
      caller.kind === "agent" &&
      ((route.kind === "invite" && request.method === "PUT") || route.kind === "invite-email");
    let role: Role;
    if (agentInvites) {
      if (!(await accessStore.canvasExists(canvasId))) throw new ApiError(404, "canvas-not-found");
      role = caller.role;
    } else {
      role = await callerRole(canvasId, actor);
    }

    if (route.kind === "team-tokens") {
      // Any member reads the team tokens that work on the board. Only the team page changes them (ADR-0195).
      const tokens = (await agentTokens.listAll()).filter(
        (token) => token.scope === "team" && token.canvases.includes(canvasId),
      );
      return {
        status: 200,
        body: {
          tokens: tokens.map((token) => ({
            id: token.id,
            name: token.name,
            role: token.role,
            createdAt: token.createdAt.toISOString(),
            expiresAt: token.expiresAt.toISOString(),
            status: token.status,
          })),
        },
      };
    }

    if (route.kind === "list-members") {
      const access = await accessStore.listAccess(canvasId);
      const teamOf = await teamStates();
      return {
        status: 200,
        body: {
          canvasId,
          role,
          members: access.members.map((m) => ({
            subject: m.subject,
            email: m.email,
            role: m.role,
            team: teamOf(m.subject),
          })),
          invites: access.invites.map((i) => ({
            email: i.email,
            role: i.role,
            invitedAt: i.invitedAt.toISOString(),
          })),
        },
      };
    }

    // Editors invite new people and send the email again. Every other change is the owner's (ADR-0170).
    const invitePut = (route.kind === "invite" && request.method === "PUT") || route.kind === "invite-email";
    if (invitePut && role === "viewer") throw new ApiError(403, "not-editor");
    if (!invitePut && role !== "owner") throw new ApiError(403, "not-owner");

    if (route.kind === "member") {
      const outcome = await accessStore.removeMember(canvasId, route.subject);
      if (outcome === "not-found") throw new ApiError(404, "member-not-found");
      if (outcome === "is-owner") throw new ApiError(409, "is-owner");
      log({ event: "member-removed", canvasId, actor });
      closeConnections(canvasId, route.subject);
      return { status: 204 };
    }

    if (request.method === "DELETE") {
      if (!(await accessStore.deleteInvite(canvasId, route.email))) {
        throw new ApiError(404, "invite-not-found");
      }
      log({ event: "invite-removed", canvasId, actor });
      return { status: 204 };
    }

    if (route.kind === "invite-email") {
      const account = parseResendBody(await readJsonBody(request));
      await checkAccountChoice(caller, account);
      const access = await accessStore.listAccess(canvasId);
      const waiting = access.invites.find((i) => i.email === route.email);
      if (!waiting) throw new ApiError(404, "invite-not-found");
      const delivery = await deliver(caller, canvasId, route.email, waiting.role, account);
      return { status: 200, body: { delivery } };
    }

    const { role: inviteRole, account } = parseInviteBody(await readJsonBody(request));
    await checkAccountChoice(caller, account);
    // The owner's member row may hold no email yet (ADR-0085).
    if (role === "owner" && caller.kind === "human" && isOwnEmail(caller.verified, route.email)) {
      throw new ApiError(409, "is-owner");
    }
    // An editor's invite never changes a member or an invite (ADR-0170).
    const result = await accessStore.putInvite(canvasId, route.email, inviteRole, actor, {
      onlyNew: role !== "owner",
    });
    switch (result.outcome) {
      case "not-found":
        throw new ApiError(404, "canvas-not-found");
      case "is-owner":
        throw new ApiError(409, "is-owner");
      case "already-shared":
        throw new ApiError(409, "already-shared");
      case "unchanged":
        // The member holds the role already, so no connection needs to meet a new one (ADR-0084).
        return {
          status: 200,
          body: { kind: "member", subject: result.subject, email: route.email, role: inviteRole },
        };
      case "role-changed":
        log({ event: "role-changed", canvasId, actor });
        // The Yjs connections reconnect with the new role. Event streams stay open (ADR-0084).
        closeConnections(canvasId, result.subject, "role-changed");
        return {
          status: 200,
          body: { kind: "member", subject: result.subject, email: route.email, role: inviteRole },
        };
      case "invited": {
        log({ event: "invite-added", canvasId, actor });
        const access = await accessStore.listAccess(canvasId);
        const invite = access.invites.find((i) => i.email === route.email);
        // The row stands before any mail, so a failed email leaves a usable invite (ADR-0232).
        const delivery = await deliver(caller, canvasId, route.email, inviteRole, account);
        return {
          status: 200,
          body: {
            kind: "invite",
            email: route.email,
            role: inviteRole,
            invitedAt: (invite?.invitedAt ?? new Date()).toISOString(),
            delivery,
          },
        };
      }
    }
  }

  return async (request, response) => {
    const path = (request.url ?? "").split("?")[0] ?? "";
    if (path !== "/api" && !path.startsWith("/api/")) return false;

    const origin = request.headers.origin;
    if (!options.isAllowedOrigin(origin, allowedOrigins)) {
      // Never log the header value: a foreign page chose it.
      log({ event: "rejected", reason: "origin" });
      send(response, 403, { error: "origin" }, {});
      return true;
    }
    const cors: Record<string, string> =
      origin === undefined ? {} : { "Access-Control-Allow-Origin": origin, Vary: "Origin" };

    if (request.method === "OPTIONS") {
      send(response, 204, undefined, { ...cors, ...PREFLIGHT_HEADERS });
      return true;
    }

    try {
      const route = matchRoute(request.method ?? "", path);
      if (!route) throw new ApiError(404, "not-found");
      const { status, body } = await handle(request, route);
      send(response, status, body, cors);
    } catch (error) {
      if (error instanceof ApiError) {
        const answer = { error: error.code };
        if (error.code === "body-too-large") await refuseUpload(request, response, error.status, answer, cors);
        else send(response, error.status, answer, cors);
      } else {
        // The store has logged the storage-error code.
        log({ event: "api-error" });
        send(response, 500, { error: "server-error" }, cors);
      }
    }
    return true;
  };
}
