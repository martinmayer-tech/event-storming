import type { BearerSource } from "./auth";
import type { ExpiryChoiceId } from "./tokenExpiry";
import type { ServerTokenStatus } from "./TokenRenewal";

/** Client for the team API (ADR-0169, src/sync-server/docs/openapi.yaml). */

/** A board guest opens only the boards shared with them, and is not on the team (ADR-0231). */
export type TeamRole = "owner" | "admin" | "member" | "guest";

/** A person in the team, as the team API shows them. */
export interface Person {
  /** The Keycloak user id, which is also the subject of their tokens. */
  id: string;
  username: string;
  email: string | null;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  /** False for an account disabled before removal deleted accounts (0000159). */
  enabled: boolean;
  role: TeamRole;
  /** How many boards the person owns. The list of people carries it (0000159). */
  boards?: number;
  /** The support request that waits for this person, if any. Owners and Admins see it (0000160). */
  pendingRequest?: PendingRequest | null;
  /** An email change that waits for its block period. The list of people carries it (0000161). */
  pendingEmail?: PendingEmail | null;
}

/** An email change that applies at `appliesAt` unless someone blocks it from the old address (0000161). */
export interface PendingEmail {
  newEmail: string;
  /** ISO 8601. The earliest time the change applies. */
  appliesAt: string;
  /** True while the change waits for the person to confirm it from the new address (ADR-0182). */
  needsConfirm?: boolean;
}

/** What a person changes about themselves on the account page. Never their role (ADR-0182). */
export interface SelfPatch {
  email?: string;
  firstName?: string;
  lastName?: string;
}

/** The answer to an account change. `mailSent` tells whether the link to the new address went out. */
export interface SelfUpdate {
  person: Person;
  pendingEmail: PendingEmail | null;
  mailSent: boolean;
}

/** What an Owner asks support to do to another Owner (0000160). */
export type SupportRequestKind = "remove-owner" | "change-owner-role";

/** The short form of a waiting support request, as a row of the people list carries it. */
export interface PendingRequest {
  id: string;
  kind: SupportRequestKind;
}

/** What an Owner sends to ask support. `role` goes with a role change, `inheritor` with a removal. */
export interface SupportRequestInput {
  kind: SupportRequestKind;
  reasons: string;
  role?: "admin" | "member";
  inheritor?: string;
}

/** A request to customer support about another Owner (0000160). */
export interface SupportRequest {
  id: string;
  kind: SupportRequestKind;
  requester: string;
  target: string;
  role: "admin" | "member" | null;
  inheritor: string | null;
  reasons: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
  decidedAt: string | null;
  note: string | null;
}

/** The answer to a support request. `mailSent` tells whether the email to support went out. */
export interface SupportRequestChange {
  request: SupportRequest;
  mailSent: boolean;
}

/** The shortest and longest reasons support accepts, counted after trimming (0000160). */
export const REASONS_MIN = 10;
export const REASONS_MAX = 2000;

export interface NewPerson {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: TeamRole;
}

export interface PersonPatch {
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: TeamRole;
}

/** The answer to an add or an edit. `mailSent` tells whether Keycloak sent the set-up email. */
export interface PersonChange {
  person: Person;
  mailSent: boolean;
}

/**
 * The answer to an edit. With `pendingEmail` the server answered 202: the email change waits, and
 * `mailSent` tells whether the message to the old address went out (0000161).
 */
export interface PersonUpdate extends PersonChange {
  pendingEmail?: PendingEmail;
}

export interface TeamApi {
  /** The caller, with their own pending email change, if any (ADR-0182). */
  me(): Promise<Person>;
  /** Changes the caller's own name and email. A new email waits for its confirmation (ADR-0182). */
  updateMe(patch: SelfPatch): Promise<SelfUpdate>;
  list(): Promise<Person[]>;
  create(input: NewPerson): Promise<PersonChange>;
  update(id: string, patch: PersonPatch): Promise<PersonUpdate>;
  /**
   * Removes the person and deletes their account. `boards` counts the boards the inheritor took
   * over. A person with no boards needs no inheritor (0000159).
   */
  remove(id: string, inheritor: string | null): Promise<{ boards: number }>;
  /** Returns false when Keycloak could not send the email. */
  sendSetupEmail(id: string): Promise<boolean>;
  /** Asks support to remove another Owner or change their role (0000160). */
  requestSupport(id: string, input: SupportRequestInput): Promise<SupportRequestChange>;
  /** Withdraws a waiting support request. Only the person who asked may. */
  withdrawRequest(requestId: string): Promise<void>;
}

/** A board an agent token works on, with its name (ADR-0194). */
export interface AgentTokenBoard {
  canvasId: string;
  name: string;
}

/**
 * An active agent token of the server, as the team list shows it (ADR-0194). A board token works on
 * one board. A team token works only on the boards it creates. The list never holds the secret.
 */
export interface TeamAgentToken {
  id: string;
  name: string;
  role: "editor" | "viewer";
  scope: "canvas" | "team";
  /** The board of a board token, or null for a team token. */
  canvasId: string | null;
  boards: AgentTokenBoard[];
  /** The person who issued the token. The name reads "Removed person" when the directory no longer knows them. */
  issuer: { id: string; name: string };
  createdAt: string;
  expiresAt: string;
  /** Active or expired. An older server sends none, and the page reads the expiry instead (ADR-0211). */
  status?: ServerTokenStatus;
}

/** The body of a team token issue. With no expiry field the server gives 7 days (ADR-0194, ADR-0197). */
export interface TeamTokenRequest {
  name: string;
  role: "editor" | "viewer";
  /** A named choice such as "7d". The form sends this. */
  expiresIn?: ExpiryChoiceId;
  /** Kept for older callers. Send at most one expiry field. */
  expiresInDays?: number;
}

/** A new team token. Only this response holds the secret `token`. */
export interface IssuedTeamToken extends TeamAgentToken {
  token: string;
}

/** The agent tokens of the team, which only Owners and Admins manage (ADR-0194). */
export interface TeamAgentTokenApi {
  /** Every active and recently expired agent token, board and team, oldest first (ADR-0211). */
  listAgentTokens(): Promise<TeamAgentToken[]>;
  issueTeamToken(request: TeamTokenRequest): Promise<IssuedTeamToken>;
  /** Revokes a board token or a team token, and closes its open connections. */
  revokeAgentToken(tokenId: string): Promise<void>;
  /** Gives a token of either scope a new secret and a new expiry, and regenerates an expired one (ADR-0211). */
  rotateAgentToken(tokenId: string, expiresIn: ExpiryChoiceId): Promise<IssuedTeamToken>;
  /** Gives a token of either scope a new name, and keeps its secret (ADR-0215). */
  renameAgentToken(tokenId: string, name: string): Promise<TeamAgentToken>;
}

export class TeamApiError extends Error {
  /**
   * @param status The HTTP status of the refusal.
   * @param code The `error` field of the response body, such as `last-owner`, when the server sent one.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The server refused the change (${status}).`);
    this.name = "TeamApiError";
  }
}

/**
 * True when a person with `actor` may change or remove a person with `target`. Each role manages
 * only the roles below it (ADR-0169, ADR-0174).
 */
export function mayManage(actor: TeamRole, target: TeamRole): boolean {
  if (actor === "owner") return target !== "owner";
  return actor === "admin" && (target === "member" || target === "guest");
}

/**
 * True when a person with `actor` may edit the name and email of a person with `target`. An Owner
 * also edits another Owner, but not their role (0000161).
 */
export function mayEdit(actor: TeamRole, target: TeamRole): boolean {
  return actor === "owner" || mayManage(actor, target);
}

/** True when `heir` may take over the boards of `target`: a confirmed, enabled Owner or Admin (0000159). */
export function mayInherit(heir: Person, target: Person): boolean {
  return heir.id !== target.id && heir.enabled && heir.emailVerified && (heir.role === "owner" || heir.role === "admin");
}

/** True when a person with `actor` may give `role` to someone. Owners add Owners, and Admins give Member or guest. */
export function mayGrant(actor: TeamRole, role: TeamRole): boolean {
  if (actor === "owner") return true;
  return actor === "admin" && (role === "member" || role === "guest");
}

/** Removed when disabled, and waiting while the email is unverified (ADR-0171). */
export function personState(person: Person): "active" | "waiting" | "removed" {
  if (!person.enabled) return "removed";
  return person.emailVerified ? "active" : "waiting";
}

async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // An empty or non-JSON body carries no code.
  }
  return undefined;
}

export function createTeamApi(
  baseUrl: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): TeamApi & TeamAgentTokenApi {
  const teamPath = `${baseUrl}/api/v1/team`;

  async function send(method: string, path: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${await getToken()}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    const response = await doFetch(`${teamPath}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new TeamApiError(response.status, await errorCode(response));
    return response;
  }

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    return (await (await send(method, path, body)).json()) as T;
  }

  const personPath = (id: string) => `/people/${encodeURIComponent(id)}`;

  return {
    me: () => call<Person>("GET", "/me"),
    async updateMe(patch) {
      const { person, pendingEmail, mailSent } = await call<SelfUpdate>("PATCH", "/me", patch);
      return { person, pendingEmail: pendingEmail ?? null, mailSent };
    },
    async list() {
      return (await call<{ people: Person[] }>("GET", "/people")).people;
    },
    async create(input) {
      const { person, mailSent } = await call<PersonChange>("POST", "/people", input);
      return { person, mailSent };
    },
    async update(id, patch) {
      const { person, mailSent, pendingEmail } = await call<PersonUpdate>("PATCH", personPath(id), patch);
      return pendingEmail ? { person, mailSent, pendingEmail } : { person, mailSent };
    },
    async remove(id, inheritor) {
      const { boards } = await call<{ boards: number }>(
        "POST",
        `${personPath(id)}/remove`,
        inheritor === null ? {} : { inheritor },
      );
      return { boards };
    },
    async sendSetupEmail(id) {
      return (await call<{ mailSent: boolean }>("POST", `${personPath(id)}/setup-email`)).mailSent;
    },
    async requestSupport(id, input) {
      const { request, mailSent } = await call<SupportRequestChange>("POST", `${personPath(id)}/support-request`, input);
      return { request, mailSent };
    },
    async withdrawRequest(requestId) {
      // The answer is a 204 with no body, so nothing is parsed.
      await send("DELETE", `/support-requests/${encodeURIComponent(requestId)}`);
    },
    async listAgentTokens() {
      return (await call<{ tokens: TeamAgentToken[] }>("GET", "/agent-tokens")).tokens;
    },
    issueTeamToken({ name, role, expiresIn, expiresInDays }) {
      const body: TeamTokenRequest = {
        name,
        role,
        ...(expiresIn === undefined ? {} : { expiresIn }),
        ...(expiresInDays === undefined ? {} : { expiresInDays }),
      };
      return call<IssuedTeamToken>("POST", "/agent-tokens", body);
    },
    async revokeAgentToken(tokenId) {
      // The answer is a 204 with no body, so nothing is parsed.
      await send("DELETE", `/agent-tokens/${encodeURIComponent(tokenId)}`);
    },
    rotateAgentToken(tokenId, expiresIn) {
      return call<IssuedTeamToken>("POST", `/agent-tokens/${encodeURIComponent(tokenId)}/rotate`, { expiresIn });
    },
    renameAgentToken(tokenId, name) {
      return call<TeamAgentToken>("PATCH", `/agent-tokens/${encodeURIComponent(tokenId)}`, { name });
    },
  };
}

/**
 * Blocks a pending email change with the token from the message to the old address. It needs no
 * sign-in. Resolves to "gone" when the server knows no such change (0000161).
 */
export async function blockEmailChange(
  baseUrl: string,
  token: string,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): Promise<"blocked" | "gone"> {
  const response = await doFetch(`${baseUrl}/api/v1/team/email-change/block`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (response.status === 404) return "gone";
  if (!response.ok) throw new TeamApiError(response.status, await errorCode(response));
  return "blocked";
}

/** The outcome of a confirm link: applied now, or confirmed and waiting for an Owner's three days (ADR-0182). */
export type ConfirmOutcome = { status: "applied"; email: string } | { status: "confirmed"; appliesAt: string } | { status: "gone" };

/**
 * Confirms a new email address with the token from the link sent to it. It needs no sign-in.
 * Resolves to "gone" when the server knows no such change, or the link expired.
 */
export async function confirmEmailChange(
  baseUrl: string,
  token: string,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): Promise<ConfirmOutcome> {
  const response = await doFetch(`${baseUrl}/api/v1/team/email-change/confirm`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token }),
  });
  if (response.status === 404) return { status: "gone" };
  if (!response.ok) throw new TeamApiError(response.status, await errorCode(response));
  return (await response.json()) as ConfirmOutcome;
}

/** The fields of the set-up page of an invited account (ADR-0233). */
export interface SetupForm {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
}

/** Whether a username is free. `reason` says why not (ADR-0234). */
export type UsernameAvailability = { available: true; reason: null } | { available: false; reason: "format" | "taken" };

/** What finishing the set-up did. A changed address waits for its own link (ADR-0235). */
export interface SetupResult {
  emailChanged: boolean;
  verificationSent: boolean;
}

/** The set-up routes under `/api/v1/team/me` (ADR-0233). */
export interface SetupApi {
  getSetup(): Promise<SetupForm>;
  checkUsername(name: string): Promise<UsernameAvailability>;
  finishSetup(form: SetupForm): Promise<SetupResult>;
}

/** The realm role of an account whose set-up page is still open (ADR-0233). */
export const ACCOUNT_SETUP_ROLE = "account-setup";

/**
 * True when the access token carries the realm role `account-setup`. The page only chooses what to
 * show from it. The server checks the role on each set-up call.
 */
export function tokenHasSetupRole(accessToken: string): boolean {
  const part = accessToken.split(".")[1];
  if (!part) return false;
  try {
    const text = atob(part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "="));
    const roles = (JSON.parse(text) as { realm_access?: { roles?: unknown } }).realm_access?.roles;
    return Array.isArray(roles) && roles.includes(ACCOUNT_SETUP_ROLE);
  } catch {
    return false;
  }
}

export function createSetupApi(
  baseUrl: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): SetupApi {
  const mePath = `${baseUrl}/api/v1/team/me`;

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers = new Headers({ Authorization: `Bearer ${await getToken()}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    const response = await doFetch(`${mePath}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new TeamApiError(response.status, await errorCode(response));
    return (await response.json()) as T;
  }

  return {
    getSetup: () => call<SetupForm>("GET", "/setup"),
    checkUsername: (name) => call<UsernameAvailability>("GET", `/username-availability?name=${encodeURIComponent(name)}`),
    finishSetup: (form) => call<SetupResult>("PUT", "/setup", form),
  };
}
