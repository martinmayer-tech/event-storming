import * as Y from "yjs";
import {
  CanvasFullError,
  MAX_COORDINATE,
  MAX_STICKY_NOTE_LENGTH,
  MAX_STICKY_TEXT_LENGTH,
  exceedsCanvasCap,
  hasLoneSurrogate,
  hasCanvasName,
  isFormat,
  isStickyCoordinate,
  isStickyKind,
  listStickies,
  nameOf,
  normaliseCanvasName,
  formatOf,
  setCanvasName,
  setFormat,
  stickiesOf,
  type Format,
  type Sticky,
} from "./index";
import {
  BoardObjectsFullError,
  MAX_CANVAS_CONNECTORS,
  MAX_CANVAS_FRAMES,
  MAX_CANVAS_LANES,
  connectorsOf,
  framesOf,
  holdsEnd,
  isConnectorArrow,
  isConnectorLabel,
  isConnectorStyle,
  isObjectName,
  isObjectSize,
  lanesOf,
  listConnectors,
  listFrames,
  listLanes,
  type Connector,
  type Frame,
  type Lane,
} from "./boardObjects";
import { ItemsFullError, MAX_CANVAS_ITEMS, itemReason, itemsOf, listItems, type Item } from "./items";
import { tagsReason } from "./tags";

export const CANVAS_FORMAT = "eventstorming-canvas";
/** The version export writes (ADR-0024). */
export const CANVAS_FORMAT_VERSION = 2;
/** The versions the parser reads. Version 1 holds no format and no notes. */
const SUPPORTED_VERSIONS: readonly unknown[] = [1, 2];
/** The only size bound on a canvas file (ADR-0112). The canvas cap applies at import (ADR-0151). */
export const MAX_CANVAS_FILE_CHARS = 5 * 1024 * 1024;

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CanvasJson = {
  format: typeof CANVAS_FORMAT;
  version: 1 | 2;
  /**
   * The workshop format (ADR-0198). Absent from version 1 files. Import sets it when present. Files
   * from before ADR-0198 name it phase, and the parser reads that key too. The key format names the file type.
   */
  workshopFormat?: Format;
  /**
   * The canvas name. Version 2 files from before ADR-0181, and canvases with no name of their own,
   * hold none. Import sets it only on a canvas that holds no name.
   */
  name?: string;
  canvasId: string;
  exportedAt: string;
  stickies: Sticky[];
  /** The swimlanes (ADR-0190). Absent when the canvas holds none. */
  lanes?: Lane[];
  /** The frames (ADR-0190). Absent when the canvas holds none. */
  frames?: Frame[];
  /** The connectors whose two stickies the file holds (ADR-0190). Absent when there are none. */
  connectors?: Connector[];
  /** The items of ADR-0240, bottom to top, without their agent marks. Absent when the canvas holds none. */
  items?: Item[];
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
  const stickies = firstPerFoldedId(listStickies(doc));
  const held = new Set(stickies.map((sticky) => sticky.id));
  const lanes = listLanes(doc).map(({ id, name, y, height, createdAt }) => ({
    id,
    name,
    y: clampCoordinate(y),
    height,
    createdAt,
  }));
  const frames = listFrames(doc).map(({ id, name, x, y, width, height, createdAt }) => ({
    id,
    name,
    x: clampCoordinate(x),
    y: clampCoordinate(y),
    width,
    height,
    createdAt,
  }));
  // The agent marks stay out, as a sticky's author does (ADR-0191).
  const items = listItems(doc).map(withoutMarks);
  // A connector end may name a sticky or an item (ADR-0243).
  for (const item of items) held.add(item.id);
  const connectors = listConnectors(doc)
    .filter((connector) => held.has(connector.from) && held.has(connector.to))
    .map(({ id, from, to, createdAt, style, arrow, label }) => ({
      id,
      from,
      to,
      createdAt,
      ...(style === undefined ? {} : { style }),
      ...(arrow === undefined ? {} : { arrow }),
      ...(label === undefined ? {} : { label }),
    }));
  return {
    format: CANVAS_FORMAT,
    version: CANVAS_FORMAT_VERSION,
    workshopFormat: formatOf(doc),
    ...(hasCanvasName(doc) ? { name: nameOf(doc) } : {}),
    canvasId,
    exportedAt: now.toISOString(),
    stickies: stickies.map(
      ({ id, kind, text, x, y, createdAt, note, pivotal, validated, resolved, rephrase, event, tags }): Sticky => ({
        id,
        kind,
        text,
        x: clampCoordinate(x),
        y: clampCoordinate(y),
        createdAt,
        ...(note === undefined ? {} : { note }),
        ...(pivotal === true ? { pivotal } : {}),
        // The author stays out: a subject means nothing on another canvas (ADR-0191).
        ...(validated === true ? { validated } : {}),
        ...(resolved === true ? { resolved } : {}),
        ...(rephrase === true ? { rephrase } : {}),
        // The event link names a sticky id, which an import keeps (ADR-0202).
        ...(event === undefined ? {} : { event }),
        // The tags of ADR-0250 travel with the file.
        ...(tags === undefined || tags.length === 0 ? {} : { tags: [...tags] }),
      }),
    ),
    ...(lanes.length > 0 ? { lanes } : {}),
    ...(frames.length > 0 ? { frames } : {}),
    ...(connectors.length > 0 ? { connectors } : {}),
    ...(items.length > 0 ? { items } : {}),
  };
}

/** An item without the batch and author marks, which mean nothing on another canvas. */
function withoutMarks(item: Item): Item {
  const rest: Item = { ...item };
  delete rest.batch;
  delete rest.author;
  return rest;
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
  if (readsNote && "pivotal" in entry) {
    if (typeof entry.pivotal !== "boolean") {
      throw new CanvasJsonError(`${label} has an invalid pivotal flag`);
    }
    if (entry.pivotal) sticky.pivotal = true;
  }
  // A file from before ADR-0198 may hold a phase label on a pivotal event. A pivotal event names no phase, so the parser drops it.
  for (const flag of ["validated", "resolved", "rephrase"] as const) {
    if (!readsNote || !(flag in entry)) continue;
    if (typeof entry[flag] !== "boolean") throw new CanvasJsonError(`${label} has an invalid ${flag} flag`);
    if (entry[flag]) sticky[flag] = true;
  }
  if (readsNote && "event" in entry) {
    if (typeof entry.event !== "string" || !UUID_PATTERN.test(entry.event)) throw new CanvasJsonError(`${label} has an invalid event link`);
    sticky.event = entry.event.toLowerCase();
  }
  if (readsNote && "tags" in entry) {
    if (tagsReason(entry.tags) !== null) throw new CanvasJsonError(`${label} has invalid tags`);
    sticky.tags = [...(entry.tags as string[])];
  }
  return sticky;
}

/** Reads the shared parts of a board object entry: the id and createdAt. */
function objectBase(entry: unknown, label: string, seen: Set<string>): Record<string, unknown> & { id: string; createdAt: number } {
  if (!isPlainObject(entry)) throw new CanvasJsonError(`${label} is not an object`);
  const { id: rawId, createdAt } = entry;
  if (typeof rawId !== "string" || !UUID_PATTERN.test(rawId)) throw new CanvasJsonError(`${label} has an invalid id`);
  const id = rawId.toLowerCase();
  if (seen.has(id)) throw new CanvasJsonError(`duplicate ${label.split(" ")[0]} id`);
  seen.add(id);
  if (!isFiniteNumber(createdAt) || createdAt < 0) throw new CanvasJsonError(`${label} has an invalid createdAt`);
  return { ...entry, id, createdAt };
}

function parseLane(entry: unknown, position: number, seen: Set<string>): Lane {
  const label = `lane ${position}`;
  const { id, createdAt, name, y, height } = objectBase(entry, label, seen);
  if (!isObjectName(name)) throw new CanvasJsonError(`${label} has an invalid name`);
  if (!isStickyCoordinate(y) || !isObjectSize(height)) throw new CanvasJsonError(`${label} has an invalid place or size`);
  return { id, name, y, height, createdAt };
}

function parseFrame(entry: unknown, position: number, seen: Set<string>): Frame {
  const label = `frame ${position}`;
  const { id, createdAt, name, x, y, width, height } = objectBase(entry, label, seen);
  if (!isObjectName(name)) throw new CanvasJsonError(`${label} has an invalid name`);
  if (!isStickyCoordinate(x) || !isStickyCoordinate(y) || !isObjectSize(width) || !isObjectSize(height)) {
    throw new CanvasJsonError(`${label} has an invalid place or size`);
  }
  return { id, name, x, y, width, height, createdAt };
}

function parseConnector(entry: unknown, position: number, seen: Set<string>): Connector {
  const label = `connector ${position}`;
  const { id, createdAt, from, to, style, arrow, label: text } = objectBase(entry, label, seen);
  if (typeof from !== "string" || typeof to !== "string" || !UUID_PATTERN.test(from) || !UUID_PATTERN.test(to)) {
    throw new CanvasJsonError(`${label} has an invalid end`);
  }
  if (from.toLowerCase() === to.toLowerCase()) throw new CanvasJsonError(`${label} joins a sticky to itself`);
  if (style !== undefined && !isConnectorStyle(style)) throw new CanvasJsonError(`${label} has an invalid style`);
  if (arrow !== undefined && !isConnectorArrow(arrow)) throw new CanvasJsonError(`${label} has an invalid arrow`);
  if (text !== undefined && !isConnectorLabel(text)) throw new CanvasJsonError(`${label} has an invalid label`);
  return {
    id,
    from: from.toLowerCase(),
    to: to.toLowerCase(),
    createdAt,
    ...(style === undefined ? {} : { style }),
    ...(arrow === undefined ? {} : { arrow }),
    ...(text === undefined ? {} : { label: text }),
  };
}

/** Reads one item with the rules of ADR-0240. The id becomes lower case, as a sticky's does. */
function parseItem(entry: unknown, position: number, seen: Set<string>): Item {
  const label = `item ${position}`;
  if (!isPlainObject(entry)) throw new CanvasJsonError(`${label} is not an object`);
  const item = typeof entry.id === "string" ? { ...entry, id: entry.id.toLowerCase() } : entry;
  const reason = itemReason(item);
  if (reason !== null) throw new CanvasJsonError(`${label} is invalid: ${reason}`);
  const id = (item as Item).id;
  if (seen.has(id)) throw new CanvasJsonError("duplicate item id");
  seen.add(id);
  return withoutMarks(item as Item);
}

/** Reads one optional list of board objects from a version 2 file. */
function parseList<T>(raw: Record<string, unknown>, key: string, parse: (entry: unknown, position: number, seen: Set<string>) => T): T[] | undefined {
  if (!(key in raw)) return undefined;
  const list = raw[key];
  if (!Array.isArray(list)) throw new CanvasJsonError(`${key} is not a list`);
  const seen = new Set<string>();
  return list.map((entry, index) => parse(entry, index + 1, seen));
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
 * Reads versions 1 and 2. A version 1 file yields no format and no notes.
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
  if (isVersion2 && "workshopFormat" in raw && !isFormat(raw.workshopFormat)) {
    throw new CanvasJsonError("workshopFormat is not one of FORMATS");
  }
  if (isVersion2 && !("workshopFormat" in raw) && "phase" in raw && !isFormat(raw.phase)) {
    throw new CanvasJsonError("phase is not one of FORMATS");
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
  const stored = "workshopFormat" in raw ? raw.workshopFormat : raw.phase;
  const workshopFormat = isVersion2 && isFormat(stored) ? { workshopFormat: stored } : {};
  const lanes = isVersion2 ? parseList(raw, "lanes", parseLane) : undefined;
  const frames = isVersion2 ? parseList(raw, "frames", parseFrame) : undefined;
  const connectors = isVersion2 ? parseList(raw, "connectors", parseConnector) : undefined;
  const items = isVersion2 ? parseList(raw, "items", parseItem) : undefined;
  return {
    format: CANVAS_FORMAT,
    version,
    ...workshopFormat,
    ...(name === null ? {} : { name }),
    canvasId,
    exportedAt,
    stickies: stickies.map((entry, index) =>
      parseSticky(entry, index + 1, seen, isVersion2),
    ),
    ...(lanes === undefined ? {} : { lanes }),
    ...(frames === undefined ? {} : { frames }),
    ...(connectors === undefined ? {} : { connectors }),
    ...(items === undefined ? {} : { items }),
  };
}

/** The entries of a list whose ids the root does not hold yet. */
function absentFrom<T extends { id: string }, V>(root: Y.Map<V>, list: readonly T[] | undefined): T[] {
  return (list ?? []).filter((entry) => !root.has(entry.id));
}

/** Holds when `adding` more entries would take the root past `cap`. */
function overCap<V>(root: Y.Map<V>, cap: number, adding: number): boolean {
  return adding > 0 && root.size + adding > cap;
}

/**
 * Adds each absent lane, frame, and connector in one transaction after the stickies and items
 * (ADR-0190, ADR-0243). A connector to an end the canvas does not hold stays out. The caller checks
 * the caps first with checkObjectCaps.
 */
function importObjects(doc: Y.Doc, data: CanvasJson): void {
  const lanes = absentFrom(lanesOf(doc), data.lanes);
  const frames = absentFrom(framesOf(doc), data.frames);
  const connectors = absentFrom(connectorsOf(doc), data.connectors).filter(
    (connector) => holdsEnd(doc, connector.from) && holdsEnd(doc, connector.to),
  );
  if (lanes.length + frames.length + connectors.length === 0) return;
  doc.transact(() => {
    for (const [root, list] of [
      [lanesOf(doc), lanes],
      [framesOf(doc), frames],
      [connectorsOf(doc), connectors],
    ] as const) {
      for (const entry of list) root.set(entry.id, new Y.Map<unknown>(Object.entries(entry)));
    }
  });
}

/** Throws before any write when the file's board objects would pass a cap. */
function checkObjectCaps(doc: Y.Doc, data: CanvasJson): void {
  if (overCap(lanesOf(doc), MAX_CANVAS_LANES, absentFrom(lanesOf(doc), data.lanes).length)) {
    throw new BoardObjectsFullError("lanes", MAX_CANVAS_LANES);
  }
  if (overCap(framesOf(doc), MAX_CANVAS_FRAMES, absentFrom(framesOf(doc), data.frames).length)) {
    throw new BoardObjectsFullError("frames", MAX_CANVAS_FRAMES);
  }
  if (overCap(connectorsOf(doc), MAX_CANVAS_CONNECTORS, absentFrom(connectorsOf(doc), data.connectors).length)) {
    throw new BoardObjectsFullError("connectors", MAX_CANVAS_CONNECTORS);
  }
  if (data.items && overCap(itemsOf(doc), MAX_CANVAS_ITEMS, absentFrom(itemsOf(doc), data.items).length)) {
    throw new ItemsFullError();
  }
}

/** Adds each absent item with its id, in batches of IMPORT_BATCH_SIZE so each sync message stays small. */
function importItems(doc: Y.Doc, data: CanvasJson): void {
  if (!data.items || data.items.length === 0) return;
  const root = itemsOf(doc);
  const items = absentFrom(root, data.items);
  for (let start = 0; start < items.length; start += IMPORT_BATCH_SIZE) {
    doc.transact(() => {
      for (const item of items.slice(start, start + IMPORT_BATCH_SIZE)) root.set(item.id, new Y.Map<unknown>(Object.entries(item)));
    });
  }
}

/**
 * Stickies per import transaction. Each transaction becomes one sync message,
 * and the sync server refuses a message over 1 MiB. A batch of 250 stays far
 * below that cap with the longest text allowed.
 */
export const IMPORT_BATCH_SIZE = 250;

/**
 * Adds each absent sticky in batches and leaves present ids untouched.
 * Sets the workshop format in the first transaction when the file names one. Sets the name there too,
 * when the file names one and the canvas holds no name of its own (ADR-0181).
 * Throws a CanvasFullError, and writes nothing, when the result would pass the canvas cap.
 * Adds the items (ADR-0240), then the lanes, frames, and connectors in one more transaction (ADR-0190).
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
  checkObjectCaps(doc, data);
  const batches = Math.max(1, Math.ceil(data.stickies.length / IMPORT_BATCH_SIZE));
  for (let index = 0; index < batches; index += 1) {
    const start = index * IMPORT_BATCH_SIZE;
    const batch = data.stickies.slice(start, start + IMPORT_BATCH_SIZE);
    doc.transact(() => {
      if (index === 0 && data.workshopFormat !== undefined) {
        setFormat(doc, data.workshopFormat);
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
  importItems(doc, data);
  importObjects(doc, data);
  return { added, skipped };
}
