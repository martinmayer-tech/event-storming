import { fileURLToPath } from "node:url";
import { Database } from "@hocuspocus/extension-database";
import pg from "pg";
import { isFormat, isStickyKind, type StickyKind } from "@event-storming/board-model";
import { summariseCanvas, summariseState, type CanvasSummary } from "./canvasSummary";
import type { Logger } from "./index";
import { applyMigrations } from "./migrate";
import { errorCode } from "./storageError";

export interface PostgresStorageOptions {
  databaseUrl: string;
  log: Logger;
}

/** A canvas summary with the time its stored state last changed (ADR-0181). */
export interface StoredSummary extends CanvasSummary {
  changedAt: Date;
}

/** Reads the summaries of stored canvases. A canvas with no stored state has no entry. */
export interface CanvasSummaryReader {
  read: (canvasIds: readonly string[]) => Promise<Map<string, StoredSummary>>;
}

/** The document store of the server and the summaries it keeps beside each state. */
export interface DocumentStore {
  extension: Database;
  summaries: CanvasSummaryReader;
}

export interface PostgresStorage extends DocumentStore {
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
    async store({ documentName, document, state }) {
      const summary = summariseCanvas(document);
      // A store with no change, such as after a REST read, keeps the time of the last change (ADR-0181).
      await query(
        documentName,
        `insert into canvas_documents (canvas_id, state, name, phase, preview) values ($1, $2, $3, $4, $5)
         on conflict (canvas_id) do update set state = excluded.state, name = excluded.name,
           phase = excluded.phase, preview = excluded.preview,
           updated_at = case when canvas_documents.state = excluded.state
                             then canvas_documents.updated_at else now() end`,
        [documentName, state, summary.name, summary.phase, summary.preview],
      );
      log({ event: "canvas-stored", canvasId: documentName, bytes: state.length });
    },
  });

  const summaries: CanvasSummaryReader = {
    async read(canvasIds) {
      const found = new Map<string, StoredSummary>();
      if (canvasIds.length === 0) return found;
      const result = await query<{
        canvas_id: string;
        name: string | null;
        phase: string | null;
        preview: string[] | null;
        updated_at: Date;
        state: Buffer | null;
      }>(
        "list",
        `select canvas_id, name, phase, preview, updated_at,
                case when name is null then state end as state
         from canvas_documents where canvas_id = any($1)`,
        [canvasIds],
      );
      for (const row of result.rows) {
        let summary: CanvasSummary;
        if (row.name === null || !isFormat(row.phase)) {
          // A row stored before the summary columns: read the state once and keep the result.
          summary = summariseState(row.state ?? new Uint8Array());
          await query(
            row.canvas_id,
            `update canvas_documents set name = $2, phase = $3, preview = $4
             where canvas_id = $1 and name is null`,
            [row.canvas_id, summary.name, summary.phase, summary.preview],
          ).catch(() => undefined);
        } else {
          const preview = (row.preview ?? []).filter((kind): kind is StickyKind => isStickyKind(kind));
          summary = { name: row.name, phase: row.phase, preview };
        }
        found.set(row.canvas_id, { ...summary, changedAt: row.updated_at });
      }
      return found;
    },
  };

  return {
    extension,
    summaries,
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
export function createMemoryDocumentStore(log: Logger, now: () => number = Date.now): DocumentStore {
  const states = new Map<string, Uint8Array>();
  const stored = new Map<string, StoredSummary>();
  const extension = new Database({
    async fetch({ documentName }) {
      const state = states.get(documentName) ?? null;
      log({ event: "canvas-loaded", canvasId: documentName, bytes: state?.length ?? 0 });
      return state;
    },
    async store({ documentName, document, state }) {
      const before = states.get(documentName);
      const changed = !before || !Buffer.from(before).equals(state);
      states.set(documentName, Uint8Array.from(state));
      const changedAt = changed ? new Date(now()) : (stored.get(documentName)?.changedAt ?? new Date(now()));
      stored.set(documentName, { ...summariseCanvas(document), changedAt });
      log({ event: "canvas-stored", canvasId: documentName, bytes: state.length });
    },
  });
  return {
    extension,
    summaries: {
      async read(canvasIds) {
        const found = new Map<string, StoredSummary>();
        for (const id of canvasIds) {
          const summary = stored.get(id);
          if (summary) found.set(id, { ...summary, preview: [...summary.preview] });
        }
        return found;
      },
    },
  };
}
