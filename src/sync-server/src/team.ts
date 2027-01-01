import type { IncomingMessage, ServerResponse } from "node:http";
import type { AccessStore } from "./access";
import { AGENT_TOKEN_PATTERN, type AgentTokenStore } from "./agentTokens";
import {
  agentSubject,
  ApiError,
  bearerToken,
  EMAIL_PATTERN,
  PREFLIGHT_HEADERS,
  readJsonBody,
  UUID_PATTERN,
  type AgentRenamedListener,
} from "./api";
import { InvalidTokenError, type TokenVerifier } from "./auth";
import type { CloseCause, Logger, RequestHandler } from "./index";
import {
  BLOCK_TOKEN_PATTERN,
  CONFIRM_LINK_MS,
  CONFIRM_TOKEN_PATTERN,
  isReady,
  type EmailChange,
  type EmailChangeStore,
} from "./emailChanges";
import { createAccountSetup } from "./accountSetup";
import type { Mailer } from "./mailer";
import type { CallLimiter } from "./rateLimit";
import type { CanvasSummaryReader } from "./storage";
import {
  issueTeamAgentToken,
  listTeamAgentTokens,
  renameTeamAgentToken,
  revokeTeamAgentToken,
  rotateTeamAgentToken,
} from "./teamAgentTokens";
import { REASONS_MAX, REASONS_MIN, type SupportRequest, type SupportRequestKind, type SupportRequestStore } from "./supportRequests";

/**
 * The team role of a person (ADR-0169). Every enabled person without a team realm role is a Member.
 * A board guest opens only the boards shared with them and is not on the team (ADR-0231).
 */
export type TeamRole = "owner" | "admin" | "member" | "guest";

/** The Keycloak realm role behind each team role other than Member. */
export const TEAM_REALM_ROLES = { owner: "team-owner", admin: "team-admin", guest: "board-guest" } as const;

/** The realm role of an account whose set-up page is still open (ADR-0233). */
export const ACCOUNT_SETUP_ROLE = "account-setup";

/**
 * The username policy of every path (ADR-0234): 3 to 64 of `a-z`, `0-9`, `.`, `_`, and `-`, starting
 * with a letter or a digit. A `service-account-` name would read as a service account, so none starts so.
 */
export const USERNAME_RULE = /^(?!service-account-)[a-z0-9][a-z0-9._-]{2,63}$/;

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
  /** True while the account holds the realm role `account-setup` (ADR-0233). Absent reads as false. */
  setupPending?: boolean;
}

export interface NewPerson {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
}

export interface PersonPatch {
  /** A new username. Keycloak refuses one that another person holds (ADR-0234). */
  username?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  /**
   * With `email`: true when the person already proved the new address through the confirm link
   * (ADR-0182). Otherwise a new address turns unverified.
   */
  emailVerified?: boolean;
  /** True to add the `VERIFY_EMAIL` required action, so sign-in waits for the link (ADR-0235). */
  verifyEmailRequired?: boolean;
}

/** What Keycloak asks a person to do through the email it sends. An invited account gives its name in the app (ADR-0233). */
export type SetupAction = "VERIFY_EMAIL" | "UPDATE_PASSWORD";

/** Signals a user name or email that another person holds. Nothing changed. `field` names which, when known. */
export class PersonExistsError extends Error {
  constructor(readonly field?: "username" | "email") {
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
  /** The person with this email, in lower case, or null (ADR-0232). Never a service account. */
  findByEmail: (email: string) => Promise<Person | null>;
  /** The person with this username, or null (ADR-0234). Never a service account. */
  findByUsername: (username: string) => Promise<Person | null>;
  /** Adds or removes the realm role `account-setup` (ADR-0233). */
  setSetupPending: (id: string, pending: boolean) => Promise<void>;
  /** Creates an enabled person with an unverified email and returns their id. */
  create: (input: NewPerson) => Promise<string>;
  /** A changed email turns unverified. */
  update: (id: string, patch: PersonPatch) => Promise<void>;
  setRole: (id: string, role: TeamRole) => Promise<void>;
  setEnabled: (id: string, enabled: boolean) => Promise<void>;
  /** Ends every sign-in session of the person. */
  endSessions: (id: string) => Promise<void>;
  /**
   * Returns false when Keycloak could not send the email. `redirectTo` is where the email ends,
   * such as a board (ADR-0232). Without it the email ends on the canvas home page.
   */
  sendSetupEmail: (id: string, actions: SetupAction[], redirectTo?: string) => Promise<boolean>;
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
  return actor === "admin" && (target === "member" || target === "guest");
}

/**
 * True when a person with `actor` may give `role` to someone. Owners add Owners, and Admins give
 * Member or guest only (ADR-0231).
 */
export function mayGrant(actor: TeamRole, role: TeamRole): boolean {
  if (actor === "owner") return true;
  return actor === "admin" && (role === "member" || role === "guest");
}

/** True for an Owner or Admin, who manage the team and choose guest or member for an invite (ADR-0231). */
export function isTeamManager(role: TeamRole): boolean {
  return role === "owner" || role === "admin";
}

/** True when the person may take over boards: a confirmed, enabled Owner or Admin (0000159). */
export function mayInherit(heir: Person | null, target: Person): heir is Person {
  return !!heir && heir.id !== target.id && heir.enabled && heir.emailVerified && isTeamManager(heir.role);
}

/** What carrying out a removal needs. The support script has no live connections, so it leaves the last two out. */
export interface RemovalDeps {
  directory: TeamDirectory;
  accessStore: AccessStore;
  agentTokens: AgentTokenStore;
  log: Logger;
  closeConnections?: (canvasId: string, subject: string, cause?: CloseCause) => number;
  /** Refuses the person's tokens until they expire, or lets them in again. */
  blockSubject?: (subject: string, blocked: boolean) => void;
}

/**
 * Hands the person's boards over, closes every way in, and deletes the account (REQ-001 AC-3,
 * 0000159). The team API and the support script both remove people through it (0000160).
 * The caller checks the rules first. Throws 409 `inheritor-needed` when the person owns boards and
 * there is no inheritor. Nothing changed then.
 */
export async function carryOutRemoval(
  deps: RemovalDeps,
  actorId: string,
  target: Person,
  inheritor: Person | null,
): Promise<{ boards: number }> {
  const { directory: team, accessStore, agentTokens, log } = deps;
  const close = deps.closeConnections ?? (() => 0);
  const block = deps.blockSubject ?? (() => undefined);
  // Close every way in first, so the person can't make a board after the count.
  block(target.id, true);
  await team.setEnabled(target.id, false);
  await team.endSessions(target.id);
  if (!inheritor && (await accessStore.ownedBoards(target.id)) > 0) {
    await team.setEnabled(target.id, true);
    block(target.id, false);
    throw new ApiError(409, "inheritor-needed");
  }
  const handed = await accessStore.handOver(
    target.id,
    inheritor ? { subject: inheritor.id, email: inheritor.email } : null,
  );
  const revoked = await agentTokens.revokeCreatedBy(target.id);
  for (const canvasId of handed.owned) {
    close(canvasId, target.id);
    if (inheritor) close(canvasId, inheritor.id, "role-changed");
  }
  for (const canvasId of handed.left) close(canvasId, target.id);
  for (const token of revoked) {
    for (const canvasId of token.canvasIds) close(canvasId, agentSubject(token.tokenId));
  }
  log({
    event: "person-removed",
    actor: actorId,
    target: target.id,
    inheritor: inheritor?.id ?? null,
    boards: handed.owned.length,
    tokens: revoked.length,
  });
  await team.delete(target.id);
  return { boards: handed.owned.length };
}

/** The full name and user name of a person, as support mail shows them. */
export function personLabel(person: Person): string {
  return `${person.firstName} ${person.lastName} (${person.username})`;
}

/** The support address when SUPPORT_EMAIL is not set (0000160). */
export const DEFAULT_SUPPORT_EMAIL = "event-storming@martinmayer.tech";

/** The email that tells support about a new request (0000160). */
export function supportRequestMail(
  request: SupportRequest,
  requester: Person,
  target: Person,
  inheritor: Person | null,
): { subject: string; text: string } {
  const what =
    request.kind === "remove-owner"
      ? `remove the Owner ${target.username}`
      : `change the role of the Owner ${target.username} to ${request.role}`;
  const lines = [
    `${personLabel(requester)} asks support to ${what}.`,
    "",
    `Request: ${request.id}`,
    `Kind: ${request.kind}`,
    `Asked by: ${personLabel(requester)}`,
    `About: ${personLabel(target)}`,
    ...(request.kind === "change-owner-role" ? [`New role: ${request.role}`] : []),
    ...(request.kind === "remove-owner"
      ? [`Takes over the boards: ${inheritor ? personLabel(inheritor) : "nobody, the Owner owns no boards"}`]
      : []),
    "",
    "Reasons:",
    request.reasons,
    "",
    "To approve it, run this on the server:",
    `  deploy/server/support.sh approve ${request.id} "<note>"`,
    "To decline it, run this on the server:",
    `  deploy/server/support.sh decline ${request.id} "<note>"`,
    "",
    "The person who asked gets an email with the outcome and the note.",
  ];
  return { subject: `Support request: ${what}`, text: lines.join("\n") };
}

const USERNAME_PATTERN = USERNAME_RULE;
const MAX_EMAIL_LENGTH = 254;
const MAX_NAME_LENGTH = 64;
const CONTROL = /\p{Cc}/u;
const CREATE_FIELDS: readonly string[] = ["username", "email", "firstName", "lastName", "role"];
const PATCH_FIELDS: readonly string[] = ["email", "firstName", "lastName", "role"];
/** What a person changes about themselves on the account page. Never their role (ADR-0182). */
const SELF_FIELDS: readonly string[] = ["email", "firstName", "lastName"];
const ROLES: readonly string[] = ["owner", "admin", "member", "guest"];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseName(value: unknown): string {
  if (typeof value !== "string") throw new ApiError(400, "invalid-name");
  const name = value.trim();
  if (name.length === 0 || Array.from(name).length > MAX_NAME_LENGTH || CONTROL.test(name)) {
    throw new ApiError(400, "invalid-name");
  }
  return name;
}

export function parseEmail(value: unknown): string {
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

/** The name and email a person sets for themselves (ADR-0182). A role answers 403, as no one sets their own. */
function parseSelfPatch(body: unknown): PersonPatch {
  const keys = isObject(body) ? Object.keys(body) : [];
  if (keys.includes("role")) throw new ApiError(403, "not-allowed");
  if (!isObject(body) || keys.length === 0 || !keys.every((key) => SELF_FIELDS.includes(key))) {
    throw new ApiError(400, "invalid-body");
  }
  return {
    ...("email" in body ? { email: parseEmail(body.email) } : {}),
    ...("firstName" in body ? { firstName: parseName(body.firstName) } : {}),
    ...("lastName" in body ? { lastName: parseName(body.lastName) } : {}),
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

const SUPPORT_FIELDS: readonly string[] = ["kind", "reasons", "role", "inheritor"];

interface SupportInput {
  kind: SupportRequestKind;
  reasons: string;
  role: "admin" | "member" | null;
  inheritor: string | null;
}

function parseSupportRequest(body: unknown): SupportInput {
  if (!isObject(body) || !Object.keys(body).every((key) => SUPPORT_FIELDS.includes(key))) {
    throw new ApiError(400, "invalid-body");
  }
  const { kind } = body;
  if (kind !== "remove-owner" && kind !== "change-owner-role") throw new ApiError(400, "invalid-body");
  if (typeof body.reasons !== "string") throw new ApiError(400, "invalid-reasons");
  const reasons = body.reasons.trim();
  const length = Array.from(reasons).length;
  if (length < REASONS_MIN || length > REASONS_MAX) throw new ApiError(400, "invalid-reasons");
  if (kind === "change-owner-role") {
    if ("inheritor" in body) throw new ApiError(400, "invalid-body");
    if (body.role !== "admin" && body.role !== "member") throw new ApiError(400, "invalid-role");
    return { kind, reasons, role: body.role, inheritor: null };
  }
  if ("role" in body) throw new ApiError(400, "invalid-body");
  if (body.inheritor === undefined) return { kind, reasons, role: null, inheritor: null };
  if (typeof body.inheritor !== "string" || !UUID_PATTERN.test(body.inheritor)) {
    throw new ApiError(400, "invalid-inheritor");
  }
  return { kind, reasons, role: null, inheritor: body.inheritor.toLowerCase() };
}

/** The public form of a support request. */
export function supportRequestBody(request: SupportRequest): Record<string, unknown> {
  return {
    id: request.id,
    kind: request.kind,
    requester: request.requester,
    target: request.target,
    role: request.role,
    inheritor: request.inheritor,
    reasons: request.reasons,
    status: request.status,
    createdAt: request.createdAt.toISOString(),
    decidedAt: request.decidedAt?.toISOString() ?? null,
    note: request.note,
  };
}

/** The block token, or null when the body has none of the right shape (0000161). */
function parseBlockToken(body: unknown): string | null {
  if (!isObject(body) || Object.keys(body).length !== 1 || typeof body.token !== "string") {
    throw new ApiError(400, "invalid-body");
  }
  return BLOCK_TOKEN_PATTERN.test(body.token) ? body.token : null;
}

/** The confirm token, or null when it has the wrong shape (ADR-0182). */
function parseConfirmToken(body: unknown): string | null {
  if (!isObject(body) || Object.keys(body).length !== 1 || typeof body.token !== "string") {
    throw new ApiError(400, "invalid-body");
  }
  return CONFIRM_TOKEN_PATTERN.test(body.token) ? body.token : null;
}

/** The date and time a change applies, as the email states it. */
export function applyTimeText(date: Date): string {
  // Built by hand, so the text never depends on the locale data of the runtime.
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const time = `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
  return `${days[date.getUTCDay()]} ${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()} at ${time} UTC`;
}

function displayName(person: Person): string {
  return `${person.firstName} ${person.lastName}`.trim() || person.username;
}

/** The email to the old address, which tells the Owner about the change and how to block it (0000161). */
export function emailChangeMessage(input: {
  target: Person;
  actor: Person;
  change: EmailChange;
  blockUrl: string;
}): { to: string; subject: string; text: string } {
  const { target, actor, change, blockUrl } = input;
  const who = actor.id === target.id ? "You" : displayName(actor);
  const asker = actor.email ? `${who} (${actor.email})` : who;
  return {
    to: change.oldEmail,
    subject: "Your EventStorming email address is changing",
    text: [
      `Hello ${displayName(target)},`,
      "",
      `${asker} asked to change the email address of your EventStorming account.`,
      "",
      `New address: ${change.newEmail}`,
      change.appliesAt.getTime() > change.createdAt.getTime()
        ? `The change applies on ${applyTimeText(change.appliesAt)}.`
        : "The change applies once someone opens the link sent to the new address.",
      "",
      "If you did not expect this, block the change with this link before then:",
      blockUrl,
      "",
      "If you agree with the change, you need to do nothing.",
    ].join("\n"),
  };
}

/** The email to the new address, which the person opens to confirm it (ADR-0182). */
export function confirmEmailMessage(input: {
  person: Person;
  change: EmailChange;
  confirmUrl: string;
}): { to: string; subject: string; text: string } {
  const { person, change, confirmUrl } = input;
  const waits = change.appliesAt.getTime() > change.createdAt.getTime();
  return {
    to: change.newEmail,
    subject: "Confirm your new email address for EventStorming",
    text: [
      `Hello ${displayName(person)},`,
      "",
      `You asked to use this address for your EventStorming account (${person.username}).`,
      "",
      "Open this link to confirm it:",
      confirmUrl,
      "",
      `The link works until ${applyTimeText(new Date(change.createdAt.getTime() + CONFIRM_LINK_MS))}.`,
      ...(waits ? [`As an Owner, the change applies on ${applyTimeText(change.appliesAt)} at the earliest.`] : []),
      "Until the change applies, you keep your current address.",
      "",
      "If you did not ask for this, ignore this email. Nothing changes.",
    ].join("\n"),
  };
}

/** The email that tells a board guest they are now on the team (0000228, ADR-0231). */
export function promotionMessage(person: Person, appUrl: string): { to: string; subject: string; text: string } {
  return {
    to: person.email ?? "",
    subject: "You are now a member of the EventStorming team",
    text: [
      `Hello ${displayName(person)},`,
      "",
      "You were a board guest. You are now a member of the EventStorming team.",
      "You keep your account, your password, and every board you could open.",
      "You can now create boards of your own.",
      "",
      `Open EventStorming: ${appUrl}`,
    ].join("\n"),
  };
}

/** The public form of a pending change. `needsConfirm` says the new address has not confirmed it yet. */
function pendingBody(change: EmailChange): { newEmail: string; appliesAt: string; needsConfirm: boolean } {
  return { newEmail: change.newEmail, appliesAt: change.appliesAt.toISOString(), needsConfirm: !isReady(change) };
}

export interface ApplyEmailChangesOptions {
  directory: TeamDirectory;
  store: EmailChangeStore;
  log: Logger;
}

/**
 * Applies every pending email change that is due at `now` (0000161). The new address turns
 * unverified and gets the email that confirms it. Returns how many changes applied.
 */
export async function applyDueEmailChanges(options: ApplyEmailChangesOptions, now: Date): Promise<number> {
  let applied = 0;
  for (const change of await options.store.due(now)) {
    if ((await applyEmailChange(options, change)) === "applied") applied += 1;
  }
  return applied;
}

/**
 * Applies one pending change that is ready and due. A change that the new address confirmed turns
 * verified at once (ADR-0182). Any other new address gets the email that confirms it (ADR-0173).
 */
export async function applyEmailChange(
  options: ApplyEmailChangesOptions,
  change: EmailChange,
): Promise<"applied" | "gone" | "person-exists"> {
  const { directory, store, log } = options;
  const person = await directory.get(change.subject);
  if (!person) {
    await store.settle(change.id, "blocked");
    log({ event: "email-change-dropped", change: change.id, target: change.subject, reason: "person-not-found" });
    return "gone";
  }
  // Claim the change first, so a block that arrives meanwhile finds it used.
  if (!(await store.settle(change.id, "applied"))) return "gone";
  const verified = change.needsConfirm && change.confirmedAt !== null;
  try {
    await directory.update(change.subject, { email: change.newEmail, ...(verified ? { emailVerified: true } : {}) });
  } catch (error) {
    await store.settle(change.id, "blocked", "applied");
    const reason = error instanceof PersonExistsError ? "person-exists" : "directory-error";
    log({ event: "email-change-dropped", change: change.id, target: change.subject, reason });
    if (reason === "person-exists") return "person-exists";
    throw error;
  }
  const mailSent = verified ? false : await directory.sendVerifyEmail(change.subject);
  log({ event: "email-change-applied", change: change.id, target: change.subject, verified, mailSent });
  return "applied";
}

type Route =
  | { kind: "me" }
  | { kind: "setup" }
  | { kind: "username-availability" }
  | { kind: "update-me" }
  | { kind: "block" }
  | { kind: "confirm" }
  | { kind: "people" }
  | { kind: "person"; id: string }
  | { kind: "action"; id: string; action: "remove" | "setup-email" | "support-request" }
  | { kind: "withdraw"; id: string }
  | { kind: "agent-tokens" }
  | { kind: "agent-token"; id: string }
  | { kind: "agent-token-rotate"; id: string }
  | { kind: "agent-token-rename"; id: string };

// Nobody restores a removed person (0000159). They come back through a new invitation.
const ACTIONS: readonly string[] = ["remove", "setup-email", "support-request"];

/** Matches a path under `/api/v1/team`. Returns null for any other path or method. */
function matchRoute(method: string, path: string): Route | null {
  const parts = path.split("/").slice(1);
  if (parts[0] !== "api" || parts[1] !== "v1" || parts[2] !== "team") return null;
  const [, , , collection, rawId, action, ...rest] = parts;
  if (rest.length > 0) return null;
  if (collection === "email-change" && rawId === "block" && action === undefined && method === "POST") {
    return { kind: "block" };
  }
  if (collection === "email-change" && rawId === "confirm" && action === undefined && method === "POST") {
    return { kind: "confirm" };
  }
  if (collection === "me" && rawId === undefined && method === "GET") return { kind: "me" };
  // The set-up page of an invited account (ADR-0233).
  if (collection === "me" && rawId === "setup" && action === undefined && (method === "GET" || method === "PUT")) {
    return { kind: "setup" };
  }
  if (collection === "me" && rawId === "username-availability" && action === undefined && method === "GET") {
    return { kind: "username-availability" };
  }
  if (collection === "me" && rawId === undefined && method === "PATCH") return { kind: "update-me" };
  if (collection === "support-requests") {
    if (rawId === undefined || action !== undefined || method !== "DELETE") return null;
    if (!UUID_PATTERN.test(rawId)) throw new ApiError(400, "invalid-request-id");
    return { kind: "withdraw", id: rawId.toLowerCase() };
  }
  if (collection === "agent-tokens") {
    // Every agent token of the server, for Owners and Admins (ADR-0194).
    if (rawId === undefined) return method === "GET" || method === "POST" ? { kind: "agent-tokens" } : null;
    // Rotate gives a token a new secret, and regenerates an expired one (ADR-0211).
    const rotate = action === "rotate" && method === "POST";
    // Rename changes only the name (ADR-0215).
    const rename = action === undefined && method === "PATCH";
    if (!rotate && !rename && (action !== undefined || method !== "DELETE")) return null;
    if (!UUID_PATTERN.test(rawId)) throw new ApiError(400, "invalid-token-id");
    const kind = rotate ? "agent-token-rotate" : rename ? "agent-token-rename" : "agent-token";
    return { kind, id: rawId.toLowerCase() };
  }
  if (collection !== "people") return null;
  if (rawId === undefined) return method === "GET" || method === "POST" ? { kind: "people" } : null;
  const known = action === undefined ? method === "PATCH" : method === "POST" && ACTIONS.includes(action);
  if (!known) return null;
  if (!UUID_PATTERN.test(rawId)) throw new ApiError(400, "invalid-person-id");
  const id = rawId.toLowerCase();
  return action === undefined
    ? { kind: "person", id }
    : { kind: "action", id, action: action as "remove" | "setup-email" | "support-request" };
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
  /** Shows an agent's new name on each of its boards after a rename (ADR-0215). */
  onAgentRenamed?: AgentRenamedListener;
  /** Refuses the person's tokens until they expire, or lets them in again. */
  blockSubject: (subject: string, blocked: boolean) => void;
  /** Reads the board names for the agent token list (ADR-0194). Without it boards show the default name. */
  summaries?: CanvasSummaryReader;
  /** Requests to support about another Owner (0000160). */
  supportRequests: SupportRequestStore;
  /** Sends the mail to support. Without it no mail goes out and `mailSent` is false. */
  mailer?: Mailer;
  /** Where support requests go. Defaults to DEFAULT_SUPPORT_EMAIL. */
  supportEmail?: string;
  /** The pending email changes of Owners (0000161, ADR-0176). */
  emailChanges: EmailChangeStore;
  /** The canvas web address that block and confirm links point at. */
  appUrl: string;
  now: () => number;
  log: Logger;
}

/** The public form of a person. */
function personBody(person: Person): Person {
  return { ...person };
}

/** Serves the team API under `/api/v1/team` (ADR-0169). */
export function createTeamHandler(options: TeamHandlerOptions): RequestHandler {
  const { directory, verifier, accessStore, agentTokens, closeConnections, log } = options;
  const setup = directory ? createAccountSetup({ directory, accessStore, appUrl: options.appUrl, log }) : null;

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

  /** Checks the rules of a removal through the team API, then carries it out (0000159). */
  async function remove(team: TeamDirectory, actor: Person, target: Person, inheritorId: string | null) {
    if (target.id === actor.id) throw new ApiError(409, "self");
    if (!mayManage(actor.role, target.role)) throw new ApiError(403, "not-allowed");
    const inheritor = inheritorId === null ? null : await team.get(inheritorId);
    if (inheritorId !== null && !mayInherit(inheritor, target)) throw new ApiError(400, "invalid-inheritor");
    return carryOutRemoval(
      { directory: team, accessStore, agentTokens, log, closeConnections, blockSubject: options.blockSubject },
      actor.id,
      target,
      inheritor,
    );
  }

  /** Stores a request to support about another Owner, and mails support (0000160). */
  async function askSupport(team: TeamDirectory, actor: Person, target: Person, input: SupportInput) {
    if (actor.role !== "owner") throw new ApiError(403, "not-allowed");
    if (target.id === actor.id) throw new ApiError(409, "self");
    if (target.role !== "owner" || !target.enabled) throw new ApiError(400, "not-an-owner");
    let inheritor: Person | null = null;
    if (input.kind === "remove-owner") {
      inheritor = input.inheritor === null ? null : await team.get(input.inheritor);
      if (input.inheritor !== null && !mayInherit(inheritor, target)) throw new ApiError(400, "invalid-inheritor");
      if (!inheritor && (await accessStore.ownedBoards(target.id)) > 0) throw new ApiError(409, "inheritor-needed");
    }
    const created = await options.supportRequests.create({
      kind: input.kind,
      requester: actor.id,
      target: target.id,
      role: input.role,
      inheritor: inheritor?.id ?? null,
      reasons: input.reasons,
    });
    if (created === "request-pending") throw new ApiError(409, "request-pending");
    const mail = supportRequestMail(created, actor, target, inheritor);
    const mailSent = options.mailer
      ? await options.mailer.send({ to: options.supportEmail ?? DEFAULT_SUPPORT_EMAIL, ...mail })
      : false;
    log({ event: "support-requested", actor: actor.id, target: target.id, kind: created.kind, request: created.id, mailSent });
    return { request: supportRequestBody(created), mailSent };
  }

  /**
   * Records an email change that waits. An Owner's change waits three days, and the old address can
   * block it (ADR-0176). A person's own change also waits until they confirm the new address
   * (ADR-0182). `mailSent` tells whether the confirm email went out, or else the notice to the old address.
   */
  async function delayEmailChange(
    team: TeamDirectory,
    actor: Person,
    target: Person,
    fields: PersonPatch,
  ): Promise<{ status: number; body: unknown }> {
    const { email: newEmail, ...names } = fields;
    if (newEmail === undefined) throw new Error("no email change");
    const self = actor.id === target.id;
    const oldEmail = target.email;
    const delayed = target.role === "owner" && oldEmail !== null;
    // Refuse a taken address now, not days later.
    if ((await team.list()).some((p) => p.id !== target.id && p.email === newEmail)) {
      throw new ApiError(409, "person-exists");
    }
    if (Object.keys(names).length > 0) await team.update(target.id, names);
    const { change, token, confirmToken } = await options.emailChanges.request({
      subject: target.id,
      oldEmail: oldEmail ?? "",
      newEmail,
      requestedBy: actor.id,
      now: new Date(options.now()),
      ...(delayed ? {} : { delayMs: 0 }),
      confirm: self,
    });
    let noticeSent = false;
    // The old address hears of every Owner change and of every own change, so a stolen session can't move it quietly.
    if (oldEmail !== null && (delayed || self)) {
      const blockUrl = `${options.appUrl}/team/block-email-change?token=${token}`;
      noticeSent = options.mailer
        ? await options.mailer.send(emailChangeMessage({ target, actor, change, blockUrl }))
        : false;
    }
    let confirmSent = false;
    if (confirmToken !== undefined) {
      const confirmUrl = `${options.appUrl}/account/confirm-email?token=${confirmToken}`;
      confirmSent = options.mailer
        ? await options.mailer.send(confirmEmailMessage({ person: target, change, confirmUrl }))
        : false;
    }
    const mailSent = confirmToken !== undefined ? confirmSent : noticeSent;
    log({
      event: "email-change-requested",
      actor: actor.id,
      target: target.id,
      change: change.id,
      mailSent,
      ...(self && oldEmail !== null ? { noticeSent } : {}),
    });
    return {
      status: 202,
      body: { person: personBody(await person(team, target.id)), pendingEmail: pendingBody(change), mailSent },
    };
  }

  /** The person's own pending email change, or null. */
  async function ownPending(id: string): Promise<EmailChange | null> {
    return (await options.emailChanges.pending()).find((change) => change.subject === id) ?? null;
  }

  /** Changes the caller's own name and email from the account page (ADR-0182). */
  async function updateSelf(
    request: IncomingMessage,
    team: TeamDirectory,
    actor: Person,
  ): Promise<{ status: number; body: unknown }> {
    const fields = parseSelfPatch(await readJsonBody(request));
    if (fields.email !== undefined && fields.email !== actor.email) return delayEmailChange(team, actor, actor, fields);
    const names: PersonPatch = {
      ...(fields.firstName !== undefined ? { firstName: fields.firstName } : {}),
      ...(fields.lastName !== undefined ? { lastName: fields.lastName } : {}),
    };
    if (Object.keys(names).length > 0) await team.update(actor.id, names);
    log({ event: "person-updated", actor: actor.id, target: actor.id, roleChanged: false, emailChanged: false });
    const pending = await ownPending(actor.id);
    return {
      status: 200,
      body: { person: personBody(await person(team, actor.id)), pendingEmail: pending ? pendingBody(pending) : null, mailSent: false },
    };
  }

  /** Confirms the new address for whoever holds the link from the email (ADR-0182). */
  async function confirm(request: IncomingMessage, team: TeamDirectory): Promise<{ status: number; body: unknown }> {
    const token = parseConfirmToken(await readJsonBody(request));
    const now = new Date(options.now());
    const change = token === null ? null : await options.emailChanges.confirm(token, now);
    if (!change) throw new ApiError(404, "change-not-found");
    log({ event: "email-change-confirmed", change: change.id, target: change.subject });
    if (change.appliesAt.getTime() > now.getTime()) {
      return { status: 200, body: { status: "confirmed", appliesAt: change.appliesAt.toISOString() } };
    }
    const outcome = await applyEmailChange({ directory: team, store: options.emailChanges, log }, change);
    if (outcome === "person-exists") throw new ApiError(409, "person-exists");
    if (outcome === "gone") throw new ApiError(404, "change-not-found");
    return { status: 200, body: { status: "applied", email: change.newEmail } };
  }

  /** Blocks a pending change for whoever holds the link from the email (0000161). */
  async function block(request: IncomingMessage): Promise<{ status: number; body: unknown }> {
    const token = parseBlockToken(await readJsonBody(request));
    const change = token === null ? null : await options.emailChanges.block(token);
    if (!change) throw new ApiError(404, "change-not-found");
    log({ event: "email-change-blocked", change: change.id, target: change.subject });
    return { status: 200, body: { status: "blocked" } };
  }

  async function handle(
    request: IncomingMessage,
    route: Exclude<Route, { kind: "block" | "confirm" }>,
    team: TeamDirectory,
  ): Promise<{ status: number; body?: unknown }> {
    const actor = await callerOf(request, team);
    if (!options.callLimiter.take(actor.id, request.method !== "GET")) throw new ApiError(429, "rate-limited");
    if (route.kind === "me") {
      const pending = await ownPending(actor.id);
      return { status: 200, body: { ...personBody(actor), pendingEmail: pending ? pendingBody(pending) : null } };
    }
    if (route.kind === "update-me") return updateSelf(request, team, actor);
    if (route.kind === "setup" || route.kind === "username-availability") {
      if (!setup) throw new ApiError(503, "team-unavailable");
      if (route.kind === "username-availability") return { status: 200, body: await setup.check(actor, request.url ?? "") };
      if (request.method === "GET") return { status: 200, body: setup.get(actor) };
      return { status: 200, body: await setup.finish(actor, request) };
    }
    // Members and guests see nobody else's name or email.
    if (!isTeamManager(actor.role)) throw new ApiError(403, "not-allowed");

    if (route.kind === "people" && request.method === "GET") {
      // Each row says how many boards the person owns, so the page asks for an inheritor only when needed.
      const people = await team.list();
      const boards = await Promise.all(people.map((p) => accessStore.ownedBoards(p.id)));
      // A row with a request that waits for support says so (0000160).
      const pending = new Map((await options.supportRequests.list("pending")).map((r) => [r.target, r]));
      const changes = new Map((await options.emailChanges.pending()).map((change) => [change.subject, change]));
      const pendingOf = (id: string) => {
        const request = pending.get(id);
        return request ? { id: request.id, kind: request.kind } : null;
      };
      return {
        status: 200,
        body: {
          people: people.map((p, i) => {
            const change = changes.get(p.id);
            return {
              ...personBody(p),
              boards: boards[i] ?? 0,
              pendingRequest: pendingOf(p.id),
              pendingEmail: change ? pendingBody(change) : null,
            };
          }),
        },
      };
    }

    if (
      route.kind === "agent-tokens" ||
      route.kind === "agent-token" ||
      route.kind === "agent-token-rotate" ||
      route.kind === "agent-token-rename"
    ) {
      const deps = {
        directory: team,
        agentTokens,
        closeConnections,
        log,
        ...(options.onAgentRenamed ? { onAgentRenamed: options.onAgentRenamed } : {}),
        ...(options.summaries ? { summaries: options.summaries } : {}),
      };
      if (route.kind === "agent-token") {
        await revokeTeamAgentToken(deps, route.id, actor);
        return { status: 204 };
      }
      if (route.kind === "agent-token-rotate") {
        return { status: 200, body: await rotateTeamAgentToken(deps, request, route.id, actor) };
      }
      if (route.kind === "agent-token-rename") {
        return { status: 200, body: await renameTeamAgentToken(deps, request, route.id, actor) };
      }
      if (request.method === "GET") return { status: 200, body: await listTeamAgentTokens(deps) };
      return { status: 201, body: await issueTeamAgentToken(deps, request, actor) };
    }

    if (route.kind === "withdraw") {
      const outcome = await options.supportRequests.withdraw(route.id, actor.id);
      if (outcome === "not-found") throw new ApiError(404, "request-not-found");
      if (outcome === "not-allowed") throw new ApiError(403, "not-allowed");
      if (outcome === "decided") throw new ApiError(409, "request-decided");
      log({ event: "support-request-withdrawn", actor: actor.id, request: route.id });
      return { status: 204 };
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
      // An Owner edits another Owner's name and email, but never their role (0000161).
      const ownerPeer = !self && actor.role === "owner" && target.role === "owner";
      if (!self && !ownerPeer && !mayManage(actor.role, target.role)) throw new ApiError(403, "not-allowed");
      if (ownerPeer && patch.role !== undefined) throw new ApiError(403, "not-allowed");
      const newRole = patch.role !== undefined && patch.role !== target.role ? patch.role : undefined;
      if (newRole !== undefined && self) throw new ApiError(409, "self");
      if (newRole !== undefined && !mayGrant(actor.role, newRole)) throw new ApiError(403, "not-allowed");
      const fields: PersonPatch = {
        ...(patch.email !== undefined ? { email: patch.email } : {}),
        ...(patch.firstName !== undefined ? { firstName: patch.firstName } : {}),
        ...(patch.lastName !== undefined ? { lastName: patch.lastName } : {}),
      };
      const emailChanged = fields.email !== undefined && fields.email !== target.email;
      // An Owner's new email waits, and the old address hears of it first, so a stolen session can't take the account.
      // A person's own new email waits until they confirm it from the new address (ADR-0182).
      if (emailChanged && (self || (target.role === "owner" && target.email !== null))) {
        return delayEmailChange(team, actor, target, fields);
      }
      try {
        if (Object.keys(fields).length > 0) await team.update(target.id, fields);
      } catch (error) {
        if (error instanceof PersonExistsError) throw new ApiError(409, "person-exists");
        throw error;
      }
      if (newRole !== undefined) await team.setRole(target.id, newRole);
      // A guest made a member keeps the account, so a notice goes out and no set-password email (ADR-0231).
      const promoted = target.role === "guest" && newRole === "member";
      // A new address must prove itself before invites to it open a board. Its own email asks for that,
      // so the invitation stays for new people (ADR-0173).
      let mailSent = emailChanged ? await team.sendVerifyEmail(target.id) : false;
      if (promoted) {
        const promotedPerson = await person(team, target.id);
        mailSent =
          options.mailer && promotedPerson.email
            ? await options.mailer.send(promotionMessage(promotedPerson, options.appUrl))
            : false;
      }
      log({ event: "person-updated", actor: actor.id, target: target.id, roleChanged: newRole !== undefined, emailChanged });
      return { status: 200, body: { person: personBody(await person(team, target.id)), mailSent } };
    }

    if (route.action === "support-request") {
      if (actor.role !== "owner") throw new ApiError(403, "not-allowed");
      const input = parseSupportRequest(await readJsonBody(request));
      return { status: 201, body: await askSupport(team, actor, target, input) };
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
      // The link holder proves the right to block, so this route needs no sign-in or directory.
      if (route.kind === "block") {
        const { status, body } = await block(request);
        send(response, status, body, cors);
        return true;
      }
      if (!directory) throw new ApiError(503, "team-unavailable");
      // The link holder proves the new address, so confirming needs no sign-in either (ADR-0182).
      if (route.kind === "confirm") {
        const { status, body } = await confirm(request, directory);
        send(response, status, body, cors);
        return true;
      }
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
