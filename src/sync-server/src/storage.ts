import { fileURLToPath } from "node:url";
import { Database } from "@hocuspocus/extension-database";
import pg from "pg";
import type { Logger } from "./index";
import { applyMigrations } from "./migrate";
import { errorCode } from "./storageError";

export interface PostgresStorageOptions {
  databaseUrl: string;
  log: Logger;
}

export interface PostgresStorage {
  extension: Database;
  /** The shared pool, for other stores on the same database such as the access store. */
  pool: pg.Pool;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

const MIGRATIONS_DIR = fileURLToPath(new URL("../migrations", import.meta.url));

/** Stores each canvas as one full Yjs state row in PostgreSQL. */
export function createPostgresStorage(options: PostgresStorageOptions): PostgresStorage {
  const { databaseUrl, log } = options;
  const pool = new pg.Pool({ connectionString: databaseUrl });
  // An idle client error must not crash the process. The next query reports it.
  pool.on("error", (error) => {
    log({ event: "storage-error", code: errorCode(error) });
  });

  async function query<T extends pg.QueryResultRow>(
    canvasId: string,
    text: string,
    values: unknown[],
  ): Promise<pg.QueryResult<T>> {
    try {
      return await pool.query<T>(text, values);
    } catch (error) {
      // Log the code only: the message can hold the connection string.
      log({ event: "storage-error", canvasId, code: errorCode(error) });
      throw error;
    }
  }

  const extension = new Database({
    async fetch({ documentName }) {
      const result = await query<{ state: Buffer }>(
        documentName,
        "select state from canvas_documents where canvas_id = $1",
        [documentName],
      );
      const state = result.rows[0]?.state ?? null;
      log({ event: "canvas-loaded", canvasId: documentName, bytes: state?.length ?? 0 });
      return state;
    },
    async store({ documentName, state }) {
      await query(
        documentName,
        `insert into canvas_documents (canvas_id, state) values ($1, $2)
         on conflict (canvas_id) do update set state = excluded.state, updated_at = now()`,
        [documentName, state],
      );
      log({ event: "canvas-stored", canvasId: documentName, bytes: state.length });
    },
  });

  return {
    extension,
    pool,
    async start() {
      try {
        await applyMigrations(pool, MIGRATIONS_DIR, log);
      } catch (error) {
        await pool.end().catch(() => undefined);
        throw error;
      }
    },
    stop: () => pool.end(),
  };
}

/**
 * Keeps each canvas as one full Yjs state in memory until a restart (ADR-0103).
 * Memory mode uses it, so a canvas survives its unload.
 */
export function createMemoryDocumentStore(log: Logger): Database {
  const states = new Map<string, Uint8Array>();
  return new Database({
    async fetch({ documentName }) {
      const state = states.get(documentName) ?? null;
      log({ event: "canvas-loaded", canvasId: documentName, bytes: state?.length ?? 0 });
      return state;
    },
    async store({ documentName, state }) {
      states.set(documentName, Uint8Array.from(state));
      log({ event: "canvas-stored", canvasId: documentName, bytes: state.length });
    },
  });
}
