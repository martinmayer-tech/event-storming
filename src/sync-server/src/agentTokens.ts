import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type pg from "pg";
import type { InviteRole } from "./access";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

/** An agent token never holds the owner role (ADR-0019). */
export type AgentTokenRole = InviteRole;

/** The public record of an agent token. It never holds the token secret or the token hash. */
export interface AgentToken {
  id: string;
  name: string;
  role: AgentTokenRole;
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
  /** An integer from 1 to 365. Defaults to 90. */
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
  canvasId: string;
  role: AgentTokenRole;
  name: string;
  expiresAt: Date;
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
  /** Returns the active tokens of the canvas, oldest first. */
  list: (canvasId: string) => Promise<AgentToken[]>;
  /** Returns true when an active token of this canvas was revoked by this call. */
  revoke: (canvasId: string, tokenId: string) => Promise<boolean>;
  /** Revokes every active token that one person created, and returns them (ADR-0169). */
  revokeCreatedBy: (subject: string) => Promise<{ canvasId: string; tokenId: string }[]>;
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
export const DEFAULT_EXPIRES_IN_DAYS = 90;
export const MAX_EXPIRES_IN_DAYS = 365;
export const AGENT_TOKEN_PATTERN = /^esa_[A-Za-z0-9_-]{43}$/;

const SECRET_PREFIX = "esa_";
const SECRET_BYTES = 32;
const DAY_MS = 24 * 60 * 60 * 1000;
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

/** Checks the input and returns the expiry in days. Throws `invalid-input` on any breach. */
function checkInput(input: IssueAgentTokenInput): number {
  const days = input.expiresInDays ?? DEFAULT_EXPIRES_IN_DAYS;
  const valid =
    typeof input.name === "string" &&
    NAME_PATTERN.test(input.name) &&
    VISIBLE_CHARACTER.test(input.name) &&
    !LONE_SURROGATE.test(input.name) &&
    // A name never holds an email address, which every member would see (ADR-0130).
    !input.name.includes("@") &&
    ROLES.includes(input.role) &&
    Number.isInteger(days) &&
    days >= 1 &&
    days <= MAX_EXPIRES_IN_DAYS;
  if (!valid) throw new AgentTokenError("invalid-input");
  return days;
}

/** Builds a new token record with its secret and hash. */
function mint(input: IssueAgentTokenInput, now: Date): { token: AgentToken; secret: string; hash: Buffer } {
  const days = checkInput(input);
  const secret = newSecret();
  const token: AgentToken = {
    id: randomUUID(),
    name: input.name,
    role: input.role,
    createdBy: input.createdBy,
    createdAt: new Date(now.getTime()),
    expiresAt: new Date(now.getTime() + days * DAY_MS),
  };
  return { token, secret, hash: hashSecret(secret) };
}

/** Confirms a stored hash against the hash of the presented secret in constant time. */
function hashesMatch(stored: Buffer, presented: Buffer): boolean {
  return stored.length === presented.length && timingSafeEqual(stored, presented);
}

interface MemoryToken {
  canvasId: string;
  token: AgentToken;
  hash: Buffer;
  revokedAt: Date | null;
}

function isActive(entry: MemoryToken, now: Date): boolean {
  return entry.revokedAt === null && entry.token.expiresAt.getTime() > now.getTime();
}

/** Keeps agent tokens in memory, for `SYNC_STORAGE=memory`. They do not survive a restart. */
export function createMemoryAgentTokenStore(options: AgentTokenStoreOptions): AgentTokenStore {
  const { log } = options;
  const clock = options.now ?? (() => new Date());
  /** Keyed by the hex form of the token hash. */
  const byHash = new Map<string, MemoryToken>();
  const byId = new Map<string, MemoryToken>();

  function active(canvasId: string, now: Date): MemoryToken[] {
    return [...byId.values()].filter((entry) => entry.canvasId === canvasId && isActive(entry, now));
  }

  return {
    async issue(input) {
      const now = clock();
      const { token, secret, hash } = mint(input, now);
      // No await runs between the count and the insert, so concurrent issues cannot pass the limit.
      if (active(input.canvasId, now).length >= MAX_ACTIVE_AGENT_TOKENS) {
        throw new AgentTokenError("token-limit");
      }
      const entry: MemoryToken = { canvasId: input.canvasId, token, hash, revokedAt: null };
      byHash.set(hash.toString("hex"), entry);
      byId.set(token.id, entry);
      log({ event: "agent-token-issued", canvasId: input.canvasId, tokenId: token.id, role: token.role });
      return { token: { ...token }, secret };
    },
    async list(canvasId) {
      return active(canvasId, clock()).map((entry) => ({ ...entry.token }));
    },
    async revoke(canvasId, tokenId) {
      const now = clock();
      const entry = byId.get(tokenId);
      if (!entry || entry.canvasId !== canvasId || !isActive(entry, now)) return false;
      entry.revokedAt = now;
      log({ event: "agent-token-revoked", canvasId, tokenId });
      return true;
    },
    async revokeCreatedBy(subject) {
      const now = clock();
      const revoked: { canvasId: string; tokenId: string }[] = [];
      for (const entry of byId.values()) {
        if (entry.token.createdBy !== subject || !isActive(entry, now)) continue;
        entry.revokedAt = now;
        revoked.push({ canvasId: entry.canvasId, tokenId: entry.token.id });
        log({ event: "agent-token-revoked", canvasId: entry.canvasId, tokenId: entry.token.id });
      }
      return revoked;
    },
    async verify(secret) {
      if (typeof secret !== "string" || !AGENT_TOKEN_PATTERN.test(secret)) return null;
      const presented = hashSecret(secret);
      const entry = byHash.get(presented.toString("hex"));
      if (!entry || !hashesMatch(entry.hash, presented) || !isActive(entry, clock())) return null;
      const { token } = entry;
      return {
        tokenId: token.id,
        canvasId: entry.canvasId,
        role: token.role,
        name: token.name,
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
  canvas_id: string;
  name: string;
  role: AgentTokenRole;
  token_hash: Buffer;
  created_by: string;
  created_at: Date;
  expires_at: Date;
}

function toToken(row: TokenRow): AgentToken {
  return {
    id: row.token_id,
    name: row.name,
    role: row.role,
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

  return {
    async issue(input) {
      const now = clock();
      const { token, secret, hash } = mint(input, now);
      await transaction(input.canvasId, async (client) => {
        // Lock the canvas row so concurrent issues count the active tokens one at a time.
        const canvas = await client.query(
          "select 1 from canvases where canvas_id = $1 for update",
          [input.canvasId],
        );
        if (canvas.rowCount !== 1) throw new AgentTokenError("canvas-not-found");
        const count = await client.query<{ active: number }>(
          `select count(*)::int as active from agent_tokens
           where canvas_id = $1 and revoked_at is null and expires_at > $2`,
          [input.canvasId, now],
        );
        if ((count.rows[0]?.active ?? 0) >= MAX_ACTIVE_AGENT_TOKENS) {
          throw new AgentTokenError("token-limit");
        }
        await client.query(
          `insert into agent_tokens
             (token_id, canvas_id, name, role, token_hash, created_by, created_at, expires_at)
           values ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            token.id,
            input.canvasId,
            token.name,
            token.role,
            hash,
            token.createdBy,
            token.createdAt,
            token.expiresAt,
          ],
        );
      });
      log({ event: "agent-token-issued", canvasId: input.canvasId, tokenId: token.id, role: token.role });
      return { token, secret };
    },
    async list(canvasId) {
      const result = await query<TokenRow>(
        canvasId,
        `select token_id, canvas_id, name, role, created_by, created_at, expires_at
         from agent_tokens
         where canvas_id = $1 and revoked_at is null and expires_at > $2
         order by created_at, token_id`,
        [canvasId, clock()],
      );
      return result.rows.map(toToken);
    },
    async revoke(canvasId, tokenId) {
      if (!UUID_PATTERN.test(tokenId)) return false;
      const now = clock();
      const result = await query(
        canvasId,
        `update agent_tokens set revoked_at = $3
         where canvas_id = $1 and token_id = $2 and revoked_at is null and expires_at > $3`,
        [canvasId, tokenId, now],
      );
      if (result.rowCount !== 1) return false;
      log({ event: "agent-token-revoked", canvasId, tokenId });
      return true;
    },
    async revokeCreatedBy(subject) {
      const result = await query<{ canvas_id: string; token_id: string }>(
        "team",
        `update agent_tokens set revoked_at = $2
         where created_by = $1 and revoked_at is null and expires_at > $2
         returning canvas_id, token_id`,
        [subject, clock()],
      );
      const revoked = result.rows.map((row) => ({ canvasId: row.canvas_id, tokenId: row.token_id }));
      for (const token of revoked) log({ event: "agent-token-revoked", ...token });
      return revoked;
    },
    async verify(secret) {
      if (typeof secret !== "string" || !AGENT_TOKEN_PATTERN.test(secret)) return null;
      const presented = hashSecret(secret);
      const result = await query<TokenRow & { revoked_at: Date | null }>(
        undefined,
        `select token_id, canvas_id, name, role, token_hash, expires_at, revoked_at
         from agent_tokens where token_hash = $1`,
        [presented],
      );
      const row = result.rows[0];
      if (!row || !hashesMatch(row.token_hash, presented)) return null;
      if (row.revoked_at !== null || row.expires_at.getTime() <= clock().getTime()) return null;
      return {
        tokenId: row.token_id,
        canvasId: row.canvas_id,
        role: row.role,
        name: row.name,
        expiresAt: row.expires_at,
      };
    },
  };
}
