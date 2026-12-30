import type { IncomingMessage } from "node:http";
import { DEFAULT_CANVAS_NAME } from "@event-storming/board-model";
import {
  AgentTokenError,
  type AgentToken,
  type AgentTokenRole,
  type AgentTokenStatus,
  type AgentTokenStore,
} from "./agentTokens";
import {
  agentSubject,
  ApiError,
  expiryFields,
  expiryShapeValid,
  readJsonBody,
  readRenameBody,
  readRotateBody,
  type AgentRenamedListener,
} from "./api";
import type { CloseCause, Logger } from "./index";
import type { CanvasSummaryReader } from "./storage";
import type { Person, TeamDirectory } from "./team";

/**
 * The team agent token routes under `/api/v1/team/agent-tokens` (ADR-0194). An Owner or Admin
 * lists every active token of the server, issues team tokens, and revokes a token of either scope.
 * The team handler checks the caller and the limit before it calls these.
 */

/** The issuer name when the team directory no longer knows the person. */
export const REMOVED_PERSON_NAME = "Removed person";

const TOKEN_FIELDS: readonly string[] = ["name", "role", "expiresInHours", "expiresIn", "expiresInDays"];

export interface TeamAgentTokenDeps {
  directory: TeamDirectory;
  agentTokens: AgentTokenStore;
  /** Reads the board names. Without it every board shows the default name. */
  summaries?: CanvasSummaryReader;
  closeConnections: (canvasId: string, subject: string, cause?: CloseCause) => number;
  /** Shows the new name on each board of a renamed token (ADR-0215). */
  onAgentRenamed?: AgentRenamedListener;
  log: Logger;
}

/** A board of a token as the list shows it. */
export interface TokenBoard {
  canvasId: string;
  name: string;
}

/** The public form of a token for the team page. It never holds the secret or the hash. */
export interface TeamTokenRecord {
  id: string;
  name: string;
  role: AgentTokenRole;
  scope: AgentToken["scope"];
  canvasId: string | null;
  boards: TokenBoard[];
  issuer: { id: string; name: string };
  createdAt: string;
  expiresAt: string;
  /** Active or expired. A revoked token never shows (ADR-0211). */
  status: AgentTokenStatus;
}

/** The full name of a person, else their username, or REMOVED_PERSON_NAME for nobody. */
export function issuerName(person: Person | null | undefined): string {
  if (!person) return REMOVED_PERSON_NAME;
  return `${person.firstName} ${person.lastName}`.trim() || person.username;
}

async function boardNames(deps: TeamAgentTokenDeps, canvasIds: string[]): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  if (!deps.summaries || canvasIds.length === 0) return names;
  for (const [canvasId, summary] of await deps.summaries.read(canvasIds)) names.set(canvasId, summary.name);
  return names;
}

function record(
  token: AgentToken & { status?: AgentTokenStatus },
  names: Map<string, string>,
  issuer: Person | null | undefined,
): TeamTokenRecord {
  return {
    id: token.id,
    name: token.name,
    role: token.role,
    scope: token.scope,
    canvasId: token.canvasId,
    boards: token.canvases.map((canvasId) => ({ canvasId, name: names.get(canvasId) ?? DEFAULT_CANVAS_NAME })),
    issuer: { id: token.createdBy, name: issuerName(issuer) },
    createdAt: token.createdAt.toISOString(),
    expiresAt: token.expiresAt.toISOString(),
    status: token.status ?? "active",
  };
}

/** Every active and recently expired token of the server, canvas and team, oldest first (ADR-0211). */
export async function listTeamAgentTokens(deps: TeamAgentTokenDeps): Promise<{ tokens: TeamTokenRecord[] }> {
  const tokens = await deps.agentTokens.listAll();
  const people = new Map((await deps.directory.list()).map((person) => [person.id, person]));
  const names = await boardNames(deps, [...new Set(tokens.flatMap((token) => token.canvases))]);
  return { tokens: tokens.map((token) => record(token, names, people.get(token.createdBy))) };
}

interface TeamTokenRequest {
  name: string;
  role: AgentTokenRole;
  expiresInHours?: number;
  expiresIn?: string;
  expiresInDays?: number;
}

/** Checks the shape of an issue body, as the canvas token route does. The store checks each field. */
function parseTeamTokenRequest(body: unknown): TeamTokenRequest {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ApiError(400, "invalid-body");
  const fields = body as Record<string, unknown>;
  const { name, role } = fields;
  const valid =
    Object.keys(fields).every((key) => TOKEN_FIELDS.includes(key)) &&
    typeof name === "string" &&
    (role === "editor" || role === "viewer") &&
    expiryShapeValid(fields);
  if (!valid) throw new ApiError(400, "invalid-body");
  return { name, role, ...expiryFields(fields) };
}

/** Issues a team token. The secret leaves only in this answer. */
export async function issueTeamAgentToken(
  deps: TeamAgentTokenDeps,
  request: IncomingMessage,
  actor: Person,
): Promise<TeamTokenRecord & { token: string }> {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    // The route names only `invalid-body` and `body-too-large`.
    if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, "invalid-body");
    throw error;
  }
  const input = parseTeamTokenRequest(body);
  try {
    const { token, secret } = await deps.agentTokens.issueTeam({ ...input, createdBy: actor.id });
    // The store has logged the issue by token id.
    return { ...record(token, new Map(), actor), token: secret };
  } catch (error) {
    if (!(error instanceof AgentTokenError)) throw error;
    if (error.reason === "token-limit") throw new ApiError(409, "token-limit");
    throw new ApiError(400, "invalid-body");
  }
}

/**
 * Revokes a token of either scope, then closes every open connection of the token on each of its
 * boards at once (ADR-0019, ADR-0194). The close listeners end its event streams too.
 */
export async function revokeTeamAgentToken(deps: TeamAgentTokenDeps, tokenId: string, actor: Person): Promise<void> {
  const revoked = await deps.agentTokens.revokeAny(tokenId);
  if (!revoked) throw new ApiError(404, "token-not-found");
  const subject = agentSubject(tokenId);
  for (const canvasId of revoked.canvasIds) deps.closeConnections(canvasId, subject);
  deps.log({ event: "team-agent-token-revoked", actor: actor.id, tokenId, boards: revoked.canvasIds.length });
}

/**
 * Gives a token of either scope a new secret and a new expiry, and regenerates an expired one
 * (ADR-0211). The old secret stops, so its open connections close on each board. The new secret
 * leaves only in this answer.
 */
export async function rotateTeamAgentToken(
  deps: TeamAgentTokenDeps,
  request: IncomingMessage,
  tokenId: string,
  actor: Person,
): Promise<TeamTokenRecord & { token: string }> {
  const expiry = await readRotateBody(request);
  let renewed;
  try {
    renewed = await deps.agentTokens.renew(tokenId, expiry);
  } catch (error) {
    if (!(error instanceof AgentTokenError)) throw error;
    if (error.reason === "token-limit") throw new ApiError(409, "token-limit");
    throw new ApiError(400, "invalid-body");
  }
  if (!renewed) throw new ApiError(404, "token-not-found");
  const subject = agentSubject(tokenId);
  for (const canvasId of renewed.token.canvases) deps.closeConnections(canvasId, subject);
  deps.log({ event: "team-agent-token-rotated", actor: actor.id, tokenId, expired: renewed.wasExpired });
  const people = new Map((await deps.directory.list()).map((person) => [person.id, person]));
  const names = await boardNames(deps, renewed.token.canvases);
  return { ...record(renewed.token, names, people.get(renewed.token.createdBy)), token: renewed.secret };
}

/**
 * Renames a token of either scope (ADR-0215). The secret, role, expiry, and boards stay, so the answer
 * holds no secret. Each board of the token then shows the new name.
 */
export async function renameTeamAgentToken(
  deps: TeamAgentTokenDeps,
  request: IncomingMessage,
  tokenId: string,
  actor: Person,
): Promise<TeamTokenRecord> {
  const name = await readRenameBody(request);
  let renamed;
  try {
    renamed = await deps.agentTokens.rename(tokenId, name);
  } catch (error) {
    if (!(error instanceof AgentTokenError)) throw error;
    throw new ApiError(400, "invalid-body");
  }
  if (!renamed) throw new ApiError(404, "token-not-found");
  await deps.onAgentRenamed?.(tokenId, renamed.name, renamed.canvases);
  deps.log({ event: "team-agent-token-renamed", actor: actor.id, tokenId });
  const people = new Map((await deps.directory.list()).map((person) => [person.id, person]));
  const names = await boardNames(deps, renamed.canvases);
  return record(renamed, names, people.get(renamed.createdBy));
}
