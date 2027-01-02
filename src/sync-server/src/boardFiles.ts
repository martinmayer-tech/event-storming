import { randomUUID } from "node:crypto";
import { MAX_FILE_BYTES } from "@event-storming/board-model";
import type pg from "pg";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

/**
 * The board file store (ADR-0252): checked images and files per canvas, in the canvas database, so the
 * hourly dump, the drill, the offsite copy, and the rebuild carry them with no script change.
 */

/** The most files, and the most bytes, one canvas holds. */
export const MAX_CANVAS_FILES = 500;
export const MAX_CANVAS_FILE_BYTES = 200 * 1024 * 1024;

export type FileKind = "image" | "file";

export interface BoardFileMeta {
  id: string;
  kind: FileKind;
  mediaType: string;
  name: string;
  size: number;
  /** The image size in pixels, or null for a file. */
  width: number | null;
  height: number | null;
  createdAt: string;
}

export interface StoredBoardFile extends BoardFileMeta {
  bytes: Uint8Array;
}

export type NewBoardFile = {
  canvasId: string;
  kind: FileKind;
  mediaType: string;
  name: string;
  width: number | null;
  height: number | null;
  createdBy: { kind: "human" | "agent"; subject: string };
  bytes: Uint8Array;
};

export type CreateFileResult = { ok: true; file: BoardFileMeta } | { ok: false; reason: "full" };

export interface BoardFileStore {
  /** Stores a file unless the canvas would pass MAX_CANVAS_FILES or MAX_CANVAS_FILE_BYTES. */
  create: (input: NewBoardFile) => Promise<CreateFileResult>;
  get: (canvasId: string, id: string) => Promise<StoredBoardFile | null>;
}

function fits(count: number, bytes: number, size: number): boolean {
  return count + 1 <= MAX_CANVAS_FILES && bytes + size <= MAX_CANVAS_FILE_BYTES && size <= MAX_FILE_BYTES;
}

export function createMemoryBoardFileStore(now: () => number = Date.now): BoardFileStore {
  const canvases = new Map<string, StoredBoardFile[]>();
  return {
    async create(input) {
      const list = canvases.get(input.canvasId) ?? [];
      const used = list.reduce((sum, file) => sum + file.size, 0);
      if (!fits(list.length, used, input.bytes.length)) return { ok: false, reason: "full" };
      const stored: StoredBoardFile = {
        id: randomUUID(),
        kind: input.kind,
        mediaType: input.mediaType,
        name: input.name,
        size: input.bytes.length,
        width: input.width,
        height: input.height,
        createdAt: new Date(now()).toISOString(),
        bytes: Uint8Array.from(input.bytes),
      };
      list.push(stored);
      canvases.set(input.canvasId, list);
      return { ok: true, file: { id: stored.id, kind: stored.kind, mediaType: stored.mediaType, name: stored.name, size: stored.size, width: stored.width, height: stored.height, createdAt: stored.createdAt } };
    },
    async get(canvasId, id) {
      return canvases.get(canvasId)?.find((file) => file.id === id) ?? null;
    },
  };
}

type FileRow = {
  file_id: string;
  kind: FileKind;
  media_type: string;
  name: string;
  size: number;
  width: number | null;
  height: number | null;
  created_at: Date;
  bytes?: Buffer;
};

const META_COLUMNS = "file_id, kind, media_type, name, size, width, height, created_at";

function metaOf(row: FileRow): BoardFileMeta {
  return {
    id: row.file_id,
    kind: row.kind,
    mediaType: row.media_type,
    name: row.name,
    size: row.size,
    width: row.width,
    height: row.height,
    createdAt: row.created_at.toISOString(),
  };
}

export function createPostgresBoardFileStore(options: { pool: pg.Pool; log: Logger }): BoardFileStore {
  const { pool, log } = options;
  return {
    async create(input) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        // One upload at a time per canvas, so two uploads can't both pass the caps.
        await client.query("select pg_advisory_xact_lock(hashtext('canvas_files:' || $1::text))", [input.canvasId]);
        const used = await client.query<{ count: string; bytes: string | null }>(
          "select count(*) as count, sum(size) as bytes from canvas_files where canvas_id = $1",
          [input.canvasId],
        );
        if (!fits(Number(used.rows[0]?.count ?? 0), Number(used.rows[0]?.bytes ?? 0), input.bytes.length)) {
          await client.query("rollback");
          return { ok: false, reason: "full" };
        }
        const inserted = await client.query<FileRow>(
          `insert into canvas_files (file_id, canvas_id, kind, media_type, name, size, width, height, created_by, created_by_kind, bytes)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           returning ${META_COLUMNS}`,
          [
            randomUUID(),
            input.canvasId,
            input.kind,
            input.mediaType,
            input.name,
            input.bytes.length,
            input.width,
            input.height,
            input.createdBy.subject,
            input.createdBy.kind,
            Buffer.from(input.bytes),
          ],
        );
        await client.query("commit");
        return { ok: true, file: metaOf(inserted.rows[0] as FileRow) };
      } catch (error) {
        await client.query("rollback").catch(() => undefined);
        // The code only: the message can hold the connection string (ADR-0052).
        log({ event: "storage-error", canvasId: input.canvasId, code: errorCode(error) });
        throw error;
      } finally {
        client.release();
      }
    },
    async get(canvasId, id) {
      try {
        const found = await pool.query<FileRow>(`select ${META_COLUMNS}, bytes from canvas_files where canvas_id = $1 and file_id = $2`, [canvasId, id]);
        const row = found.rows[0];
        if (!row) return null;
        return { ...metaOf(row), bytes: new Uint8Array(row.bytes!) };
      } catch (error) {
        log({ event: "storage-error", canvasId, code: errorCode(error) });
        throw error;
      }
    },
  };
}
