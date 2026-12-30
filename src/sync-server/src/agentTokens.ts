import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type pg from "pg";
import type { InviteRole } from "./access";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

/** An agent token never holds the owner role (ADR-0019). */
export type AgentTokenRole = InviteRole;

/** A canvas token works on one board. A team token creates boards and works on those alone (ADR-0194). */
export type AgentTokenScope = "canvas" | "team";

/** The public record of an agent token. It never holds the token secret or the token hash. */
export interface AgentToken {
  id: string;
  name: string;
  role: AgentTokenRole;
  scope: AgentTokenScope;
  /** The board of a canvas token. Null for a team token. */
  canvasId: string | null;
  /** The boards the token works on: its own board, or the boards a team token created. */
  canvases: string[];
  /** The OIDC `sub` claim of the owner who issued the token. */
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
}

export interface IssueAgentTokenInput {
  canvasId: string;
  name: string;
  role: AgentTokenRole;
  createdBy: string;
  /** An integer from 6 to 8760. Give at most one expiry field. The default is 7 days (ADR-0197). */
  expiresInHours?: number;
  /** One of the named choices in EXPIRY_CHOICES, such as "7d" or "6mo". */
  expiresIn?: string;
  /** An integer from 1 to 365, kept for older clients and mapped to hours. */
  expiresInDays?: number;
}

/** A team token that an Owner or Admin issues (ADR-0194). */
export interface IssueTeamAgentTokenInput {
  name: string;
  role: AgentTokenRole;
  createdBy: string;
  /** An integer from 6 to 8760. Give at most one expiry field. The default is 7 days (ADR-0197). */
  expiresInHours?: number;
  /** One of the named choices in EXPIRY_CHOICES, such as "7d" or "6mo". */
  expiresIn?: string;
  /** An integer from 1 to 365, kept for older clients and mapped to hours. */
  expiresInDays?: number;
}

export interface IssuedAgentToken {
  token: AgentToken;
  /** The token secret. The store returns it here once and keeps only its hash. */
  secret: string;
}

/** What a valid token secret grants. */
export interface VerifiedAgentToken {
  tokenId: string;
  scope: AgentTokenScope;
  /** The board of a canvas token. Null for a team token. */
  canvasId: string | null;
  /** The boards a team token created. A canvas token lists its own board. */
  canvases: string[];
  role: AgentTokenRole;
  name: string;
  /** The subject of the person who issued the token. */
  createdBy: string;
  expiresAt: Date;
}

/** Whether a listed token still works. An expired token stays in the lists for EXPIRED_LIST_DAYS (ADR-0211). */
export type AgentTokenStatus = "active" | "expired";

/** A token as the lists show it, with its status (ADR-0211). */
export interface ListedAgentToken extends AgentToken {
  status: AgentTokenStatus;
}

/** The expiry fields of a renewal. Give at most one. The default is 7 days, as for an issue (ADR-0197). */
export type RenewAgentTokenInput = Pick<IssueTeamAgentTokenInput, "expiresInHours" | "expiresIn" | "expiresInDays">;

/** A renewed token: its new secret, and whether it had expired before the renewal (ADR-0211). */
export interface RenewedAgentToken extends IssuedAgentToken {
  wasExpired: boolean;
}

/** A revoked token and the boards whose connections it held. */
export interface RevokedAgentToken {
  tokenId: string;
  canvasIds: string[];
}

export type AgentTokenErrorReason =
  /** The canvas already holds the maximum number of active tokens. Maps to 409 `token-limit`. */
  | "token-limit"
  /** The name, role, or expiry breaks the rules. Maps to 400 `invalid-body`. */
  | "invalid-input"
  /** The canvas has no row, so no token can bind to it. */
  | "canvas-not-found";

/** A refusal from the agent token store. It never carries a secret or a hash. */
export class AgentTokenError extends Error {
  readonly reason: AgentTokenErrorReason;

  constructor(reason: AgentTokenErrorReason) {
    super(reason);
    this.name = "AgentTokenError";
    this.reason = reason;
  }
}

/** Agent tokens bound to one canvas and one role. The sync server owns this data (ADR-0019). */
export interface AgentTokenStore {
  /** Issues a token. Throws `AgentTokenError` for bad input or a full canvas. */
  issue: (input: IssueAgentTokenInput) => Promise<IssuedAgentToken>;
  /** Returns the active and recently expired tokens of the canvas, oldest first (ADR-0211). */
  list: (canvasId: string) => Promise<ListedAgentToken[]>;
  /** Returns true when a token of this canvas that was not revoked was revoked by this call. */
  revoke: (canvasId: string, tokenId: string) => Promise<boolean>;
  /** Revokes every token that one person created and nobody revoked, of either scope, and returns them (ADR-0169). */
  revokeCreatedBy: (subject: string) => Promise<RevokedAgentToken[]>;
  /** Issues a team token. Throws `AgentTokenError` for bad input or a full team (ADR-0194). */
  issueTeam: (input: IssueTeamAgentTokenInput) => Promise<IssuedAgentToken>;
  /** Every active and recently expired token of the server, canvas and team, oldest first (ADR-0194, ADR-0211). */
  listAll: () => Promise<ListedAgentToken[]>;
  /** Revokes a token of either scope that nobody revoked. Returns the boards to close, or null for no such token. */
  revokeAny: (tokenId: string) => Promise<{ canvasIds: string[] } | null>;
  /**
   * Gives a token that nobody revoked a new secret and a new expiry (ADR-0211). The id, name, role,
   * scope, issuer, and boards stay, and the old secret stops at once. A canvas id limits the call to
   * the tokens of that board. Returns null for no such token. Throws `invalid-input` for a bad expiry,
   * and `token-limit` when an expired token would pass the active token limit.
   */
  renew: (tokenId: string, input: RenewAgentTokenInput, canvasId?: string) => Promise<RenewedAgentToken | null>;
  /**
   * Gives a token that nobody revoked a new name (ADR-0215). The secret, role, expiry, scope, issuer, and
   * boards stay. A canvas id limits the call to the tokens of that board. Returns the renamed token, or
   * null for no such token. Throws `invalid-input` for a name that breaks the rules of a new token.
   */
  rename: (tokenId: string, name: string, canvasId?: string) => Promise<ListedAgentToken | null>;
  /**
   * Records a board that an active team token created, so the token may work on it. Returns false
   * for a canvas token, an inactive token, or a token at MAX_TEAM_TOKEN_BOARDS.
   */
  addCanvas: (tokenId: string, canvasId: string) => Promise<boolean>;
  /** Returns the grant of an active token, or null for any other secret. */
  verify: (secret: string) => Promise<VerifiedAgentToken | null>;
}

export interface AgentTokenStoreOptions {
  log: Logger;
  /** The clock for expiry. Defaults to the system clock. */
  now?: () => Date;
}

/** A canvas holds at most this many active tokens. */
export const MAX_ACTIVE_AGENT_TOKENS = 20;
/** The team holds at most this many active team tokens (ADR-0194). */
export const MAX_ACTIVE_TEAM_TOKENS = 20;
/** A team token creates at most this many boards (ADR-0194). */
export const MAX_TEAM_TOKEN_BOARDS = 100;
export const MAX_EXPIRES_IN_DAYS = 365;
/** The lists show an expired token for this many days after it ends (ADR-0211). */
export const EXPIRED_LIST_DAYS = 90;
/** The range of a token lifetime in hours, and the default of 7 days (ADR-0197). */
export const MIN_EXPIRES_IN_HOURS = 6;
export const MAX_EXPIRES_IN_HOURS = 8760;
export const DEFAULT_EXPIRES_IN_HOURS = 168;
/** The named lifetimes a client may send as `expiresIn`. A month counts as 730 hours, so 12 months is 365 days. */
export const EXPIRY_CHOICES: readonly { id: string; hours: number }[] = [
  { id: "6h", hours: 6 },
  { id: "12h", hours: 12 },
  { id: "1d", hours: 24 },
  { id: "3d", hours: 72 },
  { id: "7d", hours: 168 },
  { id: "14d", hours: 336 },
  { id: "30d", hours: 720 },
  { id: "60d", hours: 1440 },
  { id: "90d", hours: 2160 },
  { id: "6mo", hours: 4380 },
  { id: "12mo", hours: 8760 },
];
export const AGENT_TOKEN_PATTERN = /^esa_[A-Za-z0-9_-]{43}$/;

const SECRET_PREFIX = "esa_";
const SECRET_BYTES = 32;
const HOUR_MS = 60 * 60 * 1000;
const EXPIRED_LIST_MS = EXPIRED_LIST_DAYS * 24 * HOUR_MS;
const NAME_PATTERN = /^\P{Cc}{1,64}$/u;
/**
 * A code point a panel can show. Whitespace, separators, format characters, combining marks,
 * the Hangul fillers, and the blank Braille pattern do not count (ADR-0086).
 */
const VISIBLE_CHARACTER = /[^\p{White_Space}\p{Z}\p{Cf}\p{Cc}\p{M}\u115F\u1160\u2800\u3164\uFFA0]/u;
/** A lone surrogate. PostgreSQL text cannot hold it, so a stored name would differ (ADR-0100). */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ROLES: readonly string[] = ["editor", "viewer"];

/** Returns the SHA-256 hash of a token secret as 32 bytes. */
function hashSecret(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

function newSecret(): string {
  return SECRET_PREFIX + randomBytes(SECRET_BYTES).toString("base64url");
}

/**
 * Returns the lifetime in hours from the one expiry field the input holds, or the default.
 * Throws `invalid-input` for two fields at once or a value out of range.
 */
export function expiryHours(input: Pick<IssueTeamAgentTokenInput, "expiresInHours" | "expiresIn" | "expiresInDays">): number {
  const given = (["expiresInHours", "expiresIn", "expiresInDays"] as const).filter((key) => input[key] !== undefined);
  if (given.length > 1) throw new AgentTokenError("invalid-input");
  const { expiresInHours: hours, expiresIn: named, expiresInDays: days } = input;
  if (hours !== undefined) {
    if (Number.isInteger(hours) && hours >= MIN_EXPIRES_IN_HOURS && hours <= MAX_EXPIRES_IN_HOURS) return hours;
  } else if (named !== undefined) {
    const choice = EXPIRY_CHOICES.find((option) => option.id === named);
    if (choice) return choice.hours;
  } else if (days !== undefined) {
    if (Number.isInteger(days) && days >= 1 && days <= MAX_EXPIRES_IN_DAYS) return Math.min(days * 24, MAX_EXPIRES_IN_HOURS);
  } else {
    return DEFAULT_EXPIRES_IN_HOURS;
  }
  throw new AgentTokenError("invalid-input");
}

/** True for a token name that a panel can show: 1 to 64 code points, visible, and with no `@`. */
export function isAgentTokenName(name: unknown): name is string {
  return (
    typeof name === "string" &&
    NAME_PATTERN.test(name) &&
    VISIBLE_CHARACTER.test(name) &&
    !LONE_SURROGATE.test(name) &&
    // A name never holds an email address, which every member would see (ADR-0130).
    !name.includes("@")
  );
}

/** Checks the input and returns the expiry in hours. Throws `invalid-input` on any breach. */
function checkInput(input: IssueTeamAgentTokenInput): number {
  const hours = expiryHours(input);
  const valid = isAgentTokenName(input.name) && ROLES.includes(input.role);
  if (!valid) throw new AgentTokenError("invalid-input");
  return hours;
}

/** Builds a new token record with its secret and hash. A canvas id makes a canvas token. */
function mint(
  input: IssueTeamAgentTokenInput & { canvasId?: string },
  now: Date,
): { token: AgentToken; secret: string; hash: Buffer } {
  const hours = checkInput(input);
  const secret = newSecret();
  const canvasId = input.canvasId ?? null;
  const token: AgentToken = {
    id: randomUUID(),
    name: input.name,
    role: input.role,
    scope: canvasId === null ? "team" : "canvas",
    canvasId,
    canvases: canvasId === null ? [] : [canvasId],
    createdBy: input.createdBy,
    createdAt: new Date(now.getTime()),
    expiresAt: new Date(now.getTime() + hours * HOUR_MS),
  };
  return { token, secret, hash: hashSecret(secret) };
}

/** Confirms a stored hash against the hash of the presented secret in constant time. */
function hashesMatch(stored: Buffer, presented: Buffer): boolean {
  return stored.length === presented.length && timingSafeEqual(stored, presented);
}

interface MemoryToken {
  token: AgentToken;
  hash: Buffer;
  revokedAt: Date | null;
}

function isActive(entry: MemoryToken, now: Date): boolean {
  return entry.revokedAt === null && entry.token.expiresAt.getTime() > now.getTime();
}

/** True for a token that nobody revoked and that is active or ended in the last EXPIRED_LIST_DAYS. */
function isListed(entry: MemoryToken, now: Date): boolean {
  return entry.revokedAt === null && entry.token.expiresAt.getTime() > now.getTime() - EXPIRED_LIST_MS;
}

function statusAt(expiresAt: Date, now: Date): AgentTokenStatus {
  return expiresAt.getTime() > now.getTime() ? "active" : "expired";
}

/** Keeps agent tokens in memory, for `SYNC_STORAGE=memory`. They do not survive a restart. */
export function createMemoryAgentTokenStore(options: AgentTokenStoreOptions): AgentTokenStore {
  const { log } = options;
  const clock = options.now ?? (() => new Date());
  /** Keyed by the hex form of the token hash. */
  const byHash = new Map<string, MemoryToken>();
  const byId = new Map<string, MemoryToken>();

  function active(canvasId: string | null, now: Date): MemoryToken[] {
    return [...byId.values()].filter((entry) => entry.token.canvasId === canvasId && isActive(entry, now));
  }

  const copy = (token: AgentToken): AgentToken => ({ ...token, canvases: [...token.canvases] });
  const listed = (token: AgentToken, now: Date): ListedAgentToken => ({ ...copy(token), status: statusAt(token.expiresAt, now) });

  function store(token: AgentToken, hash: Buffer): void {
    const entry: MemoryToken = { token, hash, revokedAt: null };
    byHash.set(hash.toString("hex"), entry);
    byId.set(token.id, entry);
    log({ event: "agent-token-issued", canvasId: token.canvasId ?? "team", tokenId: token.id, role: token.role });
  }

  function end(entry: MemoryToken, now: Date): string[] {
    entry.revokedAt = now;
    log({ event: "agent-token-revoked", canvasId: entry.token.canvasId ?? "team", tokenId: entry.token.id });
    return [...entry.token.canvases];
  }

  return {
    async issue(input) {
      const now = clock();
      const { token, secret, hash } = mint(input, now);
      // No await runs between the count and the insert, so concurrent issues cannot pass the limit.
      if (active(input.canvasId, now).length >= MAX_ACTIVE_AGENT_TOKENS) {
        throw new AgentTokenError("token-limit");
      }
      store(token, hash);
      return { token: copy(token), secret };
    },
    async issueTeam(input) {
      const now = clock();
      const { token, secret, hash } = mint({ ...input, canvasId: undefined }, now);
      if (active(null, now).length >= MAX_ACTIVE_TEAM_TOKENS) throw new AgentTokenError("token-limit");
      store(token, hash);
      return { token: copy(token), secret };
    },
    async list(canvasId) {
      const now = clock();
      return [...byId.values()]
        .filter((entry) => entry.token.canvasId === canvasId && isListed(entry, now))
        .map((entry) => listed(entry.token, now));
    },
    async listAll() {
      const now = clock();
      return [...byId.values()].filter((entry) => isListed(entry, now)).map((entry) => listed(entry.token, now));
    },
    async revoke(canvasId, tokenId) {
      const now = clock();
      const entry = byId.get(tokenId);
      if (!entry || entry.token.canvasId !== canvasId || entry.revokedAt !== null) return false;
      end(entry, now);
      return true;
    },
    async revokeAny(tokenId) {
      const now = clock();
      const entry = byId.get(tokenId);
      if (!entry || entry.revokedAt !== null) return null;
      return { canvasIds: end(entry, now) };
    },
    async renew(tokenId, input, canvasId) {
      const now = clock();
      const entry = byId.get(tokenId);
      if (!entry || entry.revokedAt !== null) return null;
      if (canvasId !== undefined && entry.token.canvasId !== canvasId) return null;
      const hours = expiryHours(input);
      const wasExpired = !isActive(entry, now);
      const limit = entry.token.scope === "team" ? MAX_ACTIVE_TEAM_TOKENS : MAX_ACTIVE_AGENT_TOKENS;
      // No await runs between the count and the change, so concurrent renewals cannot pass the limit.
      if (wasExpired && active(entry.token.canvasId, now).length >= limit) throw new AgentTokenError("token-limit");
      const secret = newSecret();
      const hash = hashSecret(secret);
      byHash.delete(entry.hash.toString("hex"));
      entry.hash = hash;
      byHash.set(hash.toString("hex"), entry);
      entry.token.expiresAt = new Date(now.getTime() + hours * HOUR_MS);
      log({ event: "agent-token-renewed", canvasId: entry.token.canvasId ?? "team", tokenId, expired: wasExpired });
      return { token: copy(entry.token), secret, wasExpired };
    },
    async rename(tokenId, name, canvasId) {
      if (!isAgentTokenName(name)) throw new AgentTokenError("invalid-input");
      const entry = byId.get(tokenId);
      if (!entry || entry.revokedAt !== null) return null;
      if (canvasId !== undefined && entry.token.canvasId !== canvasId) return null;
      entry.token.name = name;
      log({ event: "agent-token-renamed", canvasId: entry.token.canvasId ?? "team", tokenId });
      return listed(entry.token, clock());
    },
    async revokeCreatedBy(subject) {
      const now = clock();
      const revoked: RevokedAgentToken[] = [];
      for (const entry of byId.values()) {
        if (entry.token.createdBy !== subject || entry.revokedAt !== null) continue;
        revoked.push({ tokenId: entry.token.id, canvasIds: end(entry, now) });
      }
      return revoked;
    },
    async addCanvas(tokenId, canvasId) {
      const entry = byId.get(tokenId);
      if (!entry || entry.token.scope !== "team" || !isActive(entry, clock())) return false;
      if (entry.token.canvases.includes(canvasId)) return true;
      if (entry.token.canvases.length >= MAX_TEAM_TOKEN_BOARDS) return false;
      entry.token.canvases.push(canvasId);
      return true;
    },
    async verify(secret) {
      if (typeof secret !== "string" || !AGENT_TOKEN_PATTERN.test(secret)) return null;
      const presented = hashSecret(secret);
      const entry = byHash.get(presented.toString("hex"));
      if (!entry || !hashesMatch(entry.hash, presented) || !isActive(entry, clock())) return null;
      const { token } = entry;
      return {
        tokenId: token.id,
        scope: token.scope,
        canvasId: token.canvasId,
        canvases: [...token.canvases],
        role: token.role,
        name: token.name,
        createdBy: token.createdBy,
        expiresAt: new Date(token.expiresAt.getTime()),
      };
    },
  };
}

export interface PostgresAgentTokenStoreOptions extends AgentTokenStoreOptions {
  pool: pg.Pool;
}

interface TokenRow {
  token_id: string;
  canvas_id: string | null;
  scope: AgentTokenScope;
  /** The boards of a team token, from agent_token_canvases. */
  canvases: string[] | null;
  name: string;
  role: AgentTokenRole;
  token_hash: Buffer;
  created_by: string;
  created_at: Date;
  expires_at: Date;
}

function canvasesOf(row: TokenRow): string[] {
  if (row.canvas_id !== null) return [row.canvas_id];
  return [...(row.canvases ?? [])].sort();
}

function toListed(row: TokenRow, now: Date): ListedAgentToken {
  return { ...toToken(row), status: statusAt(row.expires_at, now) };
}

function toToken(row: TokenRow): AgentToken {
  return {
    id: row.token_id,
    name: row.name,
    role: row.role,
    scope: row.scope,
    canvasId: row.canvas_id,
    canvases: canvasesOf(row),
    createdBy: row.created_by,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

/** Keeps agent tokens in the `agent_tokens` table (M-005). The table holds only token hashes. */
export function createPostgresAgentTokenStore(options: PostgresAgentTokenStoreOptions): AgentTokenStore {
  const { pool, log } = options;
  const clock = options.now ?? (() => new Date());

  /** Logs the error code, never the message, of a database failure. */
  function logFailure(canvasId: string | undefined, error: unknown): void {
    if (error instanceof AgentTokenError) return;
    log({ event: "storage-error", canvasId, code: errorCode(error) });
  }

  /** Runs `work` in one transaction. */
  async function transaction<T>(
    canvasId: string,
    work: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    let client: pg.PoolClient | undefined;
    try {
      client = await pool.connect();
      await client.query("begin");
      const result = await work(client);
      await client.query("commit");
      return result;
    } catch (error) {
      await client?.query("rollback").catch(() => undefined);
      logFailure(canvasId, error);
      throw error;
    } finally {
      client?.release();
    }
  }

  async function query<T extends pg.QueryResultRow>(
    canvasId: string | undefined,
    text: string,
    values: unknown[],
  ): Promise<pg.QueryResult<T>> {
    try {
      return await pool.query<T>(text, values);
    } catch (error) {
      logFailure(canvasId, error);
      throw error;
    }
  }

  /** The columns of a token row, with the boards of a team token as an array. */
  const SELECT = `select t.token_id, t.canvas_id, t.scope, t.name, t.role, t.created_by, t.created_at, t.expires_at,
      (select array_agg(c.canvas_id order by c.canvas_id) from agent_token_canvases c where c.token_id = t.token_id) as canvases
    from agent_tokens t`;

  /** Inserts a minted token. A canvas token locks its canvas row, a team token the team lock, so counts run one at a time. */
  async function insert(token: AgentToken, hash: Buffer, now: Date): Promise<void> {
    await transaction(token.canvasId ?? "team", async (client) => {
      if (token.canvasId !== null) {
        const canvas = await client.query("select 1 from canvases where canvas_id = $1 for update", [token.canvasId]);
        if (canvas.rowCount !== 1) throw new AgentTokenError("canvas-not-found");
      } else {
        await client.query("select pg_advisory_xact_lock(hashtextextended('team-agent-tokens', 0))");
      }
      const count = await client.query<{ active: number }>(
        `select count(*)::int as active from agent_tokens
         where canvas_id is not distinct from $1 and revoked_at is null and expires_at > $2`,
        [token.canvasId, now],
      );
      const limit = token.canvasId === null ? MAX_ACTIVE_TEAM_TOKENS : MAX_ACTIVE_AGENT_TOKENS;
      if ((count.rows[0]?.active ?? 0) >= limit) throw new AgentTokenError("token-limit");
      await client.query(
        `insert into agent_tokens
           (token_id, canvas_id, scope, name, role, token_hash, created_by, created_at, expires_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [token.id, token.canvasId, token.scope, token.name, token.role, hash, token.createdBy, token.createdAt, token.expiresAt],
      );
    });
    log({ event: "agent-token-issued", canvasId: token.canvasId ?? "team", tokenId: token.id, role: token.role });
  }

  /** Ends the tokens that match the condition and that nobody revoked, and returns each with its boards. */
  async function end(condition: string, values: unknown[]): Promise<RevokedAgentToken[]> {
    const now = clock();
    const result = await query<TokenRow>(
      "team",
      `with ended as (
         update agent_tokens set revoked_at = $1
         where ${condition} and revoked_at is null
         returning token_id, canvas_id, scope
       )
       select e.token_id, e.canvas_id, e.scope,
         (select array_agg(c.canvas_id order by c.canvas_id) from agent_token_canvases c where c.token_id = e.token_id) as canvases
       from ended e`,
      [now, ...values],
    );
    const revoked = result.rows.map((row) => ({ tokenId: row.token_id, canvasIds: canvasesOf(row) }));
    for (const row of result.rows) log({ event: "agent-token-revoked", canvasId: row.canvas_id ?? "team", tokenId: row.token_id });
    return revoked;
  }

  return {
    async issue(input) {
      const now = clock();
      const { token, secret, hash } = mint(input, now);
      await insert(token, hash, now);
      return { token, secret };
    },
    async issueTeam(input) {
      const now = clock();
      const { token, secret, hash } = mint({ ...input, canvasId: undefined }, now);
      await insert(token, hash, now);
      return { token, secret };
    },
    async list(canvasId) {
      const now = clock();
      const result = await query<TokenRow>(
        canvasId,
        `${SELECT} where t.canvas_id = $1 and t.revoked_at is null and t.expires_at > $2
         order by t.created_at, t.token_id`,
        [canvasId, new Date(now.getTime() - EXPIRED_LIST_MS)],
      );
      return result.rows.map((row) => toListed(row, now));
    },
    async listAll() {
      const now = clock();
      const result = await query<TokenRow>(
        "team",
        `${SELECT} where t.revoked_at is null and t.expires_at > $1 order by t.created_at, t.token_id`,
        [new Date(now.getTime() - EXPIRED_LIST_MS)],
      );
      return result.rows.map((row) => toListed(row, now));
    },
    async renew(tokenId, input, canvasId) {
      if (!UUID_PATTERN.test(tokenId)) return null;
      const hours = expiryHours(input);
      const now = clock();
      // Read the scope first, so the lock order matches an issue: the board or team lock, then the row.
      const found = await query<{ canvas_id: string | null }>(
        canvasId,
        "select canvas_id from agent_tokens where token_id = $1 and revoked_at is null",
        [tokenId],
      );
      const owner = found.rows[0];
      if (!owner || (canvasId !== undefined && owner.canvas_id !== canvasId)) return null;
      const secret = newSecret();
      const hash = hashSecret(secret);
      const expiresAt = new Date(now.getTime() + hours * HOUR_MS);
      const renewed = await transaction(owner.canvas_id ?? "team", async (client) => {
        if (owner.canvas_id !== null) {
          await client.query("select 1 from canvases where canvas_id = $1 for update", [owner.canvas_id]);
        } else {
          await client.query("select pg_advisory_xact_lock(hashtextextended('team-agent-tokens', 0))");
        }
        const row = await client.query<{ expires_at: Date }>(
          `select expires_at from agent_tokens
           where token_id = $1 and revoked_at is null and canvas_id is not distinct from $2 for update`,
          [tokenId, owner.canvas_id],
        );
        const current = row.rows[0];
        if (!current) return null;
        const wasExpired = current.expires_at.getTime() <= now.getTime();
        if (wasExpired) {
          const count = await client.query<{ active: number }>(
            `select count(*)::int as active from agent_tokens
             where canvas_id is not distinct from $1 and revoked_at is null and expires_at > $2`,
            [owner.canvas_id, now],
          );
          const limit = owner.canvas_id === null ? MAX_ACTIVE_TEAM_TOKENS : MAX_ACTIVE_AGENT_TOKENS;
          if ((count.rows[0]?.active ?? 0) >= limit) throw new AgentTokenError("token-limit");
        }
        const updated = await client.query<TokenRow>(
          `with changed as (
             update agent_tokens set token_hash = $2, expires_at = $3 where token_id = $1
             returning token_id, canvas_id, scope, name, role, created_by, created_at, expires_at
           )
           select ch.*, (select array_agg(c.canvas_id order by c.canvas_id)
             from agent_token_canvases c where c.token_id = ch.token_id) as canvases
           from changed ch`,
          [tokenId, hash, expiresAt],
        );
        const changed = updated.rows[0];
        return changed ? { token: toToken(changed), wasExpired } : null;
      });
      if (!renewed) return null;
      log({ event: "agent-token-renewed", canvasId: renewed.token.canvasId ?? "team", tokenId, expired: renewed.wasExpired });
      return { ...renewed, secret };
    },
    async rename(tokenId, name, canvasId) {
      if (!isAgentTokenName(name)) throw new AgentTokenError("invalid-input");
      if (!UUID_PATTERN.test(tokenId)) return null;
      const now = clock();
      // A board's call reaches only that board's tokens. The name alone changes, so no limit applies.
      const result = await query<TokenRow>(
        canvasId ?? "team",
        `with changed as (
           update agent_tokens set name = $2
           where token_id = $1 and revoked_at is null and ($3::text is null or canvas_id = $3)
           returning token_id, canvas_id, scope, name, role, created_by, created_at, expires_at
         )
         select ch.*, (select array_agg(c.canvas_id order by c.canvas_id)
           from agent_token_canvases c where c.token_id = ch.token_id) as canvases
         from changed ch`,
        [tokenId, name, canvasId ?? null],
      );
      const row = result.rows[0];
      if (!row) return null;
      log({ event: "agent-token-renamed", canvasId: row.canvas_id ?? "team", tokenId });
      return toListed(row, now);
    },
    async revoke(canvasId, tokenId) {
      if (!UUID_PATTERN.test(tokenId)) return false;
      return (await end("canvas_id = $2 and token_id = $3", [canvasId, tokenId])).length === 1;
    },
    async revokeAny(tokenId) {
      if (!UUID_PATTERN.test(tokenId)) return null;
      const [revoked] = await end("token_id = $2", [tokenId]);
      return revoked ? { canvasIds: revoked.canvasIds } : null;
    },
    async revokeCreatedBy(subject) {
      return end("created_by = $2", [subject]);
    },
    async addCanvas(tokenId, canvasId) {
      if (!UUID_PATTERN.test(tokenId)) return false;
      const now = clock();
      return transaction(canvasId, async (client) => {
        // Lock the token row, so two boards at once cannot pass the cap.
        const token = await client.query(
          `select 1 from agent_tokens
           where token_id = $1 and scope = 'team' and revoked_at is null and expires_at > $2 for update`,
          [tokenId, now],
        );
        if (token.rowCount !== 1) return false;
        const count = await client.query<{ boards: number }>(
          "select count(*)::int as boards from agent_token_canvases where token_id = $1",
          [tokenId],
        );
        if ((count.rows[0]?.boards ?? 0) >= MAX_TEAM_TOKEN_BOARDS) return false;
        await client.query(
          "insert into agent_token_canvases (token_id, canvas_id) values ($1, $2) on conflict do nothing",
          [tokenId, canvasId],
        );
        return true;
      });
    },
    async verify(secret) {
      if (typeof secret !== "string" || !AGENT_TOKEN_PATTERN.test(secret)) return null;
      const presented = hashSecret(secret);
      const result = await query<TokenRow & { token_hash: Buffer; revoked_at: Date | null }>(
        undefined,
        `select t.token_id, t.canvas_id, t.scope, t.name, t.role, t.token_hash, t.created_by, t.expires_at, t.revoked_at,
           (select array_agg(c.canvas_id order by c.canvas_id) from agent_token_canvases c where c.token_id = t.token_id) as canvases
         from agent_tokens t where t.token_hash = $1`,
        [presented],
      );
      const row = result.rows[0];
      if (!row || !hashesMatch(row.token_hash, presented)) return null;
      if (row.revoked_at !== null || row.expires_at.getTime() <= clock().getTime()) return null;
      return {
        tokenId: row.token_id,
        scope: row.scope,
        canvasId: row.canvas_id,
        canvases: canvasesOf(row),
        role: row.role,
        name: row.name,
        createdBy: row.created_by,
        expiresAt: row.expires_at,
      };
    },
  };
}
