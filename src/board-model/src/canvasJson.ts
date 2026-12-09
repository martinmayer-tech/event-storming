import * as Y from "yjs";
import {
  MAX_STICKY_TEXT_LENGTH,
  isStickyKind,
  listStickies,
  stickiesOf,
  type Sticky,
} from "./index";

export const CANVAS_FORMAT = "eventstorming-canvas";
export const CANVAS_FORMAT_VERSION = 1;
export const MAX_CANVAS_FILE_CHARS = 5 * 1024 * 1024;
export const MAX_IMPORT_STICKIES = 10000;

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CanvasJson = {
  format: typeof CANVAS_FORMAT;
  version: typeof CANVAS_FORMAT_VERSION;
  canvasId: string;
  exportedAt: string;
  stickies: Sticky[];
};

/** Signals that a canvas file breaks the format. The message holds a short reason. */
export class CanvasJsonError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "CanvasJsonError";
  }
}

/** Reads the canvas without writing to the document. */
export function exportCanvas(
  doc: Y.Doc,
  canvasId: string,
  now: Date = new Date(),
): CanvasJson {
  return {
    format: CANVAS_FORMAT,
    version: CANVAS_FORMAT_VERSION,
    canvasId,
    exportedAt: now.toISOString(),
    stickies: listStickies(doc).map(
      ({ id, kind, text, x, y, createdAt }): Sticky => ({
        id,
        kind,
        text,
        x,
        y,
        createdAt,
      }),
    ),
  };
}

export function serialiseCanvas(data: CanvasJson): string {
  return `${JSON.stringify(data, null, 2)}\n`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function parseSticky(
  entry: unknown,
  position: number,
  seen: Set<string>,
): Sticky {
  const label = `sticky ${position}`;
  if (!isPlainObject(entry)) {
    throw new CanvasJsonError(`${label} is not an object`);
  }
  const { id, kind, text, x, y, createdAt } = entry;
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) {
    throw new CanvasJsonError(`${label} has an invalid id`);
  }
  if (seen.has(id)) {
    throw new CanvasJsonError("duplicate sticky id");
  }
  seen.add(id);
  if (!isStickyKind(kind)) {
    throw new CanvasJsonError(`${label} has an unknown kind`);
  }
  if (typeof text !== "string" || text.length > MAX_STICKY_TEXT_LENGTH) {
    throw new CanvasJsonError(`${label} has invalid text`);
  }
  if (!isFiniteNumber(x) || !isFiniteNumber(y)) {
    throw new CanvasJsonError(`${label} has invalid coordinates`);
  }
  if (!isFiniteNumber(createdAt) || createdAt < 0) {
    throw new CanvasJsonError(`${label} has an invalid createdAt`);
  }
  return { id, kind, text, x, y, createdAt };
}

function parseJson(text: unknown): unknown {
  if (typeof text !== "string") {
    throw new CanvasJsonError("the file is not valid JSON");
  }
  if (text.length > MAX_CANVAS_FILE_CHARS) {
    throw new CanvasJsonError("the file is too large");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new CanvasJsonError("the file is not valid JSON");
  }
}

/** Validates the whole file and returns a fresh object. Never touches a document. */
export function parseCanvasJson(text: string): CanvasJson {
  const raw = parseJson(text);
  if (!isPlainObject(raw)) {
    throw new CanvasJsonError("the top level is not an object");
  }
  if (raw.format !== CANVAS_FORMAT || raw.version !== CANVAS_FORMAT_VERSION) {
    throw new CanvasJsonError("unsupported format or version");
  }
  const { canvasId, exportedAt, stickies } = raw;
  if (typeof canvasId !== "string" || !CANVAS_ID_PATTERN.test(canvasId)) {
    throw new CanvasJsonError("canvasId is not a valid canvas identifier");
  }
  if (typeof exportedAt !== "string") {
    throw new CanvasJsonError("exportedAt is not a string");
  }
  if (!Array.isArray(stickies)) {
    throw new CanvasJsonError("stickies is not a list");
  }
  if (stickies.length > MAX_IMPORT_STICKIES) {
    throw new CanvasJsonError("more than 10,000 stickies");
  }
  const seen = new Set<string>();
  return {
    format: CANVAS_FORMAT,
    version: CANVAS_FORMAT_VERSION,
    canvasId,
    exportedAt,
    stickies: stickies.map((entry, index) =>
      parseSticky(entry, index + 1, seen),
    ),
  };
}

/** Adds each absent sticky in one transaction and leaves present ids untouched. */
/**
 * Stickies per import transaction. Each transaction becomes one sync message,
 * and the sync server refuses a message over 1 MiB. A batch of 250 stays far
 * below that cap with the longest text allowed.
 */
export const IMPORT_BATCH_SIZE = 250;

export function importCanvas(
  doc: Y.Doc,
  data: CanvasJson,
): { added: number; skipped: number } {
  let added = 0;
  let skipped = 0;
  const stickies = stickiesOf(doc);
  for (let start = 0; start < data.stickies.length; start += IMPORT_BATCH_SIZE) {
    const batch = data.stickies.slice(start, start + IMPORT_BATCH_SIZE);
    doc.transact(() => {
      for (const sticky of batch) {
        if (stickies.has(sticky.id)) {
          skipped += 1;
          continue;
        }
        stickies.set(sticky.id, new Y.Map<unknown>(Object.entries(sticky)));
        added += 1;
      }
    });
  }
  return { added, skipped };
}
