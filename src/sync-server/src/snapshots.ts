import { createHash, randomUUID } from "node:crypto";
import {
  FORMATS,
  MAX_SNAPSHOTS,
  MAX_SNAPSHOT_BYTES,
  WORKSHOP_ROOT,
  automaticSnapshotName,
  formatOf,
  isWorkshopStep,
  listConnectors,
  listItems,
  listFrames,
  listLanes,
  listStickies,
  readWorkshop,
  snapshotState,
  type Format,
  type WorkshopStep,
} from "@event-storming/board-model";
import { isTransactionOrigin } from "@hocuspocus/server";
import type pg from "pg";
import type * as Y from "yjs";
import type { Logger } from "./index";
import { errorCode } from "./storageError";
import { nameOf as originName } from "./history";

/**
 * Board snapshots (ADR-0210). A snapshot store keeps the Yjs state of a board at one moment, per canvas,
 * with who saved it and at which workshop step. The snapshot recorder saves one on its own when the
 * facilitator moves the workshop to another step.
 */

/** Who saved a snapshot. The subject stays on the server and decides who may delete it. */
export interface SnapshotSaver {
  kind: "human" | "agent";
  subject: string;
  /** The display name, from verified data only (ADR-0023). */
  name: string;
}

/** A snapshot as the routes list it. */
export interface SnapshotMeta {
  id: string;
  name: string;
  /** The workshop step the board stood at, or null. */
  step: WorkshopStep | null;
  format: Format;
  /** True for a snapshot that a step change saved on its own. */
  automatic: boolean;
  /** An ISO-8601 time. */
  createdAt: string;
  createdBy: SnapshotSaver;
  /** The stickies on the board. */
  stickies: number;
  /** The size of the stored state. */
  bytes: number;
}

/** A stored snapshot with its state and the fingerprint of its board. */
export interface StoredSnapshot extends SnapshotMeta {
  state: Uint8Array;
  hash: string;
}

export type NewSnapshot = Omit<StoredSnapshot, "id" | "createdAt" | "bytes"> & { canvasId: string };

/** The result of a save: the new snapshot, or `full` when the canvas holds MAX_SNAPSHOTS. */
export type CreateResult = { ok: true; snapshot: SnapshotMeta } | { ok: false; reason: "full" };

export interface SnapshotStore {
  /**
   * Saves a snapshot. At the cap, `replaceAutomatic` deletes the oldest automatic snapshot first. With no
   * automatic snapshot to replace, or without the option, the save answers `full`.
   */
  create: (input: NewSnapshot, options?: { replaceAutomatic?: boolean }) => Promise<CreateResult>;
  /** The snapshots of a canvas, newest first, with no state. */
  list: (canvasId: string) => Promise<SnapshotMeta[]>;
  get: (canvasId: string, id: string) => Promise<StoredSnapshot | null>;
  /** The fingerprint of the newest snapshot, or null when the canvas has none. */
  latestHash: (canvasId: string) => Promise<string | null>;
  /** Deletes a snapshot. False when the canvas holds no such snapshot. */
  remove: (canvasId: string, id: string) => Promise<boolean>;
}

/**
 * The fingerprint of a board's content: its stickies, lanes, frames, connectors, and items. A board with
 * no items keeps the fingerprint it had before ADR-0240, so no extra snapshot follows the upgrade.
 */
export function boardHash(doc: Y.Doc): string {
  const items = listItems(doc);
  const parts: unknown[] = [listStickies(doc), listLanes(doc), listFrames(doc), listConnectors(doc)];
  if (items.length > 0) parts.push(items);
  const content = JSON.stringify(parts);
  return createHash("sha256").update(content).digest("hex");
}

/** The snapshot of a board as it stands, ready for the store. */
export function snapshotOf(
  doc: Y.Doc,
  input: { canvasId: string; name: string; automatic: boolean; createdBy: SnapshotSaver; step?: WorkshopStep | null },
): NewSnapshot {
  return {
    canvasId: input.canvasId,
    name: input.name,
    step: input.step === undefined ? readWorkshop(doc).step : input.step,
    format: formatOf(doc),
    automatic: input.automatic,
    createdBy: { ...input.createdBy },
    stickies: listStickies(doc).length,
    state: snapshotState(doc),
    hash: boardHash(doc),
  };
}

function metaOf(snapshot: StoredSnapshot): SnapshotMeta {
  const { id, name, step, format, automatic, createdAt, createdBy, stickies, bytes } = snapshot;
  return { id, name, step, format, automatic, createdAt, createdBy: { ...createdBy }, stickies, bytes };
}

/** Keeps snapshots in memory. Tests and `SYNC_STORAGE=memory` use it. */
export function createMemorySnapshotStore(now: () => number = Date.now): SnapshotStore {
  const canvases = new Map<string, StoredSnapshot[]>();
  return {
    async create(input, options = {}) {
      const list = canvases.get(input.canvasId) ?? [];
      if (list.length >= MAX_SNAPSHOTS) {
        const oldest = options.replaceAutomatic ? list.findIndex((entry) => entry.automatic) : -1;
        if (oldest === -1) return { ok: false, reason: "full" };
        list.splice(oldest, 1);
      }
      const { name, step, format, automatic, createdBy, stickies, hash } = input;
      const stored: StoredSnapshot = {
        name,
        step,
        format,
        automatic,
        createdBy: { ...createdBy },
        stickies,
        hash,
        id: randomUUID(),
        createdAt: new Date(now()).toISOString(),
        bytes: input.state.length,
        state: Uint8Array.from(input.state),
      };
      list.push(stored);
      canvases.set(input.canvasId, list);
      return { ok: true, snapshot: metaOf(stored) };
    },
    async list(canvasId) {
      return [...(canvases.get(canvasId) ?? [])].reverse().map(metaOf);
    },
    async get(canvasId, id) {
      const found = canvases.get(canvasId)?.find((entry) => entry.id === id);
      return found ? { ...metaOf(found), state: Uint8Array.from(found.state), hash: found.hash } : null;
    },
    async latestHash(canvasId) {
      return canvases.get(canvasId)?.at(-1)?.hash ?? null;
    },
    async remove(canvasId, id) {
      const list = canvases.get(canvasId) ?? [];
      const index = list.findIndex((entry) => entry.id === id);
      if (index === -1) return false;
      list.splice(index, 1);
      return true;
    },
  };
}

interface SnapshotRow {
  snapshot_id: string;
  name: string;
  step: string | null;
  format: string;
  automatic: boolean;
  created_at: Date;
  created_by: string;
  created_by_kind: "human" | "agent";
  created_by_name: string;
  sticky_count: number;
  bytes: number;
}

const META_COLUMNS =
  "snapshot_id, name, step, format, automatic, created_at, created_by, created_by_kind, created_by_name, sticky_count, octet_length(state) as bytes";

function rowMeta(row: SnapshotRow): SnapshotMeta {
  return {
    id: row.snapshot_id,
    name: row.name,
    step: isWorkshopStep(row.step) ? row.step : null,
    format: (FORMATS as readonly string[]).includes(row.format) ? (row.format as Format) : "big-picture",
    automatic: row.automatic,
    createdAt: new Date(row.created_at).toISOString(),
    createdBy: { kind: row.created_by_kind, subject: row.created_by, name: row.created_by_name },
    stickies: row.sticky_count,
    bytes: Number(row.bytes),
  };
}

/** Keeps snapshots in the `canvas_snapshots` table of migration 011. */
export function createPostgresSnapshotStore(options: { pool: pg.Pool; log: Logger }): SnapshotStore {
  const { pool, log } = options;

  async function query<T extends pg.QueryResultRow>(canvasId: string, text: string, values: unknown[]): Promise<pg.QueryResult<T>> {
    try {
      return await pool.query<T>(text, values);
    } catch (error) {
      // The code only: the message can hold the connection string (ADR-0052).
      log({ event: "storage-error", canvasId, code: errorCode(error) });
      throw error;
    }
  }

  return {
    async create(input, createOptions = {}) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        // One save at a time per canvas, so two saves can't both pass the cap.
        await client.query("select pg_advisory_xact_lock(hashtext('canvas_snapshots:' || $1::text))", [input.canvasId]);
        const counted = await client.query<{ count: string }>("select count(*) as count from canvas_snapshots where canvas_id = $1", [input.canvasId]);
        if (Number(counted.rows[0]?.count ?? 0) >= MAX_SNAPSHOTS) {
          const replaced = createOptions.replaceAutomatic
            ? await client.query(
                `delete from canvas_snapshots where snapshot_id = (
                   select snapshot_id from canvas_snapshots where canvas_id = $1 and automatic
                   order by created_at asc, snapshot_id asc limit 1)`,
                [input.canvasId],
              )
            : { rowCount: 0 };
          if (!replaced.rowCount) {
            await client.query("rollback");
            return { ok: false, reason: "full" };
          }
        }
        const inserted = await client.query<SnapshotRow>(
          `insert into canvas_snapshots
             (snapshot_id, canvas_id, name, step, format, automatic, created_by, created_by_kind, created_by_name, sticky_count, board_hash, state)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           returning ${META_COLUMNS}`,
          [
            randomUUID(),
            input.canvasId,
            input.name,
            input.step,
            input.format,
            input.automatic,
            input.createdBy.subject,
            input.createdBy.kind,
            input.createdBy.name,
            input.stickies,
            input.hash,
            Buffer.from(input.state),
          ],
        );
        await client.query("commit");
        return { ok: true, snapshot: rowMeta(inserted.rows[0] as SnapshotRow) };
      } catch (error) {
        await client.query("rollback").catch(() => undefined);
        log({ event: "storage-error", canvasId: input.canvasId, code: errorCode(error) });
        throw error;
      } finally {
        client.release();
      }
    },
    async list(canvasId) {
      const result = await query<SnapshotRow>(
        canvasId,
        `select ${META_COLUMNS} from canvas_snapshots where canvas_id = $1 order by created_at desc, snapshot_id desc`,
        [canvasId],
      );
      return result.rows.map(rowMeta);
    },
    async get(canvasId, id) {
      const result = await query<SnapshotRow & { state: Buffer; board_hash: string }>(
        canvasId,
        `select ${META_COLUMNS}, state, board_hash from canvas_snapshots where canvas_id = $1 and snapshot_id = $2`,
        [canvasId, id],
      );
      const row = result.rows[0];
      return row ? { ...rowMeta(row), state: new Uint8Array(row.state), hash: row.board_hash } : null;
    },
    async latestHash(canvasId) {
      const result = await query<{ board_hash: string }>(
        canvasId,
        "select board_hash from canvas_snapshots where canvas_id = $1 order by created_at desc, snapshot_id desc limit 1",
        [canvasId],
      );
      return result.rows[0]?.board_hash ?? null;
    },
    async remove(canvasId, id) {
      const result = await query(canvasId, "delete from canvas_snapshots where canvas_id = $1 and snapshot_id = $2", [canvasId, id]);
      return (result.rowCount ?? 0) > 0;
    },
  };
}

/** The verified writer of a transaction from a live connection, or null for any other origin. */
function connectionSaver(origin: unknown): SnapshotSaver | null {
  if (!isTransactionOrigin(origin) || origin.source !== "connection") return null;
  const context = origin.connection.context as { kind?: unknown; subject?: unknown } | undefined;
  if ((context?.kind !== "human" && context?.kind !== "agent") || typeof context.subject !== "string") return null;
  const name = originName(origin) ?? "Facilitator";
  return { kind: context.kind, subject: context.subject, name: Array.from(name).slice(0, 64).join("") };
}

export interface SnapshotRecorderOptions {
  store: SnapshotStore;
  log: Logger;
  /** Hears each automatic snapshot, so the server can tell the pages of the canvas. */
  onSaved?: (canvasId: string, snapshot: SnapshotMeta) => void;
}

export interface SnapshotRecorder {
  /** Watches the workshop step of a loaded document. Returns the detach function. */
  attach: (canvasId: string, document: Y.Doc) => () => void;
  /** Resolves when every queued save has settled. */
  idle: () => Promise<void>;
}

/**
 * Saves an automatic snapshot when the facilitator moves the workshop from one step to another (ADR-0210).
 * The snapshot holds the board as the old step left it, under that step's name. It skips a board that the
 * newest snapshot already holds, so a step clicked back and forth saves nothing new.
 */
export function createSnapshotRecorder(options: SnapshotRecorderOptions): SnapshotRecorder {
  const { store, log } = options;
  const queues = new Map<string, Promise<void>>();

  function enqueue(canvasId: string, task: () => Promise<void>): void {
    const tail = (queues.get(canvasId) ?? Promise.resolve()).then(task).catch((error: unknown) => {
      log({ event: "snapshot-save-failed", canvasId, code: errorCode(error) ?? "unknown" });
    });
    queues.set(canvasId, tail);
    void tail.then(() => {
      if (queues.get(canvasId) === tail) queues.delete(canvasId);
    });
  }

  function attach(canvasId: string, document: Y.Doc): () => void {
    const workshop = document.getMap<unknown>(WORKSHOP_ROOT);
    const observer = (event: Y.YMapEvent<unknown>, transaction: Y.Transaction) => {
      const change = event.changes.keys.get("step");
      if (!change) return;
      const before: unknown = change.oldValue;
      const after: unknown = workshop.get("step");
      const ended = isWorkshopStep(before) ? before : null;
      if (ended === (isWorkshopStep(after) ? after : null)) return;
      const saver = connectionSaver(transaction.origin);
      if (!saver) return;
      // Read the board now, in the same turn as the step change, so later edits stay out of it.
      const snapshot = snapshotOf(document, { canvasId, name: automaticSnapshotName(ended), automatic: true, createdBy: saver, step: ended });
      if (snapshot.state.length > MAX_SNAPSHOT_BYTES) {
        log({ event: "snapshot-skipped", canvasId, reason: "too-large" });
        return;
      }
      enqueue(canvasId, async () => {
        if ((await store.latestHash(canvasId)) === snapshot.hash) return;
        const result = await store.create(snapshot, { replaceAutomatic: true });
        if (!result.ok) {
          log({ event: "snapshot-skipped", canvasId, reason: result.reason });
          return;
        }
        log({ event: "snapshot-saved", canvasId, automatic: true, bytes: result.snapshot.bytes });
        options.onSaved?.(canvasId, result.snapshot);
      });
    };
    workshop.observe(observer);
    return () => workshop.unobserve(observer);
  }

  async function idle(): Promise<void> {
    while (queues.size > 0) await Promise.all([...queues.values()]);
  }

  return { attach, idle };
}
