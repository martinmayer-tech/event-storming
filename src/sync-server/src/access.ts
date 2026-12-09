import type pg from "pg";
import type { Logger } from "./index";

export type Role = "owner" | "editor" | "viewer";

/** The verified identity of a caller, taken from the access token. */
export interface AccessUser {
  subject: string;
  email?: string;
  emailVerified: boolean;
}

export interface Member {
  subject: string;
  /** Lower case. Null when the token carried no verified email. */
  email: string | null;
  role: Role;
  addedAt: Date;
}

export interface CanvasAccess {
  members: Member[];
}

/** Canvas ownership and membership. The sync server owns this data (ADR-0014). */
export interface AccessStore {
  /**
   * Returns the caller's role on the canvas. Claims an unclaimed canvas for the caller as owner.
   * Returns null for a non-member.
   */
  resolveRole: (canvasId: string, user: AccessUser) => Promise<Role | null>;
  canvasExists: (canvasId: string) => Promise<boolean>;
  /** Members ordered by the time they joined. */
  listAccess: (canvasId: string) => Promise<CanvasAccess>;
}

export interface AccessStoreOptions {
  log: Logger;
}

/** The email kept on a member row: only a verified address, in lower case. */
function verifiedEmail(user: AccessUser): string | null {
  return user.emailVerified && user.email ? user.email.toLowerCase() : null;
}

/** Keeps access data in memory, for `SYNC_STORAGE=memory`. Same rules as the PostgreSQL store. */
export function createMemoryAccessStore(options: AccessStoreOptions): AccessStore {
  const { log } = options;
  const canvases = new Map<string, Map<string, Member>>();

  return {
    async resolveRole(canvasId, user) {
      let members = canvases.get(canvasId);
      if (!members) {
        members = new Map();
        members.set(user.subject, {
          subject: user.subject,
          email: verifiedEmail(user),
          role: "owner",
          addedAt: new Date(),
        });
        canvases.set(canvasId, members);
        log({ event: "canvas-claimed", canvasId, subject: user.subject });
        return "owner";
      }
      return members.get(user.subject)?.role ?? null;
    },
    async canvasExists(canvasId) {
      return canvases.has(canvasId);
    },
    async listAccess(canvasId) {
      return { members: [...(canvases.get(canvasId)?.values() ?? [])].map((m) => ({ ...m })) };
    },
  };
}

export interface PostgresAccessStoreOptions extends AccessStoreOptions {
  pool: pg.Pool;
}

function errorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : undefined;
}

/** Keeps access data in the `canvases`, `canvas_members` and `canvas_invites` tables (M-004). */
export function createPostgresAccessStore(options: PostgresAccessStoreOptions): AccessStore {
  const { pool, log } = options;

  /** Runs `work` in one transaction and logs the error code, never the message, on failure. */
  async function transaction<T>(canvasId: string, work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    let client: pg.PoolClient | undefined;
    try {
      client = await pool.connect();
      await client.query("begin");
      const result = await work(client);
      await client.query("commit");
      return result;
    } catch (error) {
      await client?.query("rollback").catch(() => undefined);
      log({ event: "storage-error", canvasId, code: errorCode(error) });
      throw error;
    } finally {
      client?.release();
    }
  }

  async function query<T extends pg.QueryResultRow>(
    canvasId: string,
    text: string,
    values: unknown[],
  ): Promise<pg.QueryResult<T>> {
    try {
      return await pool.query<T>(text, values);
    } catch (error) {
      log({ event: "storage-error", canvasId, code: errorCode(error) });
      throw error;
    }
  }

  return {
    async resolveRole(canvasId, user) {
      const member = await query<{ role: Role }>(
        canvasId,
        "select role from canvas_members where canvas_id = $1 and subject = $2",
        [canvasId, user.subject],
      );
      if (member.rows[0]) return member.rows[0].role;

      // The insert that wins the canvases row decides a race between first openers.
      const claimed = await transaction(canvasId, async (client) => {
        const inserted = await client.query(
          `insert into canvases (canvas_id, owner_subject) values ($1, $2)
           on conflict (canvas_id) do nothing`,
          [canvasId, user.subject],
        );
        if (inserted.rowCount !== 1) return false;
        await client.query(
          "insert into canvas_members (canvas_id, subject, email, role) values ($1, $2, $3, 'owner')",
          [canvasId, user.subject, verifiedEmail(user)],
        );
        return true;
      });
      if (claimed) {
        log({ event: "canvas-claimed", canvasId, subject: user.subject });
        return "owner";
      }
      return null;
    },
    async canvasExists(canvasId) {
      const result = await query(canvasId, "select 1 from canvases where canvas_id = $1", [canvasId]);
      return result.rowCount === 1;
    },
    async listAccess(canvasId) {
      const members = await query<{ subject: string; email: string | null; role: Role; added_at: Date }>(
        canvasId,
        `select subject, email, role, added_at from canvas_members
         where canvas_id = $1 order by added_at, subject`,
        [canvasId],
      );
      return {
        members: members.rows.map((row) => ({
          subject: row.subject,
          email: row.email,
          role: row.role,
          addedAt: row.added_at,
        })),
      };
    },
  };
}
