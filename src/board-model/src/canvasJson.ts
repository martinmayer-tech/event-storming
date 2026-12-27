import * as Y from "yjs";
import {
  CanvasFullError,
  MAX_COORDINATE,
  MAX_STICKY_NOTE_LENGTH,
  MAX_STICKY_TEXT_LENGTH,
  exceedsCanvasCap,
  hasLoneSurrogate,
  hasCanvasName,
  isPhase,
  isStickyCoordinate,
  isStickyKind,
  listStickies,
  nameOf,
  normaliseCanvasName,
  phaseOf,
  setCanvasName,
  setPhase,
  stickiesOf,
  type Phase,
  type Sticky,
} from "./index";

export const CANVAS_FORMAT = "eventstorming-canvas";
/** The version export writes (ADR-0024). */
export const CANVAS_FORMAT_VERSION = 2;
/** The versions the parser reads. Version 1 holds no phase and no notes. */
const SUPPORTED_VERSIONS: readonly unknown[] = [1, 2];
/** The only size bound on a canvas file (ADR-0112). The canvas cap applies at import (ADR-0151). */
export const MAX_CANVAS_FILE_CHARS = 5 * 1024 * 1024;

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CanvasJson = {
  format: typeof CANVAS_FORMAT;
  version: 1 | 2;
  /** The canvas phase. Absent from version 1 files. Import sets it when present. */
  phase?: Phase;
  /**
   * The canvas name. Version 2 files from before ADR-0181, and canvases with no name of their own,
   * hold none. Import sets it only on a canvas that holds no name.
   */
  name?: string;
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

/** Keeps a stored coordinate within the range that import accepts (ADR-0082). */
function clampCoordinate(value: number): number {
  return Math.min(MAX_COORDINATE, Math.max(-MAX_COORDINATE, value));
}

/** Keeps the first sticky per case-folded id, the one the REST routes reach (ADR-0104). */
function firstPerFoldedId(stickies: Sticky[]): Sticky[] {
  const seen = new Set<string>();
  return stickies.filter(({ id }) => {
    const folded = id.toLowerCase();
    if (seen.has(folded)) return false;
    seen.add(folded);
    return true;
  });
}

/**
 * Reads the canvas without writing to the document. Clamps each coordinate into the range,
 * so a far sticky from before ADR-0080 still imports again (ADR-0082). Writes one sticky per
 * case-folded id, since import refuses case variants as duplicates (ADR-0104).
 */
export function exportCanvas(
  doc: Y.Doc,
  canvasId: string,
  now: Date = new Date(),
): CanvasJson {
  return {
    format: CANVAS_FORMAT,
    version: CANVAS_FORMAT_VERSION,
    phase: phaseOf(doc),
    ...(hasCanvasName(doc) ? { name: nameOf(doc) } : {}),
    canvasId,
    exportedAt: now.toISOString(),
    stickies: firstPerFoldedId(listStickies(doc)).map(
      ({ id, kind, text, x, y, createdAt, note }): Sticky => ({
        id,
        kind,
        text,
        x: clampCoordinate(x),
        y: clampCoordinate(y),
        createdAt,
        ...(note === undefined ? {} : { note }),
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
  readsNote: boolean,
): Sticky {
  const label = `sticky ${position}`;
  if (!isPlainObject(entry)) {
    throw new CanvasJsonError(`${label} is not an object`);
  }
  const { id: rawId, kind, text, x, y, createdAt } = entry;
  if (typeof rawId !== "string" || !UUID_PATTERN.test(rawId)) {
    throw new CanvasJsonError(`${label} has an invalid id`);
  }
  // addSticky writes lower case, so an import does too. Case variants are one id (ADR-0077).
  const id = rawId.toLowerCase();
  if (seen.has(id)) {
    throw new CanvasJsonError("duplicate sticky id");
  }
  seen.add(id);
  if (!isStickyKind(kind)) {
    throw new CanvasJsonError(`${label} has an unknown kind`);
  }
  if (typeof text !== "string" || text.length > MAX_STICKY_TEXT_LENGTH || hasLoneSurrogate(text)) {
    throw new CanvasJsonError(`${label} has invalid text`);
  }
  // A new sticky keeps within the range the view can centre (ADR-0080).
  if (!isStickyCoordinate(x) || !isStickyCoordinate(y)) {
    throw new CanvasJsonError(`${label} has invalid coordinates`);
  }
  if (!isFiniteNumber(createdAt) || createdAt < 0) {
    throw new CanvasJsonError(`${label} has an invalid createdAt`);
  }
  const sticky: Sticky = { id, kind, text, x, y, createdAt };
  if (readsNote && "note" in entry) {
    const { note } = entry;
    if (typeof note !== "string" || note.length > MAX_STICKY_NOTE_LENGTH || hasLoneSurrogate(note)) {
      throw new CanvasJsonError(`${label} has an invalid note`);
    }
    if (note !== "") {
      sticky.note = note;
    }
  }
  return sticky;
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

/**
 * Validates the whole file and returns a fresh object. Never touches a document.
 * Reads versions 1 and 2. A version 1 file yields no phase and no notes.
 */
export function parseCanvasJson(text: string): CanvasJson {
  const raw = parseJson(text);
  if (!isPlainObject(raw)) {
    throw new CanvasJsonError("the top level is not an object");
  }
  if (raw.format !== CANVAS_FORMAT || !SUPPORTED_VERSIONS.includes(raw.version)) {
    throw new CanvasJsonError("unsupported format or version");
  }
  const version = raw.version as CanvasJson["version"];
  const isVersion2 = version === 2;
  if (isVersion2 && "phase" in raw && !isPhase(raw.phase)) {
    throw new CanvasJsonError("phase is not one of PHASES");
  }
  let name: string | null = null;
  if (isVersion2 && "name" in raw) {
    // A name that a person edited by hand may carry spaces at the ends, so the parser trims it.
    name = normaliseCanvasName(raw.name);
    if (name === null) {
      throw new CanvasJsonError("name is not a valid canvas name");
    }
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
  const seen = new Set<string>();
  const phase = isVersion2 && isPhase(raw.phase) ? { phase: raw.phase } : {};
  return {
    format: CANVAS_FORMAT,
    version,
    ...phase,
    ...(name === null ? {} : { name }),
    canvasId,
    exportedAt,
    stickies: stickies.map((entry, index) =>
      parseSticky(entry, index + 1, seen, isVersion2),
    ),
  };
}

/**
 * Stickies per import transaction. Each transaction becomes one sync message,
 * and the sync server refuses a message over 1 MiB. A batch of 250 stays far
 * below that cap with the longest text allowed.
 */
export const IMPORT_BATCH_SIZE = 250;

/**
 * Adds each absent sticky in batches and leaves present ids untouched.
 * Sets the canvas phase in the first transaction when the file names one. Sets the name there too,
 * when the file names one and the canvas holds no name of its own (ADR-0181).
 * Throws a CanvasFullError, and writes nothing, when the result would pass the canvas cap.
 */
export function importCanvas(
  doc: Y.Doc,
  data: CanvasJson,
): { added: number; skipped: number } {
  let added = 0;
  let skipped = 0;
  const stickies = stickiesOf(doc);
  // A canvas may hold an upper-case key from an import before ADR-0077.
  const held = new Set([...stickies.keys()].map((key) => key.toLowerCase()));
  const absent = new Set(data.stickies.map((sticky) => sticky.id.toLowerCase()).filter((key) => !held.has(key)));
  if (absent.size > 0 && exceedsCanvasCap(doc, absent.size)) throw new CanvasFullError();
  const batches = Math.max(1, Math.ceil(data.stickies.length / IMPORT_BATCH_SIZE));
  for (let index = 0; index < batches; index += 1) {
    const start = index * IMPORT_BATCH_SIZE;
    const batch = data.stickies.slice(start, start + IMPORT_BATCH_SIZE);
    doc.transact(() => {
      if (index === 0 && data.phase !== undefined) {
        setPhase(doc, data.phase);
      }
      if (index === 0 && data.name !== undefined && !hasCanvasName(doc)) {
        setCanvasName(doc, data.name);
      }
      for (const sticky of batch) {
        const key = sticky.id.toLowerCase();
        if (held.has(key)) {
          skipped += 1;
          continue;
        }
        held.add(key);
        stickies.set(key, new Y.Map<unknown>(Object.entries({ ...sticky, id: key })));
        added += 1;
      }
    });
  }
  return { added, skipped };
}
