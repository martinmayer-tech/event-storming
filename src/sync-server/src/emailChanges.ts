import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import type pg from "pg";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

/** How long an Owner's new email waits before it applies (0000161). */
export const EMAIL_CHANGE_DELAY_MS = 3 * 24 * 60 * 60 * 1000;

/** How often the server looks for changes that are due. */
export const EMAIL_CHANGE_CHECK_MS = 5 * 60 * 1000;

/** The shape of a block token: 32 random bytes in base64url. */
export const BLOCK_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export type EmailChangeStatus = "pending" | "applied" | "blocked";

/** An email change that waits for its time, so the old address can block it (0000161). */
export interface EmailChange {
  id: string;
  subject: string;
  oldEmail: string;
  newEmail: string;
  requestedBy: string;
  createdAt: Date;
  appliesAt: Date;
  status: EmailChangeStatus;
}

export interface EmailChangeRequest {
  subject: string;
  oldEmail: string;
  newEmail: string;
  requestedBy: string;
  now: Date;
}

/** The pending email changes. The sync server owns this data. */
export interface EmailChangeStore {
  /** Records a change and returns it with its block token. Replaces any pending change of the person. */
  request: (input: EmailChangeRequest) => Promise<{ change: EmailChange; token: string }>;
  /** Every pending change, one per person at most. */
  pending: () => Promise<EmailChange[]>;
  /** Pending changes whose time has come. */
  due: (now: Date) => Promise<EmailChange[]>;
  /** Blocks the pending change that the token belongs to. Returns null for an unknown or used token. */
  block: (token: string) => Promise<EmailChange | null>;
  /** Moves a change from `from` to `status`. Returns false when it no longer had status `from`. */
  settle: (id: string, status: "applied" | "blocked", from?: EmailChangeStatus) => Promise<boolean>;
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

function sameHash(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function newChange(input: EmailChangeRequest): { change: EmailChange; token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  const change: EmailChange = {
    id: randomUUID(),
    subject: input.subject,
    oldEmail: input.oldEmail,
    newEmail: input.newEmail,
    requestedBy: input.requestedBy,
    createdAt: input.now,
    appliesAt: new Date(input.now.getTime() + EMAIL_CHANGE_DELAY_MS),
    status: "pending",
  };
  return { change, token, hash: hashToken(token) };
}

/** Keeps email changes in memory, for `SYNC_STORAGE=memory`. Same rules as the PostgreSQL store. */
export function createMemoryEmailChangeStore(): EmailChangeStore {
  const rows = new Map<string, { change: EmailChange; hash: string }>();
  const copy = (change: EmailChange): EmailChange => ({ ...change });
  return {
    async request(input) {
      for (const [id, row] of rows) {
        if (row.change.subject === input.subject && row.change.status === "pending") rows.delete(id);
      }
      const { change, token, hash } = newChange(input);
      rows.set(change.id, { change, hash });
      return { change: copy(change), token };
    },
    async pending() {
      return [...rows.values()].filter((row) => row.change.status === "pending").map((row) => copy(row.change));
    },
    async due(now) {
      return [...rows.values()]
        .filter((row) => row.change.status === "pending" && row.change.appliesAt.getTime() <= now.getTime())
        .map((row) => copy(row.change));
    },
    async block(token) {
      const hash = hashToken(token);
      // Compare every row, so the time taken says nothing about the hashes held.
      let found: EmailChange | null = null;
      for (const row of rows.values()) {
        if (sameHash(row.hash, hash) && row.change.status === "pending") found = row.change;
      }
      if (!found) return null;
      found.status = "blocked";
      return copy(found);
    },
    async settle(id, status, from = "pending") {
      const row = rows.get(id);
      if (row?.change.status !== from) return false;
      row.change.status = status;
      return true;
    },
  };
}

interface Row {
  id: string;
  subject: string;
  old_email: string;
  new_email: string;
  requested_by: string;
  block_token_hash: string;
  created_at: Date;
  applies_at: Date;
  status: EmailChangeStatus;
}

function fromRow(row: Row): EmailChange {
  return {
    id: row.id,
    subject: row.subject,
    oldEmail: row.old_email,
    newEmail: row.new_email,
    requestedBy: row.requested_by,
    createdAt: row.created_at,
    appliesAt: row.applies_at,
    status: row.status,
  };
}

/** Keeps email changes in the `pending_email_changes` table of migration 007. */
export function createPostgresEmailChangeStore(options: { pool: pg.Pool; log: Logger }): EmailChangeStore {
  const { pool, log } = options;

  // Log the code only: the message can hold the connection string (ADR-0052).
  async function query<T extends pg.QueryResultRow>(text: string, values: unknown[]): Promise<pg.QueryResult<T>> {
    try {
      return await pool.query<T>(text, values);
    } catch (error) {
      log({ event: "storage-error", code: errorCode(error) });
      throw error;
    }
  }

  return {
    async request(input) {
      const { change, token, hash } = newChange(input);
      let client: pg.PoolClient | undefined;
      try {
        client = await pool.connect();
        await client.query("begin");
        await client.query("delete from pending_email_changes where subject = $1 and status = 'pending'", [
          input.subject,
        ]);
        await client.query(
          `insert into pending_email_changes
             (id, subject, old_email, new_email, requested_by, block_token_hash, created_at, applies_at, status)
           values ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')`,
          [change.id, change.subject, change.oldEmail, change.newEmail, change.requestedBy, hash, change.createdAt, change.appliesAt],
        );
        await client.query("commit");
      } catch (error) {
        await client?.query("rollback").catch(() => undefined);
        log({ event: "storage-error", code: errorCode(error) });
        throw error;
      } finally {
        client?.release();
      }
      return { change, token };
    },
    async pending() {
      const result = await query<Row>("select * from pending_email_changes where status = 'pending'", []);
      return result.rows.map(fromRow);
    },
    async due(now) {
      const result = await query<Row>(
        "select * from pending_email_changes where status = 'pending' and applies_at <= $1 order by applies_at",
        [now],
      );
      return result.rows.map(fromRow);
    },
    async block(token) {
      const hash = hashToken(token);
      const found = await query<Row>(
        "select * from pending_email_changes where block_token_hash = $1 and status = 'pending'",
        [hash],
      );
      const row = found.rows[0];
      if (!row || !sameHash(row.block_token_hash, hash)) return null;
      const updated = await query<Row>(
        "update pending_email_changes set status = 'blocked' where id = $1 and status = 'pending' returning *",
        [row.id],
      );
      const blocked = updated.rows[0];
      return blocked ? fromRow(blocked) : null;
    },
    async settle(id, status, from = "pending") {
      const result = await query("update pending_email_changes set status = $2 where id = $1 and status = $3", [
        id,
        status,
        from,
      ]);
      return (result.rowCount ?? 0) > 0;
    },
  };
}
