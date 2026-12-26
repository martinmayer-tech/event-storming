import type { IncomingMessage, ServerResponse } from "node:http";
import type { AccessStore } from "./access";
import { AGENT_TOKEN_PATTERN, type AgentTokenStore } from "./agentTokens";
import { agentSubject, ApiError, bearerToken, EMAIL_PATTERN, PREFLIGHT_HEADERS, readJsonBody, UUID_PATTERN } from "./api";
import { InvalidTokenError, type TokenVerifier } from "./auth";
import type { CloseCause, Logger, RequestHandler } from "./index";
import type { CallLimiter } from "./rateLimit";

/** The team role of a person (ADR-0169). Every enabled person without a team realm role is a Member. */
export type TeamRole = "owner" | "admin" | "member";

/** The Keycloak realm role behind each team role above Member. */
export const TEAM_REALM_ROLES = { owner: "team-owner", admin: "team-admin" } as const;

/** A person in the team, as the team API shows them. */
export interface Person {
  /** The Keycloak user id, which is also the subject of their tokens. */
  id: string;
  username: string;
  email: string | null;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  /** False once someone removed the person. */
  enabled: boolean;
  role: TeamRole;
}

export interface NewPerson {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface PersonPatch {
  email?: string;
  firstName?: string;
  lastName?: string;
}

/** What Keycloak asks a person to do through the email it sends. */
export type SetupAction = "VERIFY_EMAIL" | "UPDATE_PASSWORD";

/** Signals a user name or email that another person holds. Nothing changed. */
export class PersonExistsError extends Error {
  constructor() {
    super("person exists");
    this.name = "PersonExistsError";
  }
}

/** Signals an answer from the directory that the team API can't use. The message holds no secret. */
export class TeamDirectoryError extends Error {
  constructor(detail: string) {
    super(`team directory: ${detail}`);
    this.name = "TeamDirectoryError";
  }
}

/** The people of the team and their team roles. Keycloak holds them (ADR-0169). */
export interface TeamDirectory {
  /** Every person, enabled or not. Never a service account. */
  list: () => Promise<Person[]>;
  /** Null for an unknown id or a service account. */
  get: (id: string) => Promise<Person | null>;
  /** Creates an enabled person with an unverified email and returns their id. */
  create: (input: NewPerson) => Promise<string>;
  /** A changed email turns unverified. */
  update: (id: string, patch: PersonPatch) => Promise<void>;
  setRole: (id: string, role: TeamRole) => Promise<void>;
  setEnabled: (id: string, enabled: boolean) => Promise<void>;
  /** Ends every sign-in session of the person. */
  endSessions: (id: string) => Promise<void>;
  /** Returns false when Keycloak could not send the email. */
  sendSetupEmail: (id: string, actions: SetupAction[]) => Promise<boolean>;
  /** Sends the email that confirms a changed address (0000158, ADR-0173). Returns false when it did not send. */
  sendVerifyEmail: (id: string) => Promise<boolean>;
  /** Deletes the account, so the person comes back only through a new invitation (0000159). */
  delete: (id: string) => Promise<void>;
}

/**
 * True when a person with `actor` may change or remove a person with `target`. Each role manages
 * only the roles below it, so no Owner manages another Owner (0000159, ADR-0174).
 */
export function mayManage(actor: TeamRole, target: TeamRole): boolean {
  if (actor === "owner") return target !== "owner";
  return actor === "admin" && target === "member";
}

/** True when a person with `actor` may give `role` to someone. Owners add Owners, and Admins give Member only. */
export function mayGrant(actor: TeamRole, role: TeamRole): boolean {
  if (actor === "owner") return true;
  return actor === "admin" && role === "member";
}

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{0,63}$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_NAME_LENGTH = 64;
const CONTROL = /\p{Cc}/u;
const CREATE_FIELDS: readonly string[] = ["username", "email", "firstName", "lastName", "role"];
const PATCH_FIELDS: readonly string[] = ["email", "firstName", "lastName", "role"];
const ROLES: readonly string[] = ["owner", "admin", "member"];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseName(value: unknown): string {
  if (typeof value !== "string") throw new ApiError(400, "invalid-name");
  const name = value.trim();
  if (name.length === 0 || Array.from(name).length > MAX_NAME_LENGTH || CONTROL.test(name)) {
    throw new ApiError(400, "invalid-name");
  }
  return name;
}

function parseEmail(value: unknown): string {
  if (typeof value !== "string") throw new ApiError(400, "invalid-email");
  // Lower case first: a few characters, such as U+0130, grow (ADR-0099).
  const email = value.trim().toLowerCase();
  if (Array.from(email).length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    throw new ApiError(400, "invalid-email");
  }
  return email;
}

function parseRole(value: unknown): TeamRole {
  if (typeof value !== "string" || !ROLES.includes(value)) throw new ApiError(400, "invalid-role");
  return value as TeamRole;
}

function parseNewPerson(body: unknown): NewPerson & { role: TeamRole } {
  if (!isObject(body) || !Object.keys(body).every((key) => CREATE_FIELDS.includes(key))) {
    throw new ApiError(400, "invalid-body");
  }
  const { username } = body;
  if (typeof username !== "string" || !USERNAME_PATTERN.test(username)) {
    throw new ApiError(400, "invalid-username");
  }
  return {
    username,
    email: parseEmail(body.email),
    firstName: parseName(body.firstName),
    lastName: parseName(body.lastName),
    role: body.role === undefined ? "member" : parseRole(body.role),
  };
}

function parsePatch(body: unknown): PersonPatch & { role?: TeamRole } {
  const keys = isObject(body) ? Object.keys(body) : [];
  if (!isObject(body) || keys.length === 0 || !keys.every((key) => PATCH_FIELDS.includes(key))) {
    throw new ApiError(400, "invalid-body");
  }
  return {
    ...("email" in body ? { email: parseEmail(body.email) } : {}),
    ...("firstName" in body ? { firstName: parseName(body.firstName) } : {}),
    ...("lastName" in body ? { lastName: parseName(body.lastName) } : {}),
    ...("role" in body ? { role: parseRole(body.role) } : {}),
  };
}

/** The inheritor's id, or null when the body names none (0000159). */
function parseInheritor(body: unknown): string | null {
  if (isObject(body) && Object.keys(body).length === 0) return null;
  if (!isObject(body) || Object.keys(body).length !== 1 || typeof body.inheritor !== "string") {
    throw new ApiError(400, "invalid-body");
  }
  if (!UUID_PATTERN.test(body.inheritor)) throw new ApiError(400, "invalid-inheritor");
  return body.inheritor.toLowerCase();
}

type Route =
  | { kind: "me" }
  | { kind: "people" }
  | { kind: "person"; id: string }
  | { kind: "action"; id: string; action: "remove" | "setup-email" };

// Nobody restores a removed person (0000159). They come back through a new invitation.
const ACTIONS: readonly string[] = ["remove", "setup-email"];

/** Matches a path under `/api/v1/team`. Returns null for any other path or method. */
function matchRoute(method: string, path: string): Route | null {
  const parts = path.split("/").slice(1);
  if (parts[0] !== "api" || parts[1] !== "v1" || parts[2] !== "team") return null;
  const [, , , collection, rawId, action, ...rest] = parts;
  if (rest.length > 0) return null;
  if (collection === "me" && rawId === undefined && method === "GET") return { kind: "me" };
  if (collection !== "people") return null;
  if (rawId === undefined) return method === "GET" || method === "POST" ? { kind: "people" } : null;
  const known = action === undefined ? method === "PATCH" : method === "POST" && ACTIONS.includes(action);
  if (!known) return null;
  if (!UUID_PATTERN.test(rawId)) throw new ApiError(400, "invalid-person-id");
  const id = rawId.toLowerCase();
  return action === undefined
    ? { kind: "person", id }
    : { kind: "action", id, action: action as "remove" | "setup-email" };
}

export interface TeamHandlerOptions {
  /** Null when the server has no client secret for Keycloak. The routes then answer 503. */
  directory: TeamDirectory | null;
  verifier: TokenVerifier;
  callLimiter: CallLimiter;
  accessStore: AccessStore;
  agentTokens: AgentTokenStore;
  allowedOrigins: readonly string[];
  isAllowedOrigin: (origin: string | undefined, allowed: readonly string[]) => boolean;
  closeConnections: (canvasId: string, subject: string, cause?: CloseCause) => number;
  /** Refuses the person's tokens until they expire, or lets them in again. */
  blockSubject: (subject: string, blocked: boolean) => void;
  log: Logger;
}

/** The public form of a person. */
function personBody(person: Person): Person {
  return { ...person };
}

/** Serves the team API under `/api/v1/team` (ADR-0169). */
export function createTeamHandler(options: TeamHandlerOptions): RequestHandler {
  const { directory, verifier, accessStore, agentTokens, closeConnections, log } = options;

  function send(response: ServerResponse, status: number, body: unknown, headers: Record<string, string>): void {
    if (body === undefined) {
      response.writeHead(status, headers);
      response.end();
      return;
    }
    response.writeHead(status, { ...headers, "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  }

  async function callerOf(request: IncomingMessage, team: TeamDirectory): Promise<Person> {
    const token = bearerToken(request);
    if (AGENT_TOKEN_PATTERN.test(token)) throw new ApiError(403, "human-only");
    let subject: string;
    try {
      subject = (await verifier.verify(token)).subject;
    } catch (error) {
      if (!(error instanceof InvalidTokenError)) log({ event: "auth-error" });
      log({ event: "rejected", reason: "invalid-token" });
      throw new ApiError(401, "invalid-token");
    }
    const caller = await team.get(subject);
    // A removed person keeps a valid token for a few minutes, so the enabled check matters.
    if (!caller?.enabled) throw new ApiError(403, "not-in-team");
    return caller;
  }

  async function person(team: TeamDirectory, id: string): Promise<Person> {
    const found = await team.get(id);
    if (!found) throw new ApiError(404, "person-not-found");
    return found;
  }

  /** True when the person may take over boards: a confirmed, enabled Owner or Admin (0000159). */
  function mayInherit(heir: Person | null, target: Person): heir is Person {
    return !!heir && heir.id !== target.id && heir.enabled && heir.emailVerified && heir.role !== "member";
  }

  /**
   * Hands the person's boards over, closes every way in, and deletes the account (REQ-001 AC-3,
   * 0000159). A person who owns no boards needs no inheritor.
   */
  async function remove(team: TeamDirectory, actor: Person, target: Person, inheritorId: string | null) {
    if (target.id === actor.id) throw new ApiError(409, "self");
    if (!mayManage(actor.role, target.role)) throw new ApiError(403, "not-allowed");
    const inheritor = inheritorId === null ? null : await team.get(inheritorId);
    if (inheritorId !== null && !mayInherit(inheritor, target)) throw new ApiError(400, "invalid-inheritor");

    // Close every way in first, so the person can't make a board after the count.
    options.blockSubject(target.id, true);
    await team.setEnabled(target.id, false);
    await team.endSessions(target.id);
    if (!inheritor && (await accessStore.ownedBoards(target.id)) > 0) {
      await team.setEnabled(target.id, true);
      options.blockSubject(target.id, false);
      throw new ApiError(409, "inheritor-needed");
    }
    const handed = await accessStore.handOver(
      target.id,
      inheritor ? { subject: inheritor.id, email: inheritor.email } : null,
    );
    const revoked = await agentTokens.revokeCreatedBy(target.id);
    for (const canvasId of handed.owned) {
      closeConnections(canvasId, target.id);
      if (inheritor) closeConnections(canvasId, inheritor.id, "role-changed");
    }
    for (const canvasId of handed.left) closeConnections(canvasId, target.id);
    for (const token of revoked) closeConnections(token.canvasId, agentSubject(token.tokenId));
    log({
      event: "person-removed",
      actor: actor.id,
      target: target.id,
      inheritor: inheritor?.id ?? null,
      boards: handed.owned.length,
      tokens: revoked.length,
    });
    await team.delete(target.id);
    return { boards: handed.owned.length };
  }

  async function handle(
    request: IncomingMessage,
    route: Route,
    team: TeamDirectory,
  ): Promise<{ status: number; body?: unknown }> {
    const actor = await callerOf(request, team);
    if (!options.callLimiter.take(actor.id, request.method !== "GET")) throw new ApiError(429, "rate-limited");
    if (route.kind === "me") return { status: 200, body: personBody(actor) };
    // Members see nobody else's name or email.
    if (actor.role === "member") throw new ApiError(403, "not-allowed");

    if (route.kind === "people" && request.method === "GET") {
      // Each row says how many boards the person owns, so the page asks for an inheritor only when needed.
      const people = await team.list();
      const boards = await Promise.all(people.map((p) => accessStore.ownedBoards(p.id)));
      return { status: 200, body: { people: people.map((p, i) => ({ ...personBody(p), boards: boards[i] ?? 0 })) } };
    }

    if (route.kind === "people") {
      const input = parseNewPerson(await readJsonBody(request));
      if (!mayGrant(actor.role, input.role)) throw new ApiError(403, "not-allowed");
      let id: string;
      try {
        id = await team.create(input);
      } catch (error) {
        if (error instanceof PersonExistsError) throw new ApiError(409, "person-exists");
        throw error;
      }
      if (input.role !== "member") await team.setRole(id, input.role);
      const mailSent = await team.sendSetupEmail(id, ["VERIFY_EMAIL", "UPDATE_PASSWORD"]);
      log({ event: "person-added", actor: actor.id, target: id, role: input.role, mailSent });
      return { status: 201, body: { person: personBody(await person(team, id)), mailSent } };
    }

    const target = await person(team, route.id);

    if (route.kind === "person") {
      const patch = parsePatch(await readJsonBody(request));
      // Everyone on the team page edits their own name and email, but not their own role (0000159).
      const self = target.id === actor.id;
      if (!self && !mayManage(actor.role, target.role)) throw new ApiError(403, "not-allowed");
      const newRole = patch.role !== undefined && patch.role !== target.role ? patch.role : undefined;
      if (newRole !== undefined && self) throw new ApiError(409, "self");
      if (newRole !== undefined && !mayGrant(actor.role, newRole)) throw new ApiError(403, "not-allowed");
      const fields: PersonPatch = {
        ...(patch.email !== undefined ? { email: patch.email } : {}),
        ...(patch.firstName !== undefined ? { firstName: patch.firstName } : {}),
        ...(patch.lastName !== undefined ? { lastName: patch.lastName } : {}),
      };
      const emailChanged = fields.email !== undefined && fields.email !== target.email;
      try {
        if (Object.keys(fields).length > 0) await team.update(target.id, fields);
      } catch (error) {
        if (error instanceof PersonExistsError) throw new ApiError(409, "person-exists");
        throw error;
      }
      if (newRole !== undefined) await team.setRole(target.id, newRole);
      // A new address must prove itself before invites to it open a board. Its own email asks for that,
      // so the invitation stays for new people (ADR-0173).
      const mailSent = emailChanged ? await team.sendVerifyEmail(target.id) : false;
      log({ event: "person-updated", actor: actor.id, target: target.id, roleChanged: newRole !== undefined, emailChanged });
      return { status: 200, body: { person: personBody(await person(team, target.id)), mailSent } };
    }

    if (route.action === "remove") {
      const inheritor = parseInheritor(await readJsonBody(request));
      return { status: 200, body: await remove(team, actor, target, inheritor) };
    }

    if (!mayManage(actor.role, target.role)) throw new ApiError(403, "not-allowed");

    if (!target.enabled) throw new ApiError(409, "already-removed");
    const actions: SetupAction[] = target.emailVerified ? ["UPDATE_PASSWORD"] : ["VERIFY_EMAIL", "UPDATE_PASSWORD"];
    const mailSent = await team.sendSetupEmail(target.id, actions);
    log({ event: "setup-email", actor: actor.id, target: target.id, mailSent });
    return { status: 200, body: { mailSent } };
  }

  return async (request, response) => {
    const path = (request.url ?? "").split("?")[0] ?? "";
    if (path !== "/api/v1/team" && !path.startsWith("/api/v1/team/")) return false;

    const origin = request.headers.origin;
    if (!options.isAllowedOrigin(origin, options.allowedOrigins)) {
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
      if (!directory) throw new ApiError(503, "team-unavailable");
      const { status, body } = await handle(request, route, directory);
      send(response, status, body, cors);
    } catch (error) {
      if (error instanceof ApiError) {
        send(response, error.status, { error: error.code }, cors);
      } else if (error instanceof TeamDirectoryError) {
        log({ event: "team-directory-error", detail: error.message });
        send(response, 502, { error: "directory-error" }, cors);
      } else {
        log({ event: "api-error" });
        send(response, 500, { error: "server-error" }, cors);
      }
    }
    return true;
  };
}
