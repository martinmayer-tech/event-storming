import * as Y from "yjs";
import {
  CANVAS_ROOT,
  MAX_COORDINATE,
  MAX_STICKY_NOTE_LENGTH,
  MAX_STICKY_TEXT_LENGTH,
  isCanvasName,
  isPhase,
  isStickyCoordinate,
  isStickyKind,
  stickiesOf,
  type StickyInput,
  type StickyPatch,
} from "./index";

/**
 * The shared schema check for changed stickies (ADR-0003, ADR-0020).
 * The sync server runs it on each Yjs update and each REST write.
 * Each check returns null for a pass, or a short reason for a refusal.
 * A reason never quotes sticky text.
 */

/** The root that holds the stickies (ADR-0003). */
export const STICKIES_ROOT = "stickies";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const INPUT_FIELDS = ["text", "kind", "note", "x", "y"] as const;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A surrogate code unit without its pair. UTF-8 cannot hold one, so Yjs writes U+FFFD (ADR-0107). */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** True when the text holds a lone surrogate, which the canvas would store as U+FFFD (ADR-0107). */
export function hasLoneSurrogate(text: string): boolean {
  return LONE_SURROGATE.test(text);
}

function textReason(text: unknown): string | null {
  if (typeof text !== "string") {
    return "text is not a string";
  }
  if (text.length > MAX_STICKY_TEXT_LENGTH) {
    return `text exceeds ${MAX_STICKY_TEXT_LENGTH} characters`;
  }
  if (hasLoneSurrogate(text)) {
    return "text holds a lone surrogate";
  }
  return null;
}

function noteReason(note: unknown): string | null {
  if (typeof note !== "string") {
    return "note is not a string";
  }
  if (note.length > MAX_STICKY_NOTE_LENGTH) {
    return `note exceeds ${MAX_STICKY_NOTE_LENGTH} characters`;
  }
  if (hasLoneSurrogate(note)) {
    return "note holds a lone surrogate";
  }
  return null;
}

function coordinateReason(name: "x" | "y", value: unknown): string | null {
  return isFiniteNumber(value) ? null : `${name} is not a finite number`;
}

/** The body parsers also bound the range. The document check above does not (ADR-0080). */
function inputCoordinateReason(name: "x" | "y", value: unknown): string | null {
  return (
    coordinateReason(name, value) ??
    (isStickyCoordinate(value) ? null : `${name} is outside ${MAX_COORDINATE} either way`)
  );
}

/** The only fields a sticky map may hold (ADR-0003, ADR-0024). */
const STICKY_FIELDS: ReadonlySet<string> = new Set([
  "id",
  "kind",
  "text",
  "x",
  "y",
  "createdAt",
  "note",
]);

/**
 * Names the first key whose Yjs item holds more than one value. `Y.Map.get` reads only the last
 * value of an item, so a forged update could hide data behind a short one (ADR-0127).
 * `Y.Map.set` always writes one value per item.
 */
function multiValueKey<T>(map: Y.Map<T>, keys: Iterable<string> = map.keys()): string | null {
  for (const key of keys) {
    const item = map._map.get(key);
    if (item !== undefined && !item.deleted && item.length !== 1) {
      return key;
    }
  }
  return null;
}

/**
 * True when the map holds a live item with no key. `Y.Map` never reads such list content, so a
 * forged update could hide data there (ADR-0129). `Y.Map` has no list API to write it.
 */
function holdsListContent<T>(map: Y.Map<T>): boolean {
  for (let item = map._start; item !== null; item = item.right) {
    if (!item.deleted) {
      return true;
    }
  }
  return false;
}

/**
 * Checks one sticky value against its key. A sticky with no kind passes
 * and reads as domain-event (ADR-0007). A field outside ADR-0003 fails,
 * so no writer can store unbounded extra data (security finding S-005).
 */
export function checkStickyValue(key: string, value: unknown): string | null {
  if (!(value instanceof Y.Map)) {
    return "sticky value is not a map";
  }
  if (!UUID_PATTERN.test(key)) {
    return "sticky key is not a UUID";
  }
  if (value.get("id") !== key) {
    return "sticky id differs from its key";
  }
  for (const field of value.keys()) {
    if (!STICKY_FIELDS.has(field)) {
      return `field ${field.slice(0, 64)} is not part of a sticky`;
    }
  }
  if (holdsListContent(value)) {
    return "sticky holds list content";
  }
  const multiField = multiValueKey(value);
  if (multiField !== null) {
    return `field ${multiField} holds more than one value`;
  }
  if (value.has("kind") && !isStickyKind(value.get("kind"))) {
    return "kind is not one of STICKY_KINDS";
  }
  const reason =
    textReason(value.get("text")) ??
    (value.has("note") ? noteReason(value.get("note")) : null) ??
    coordinateReason("x", value.get("x")) ??
    coordinateReason("y", value.get("y"));
  if (reason !== null) {
    return reason;
  }
  const createdAt: unknown = value.get("createdAt");
  if (!isFiniteNumber(createdAt) || createdAt < 0) {
    return "createdAt is not a finite number of 0 or more";
  }
  return null;
}

/** Refuses any root name other than stickies and canvas. Reads every root of the document by default. */
export function checkRoots(
  doc: Y.Doc,
  roots: Iterable<string> = doc.share.keys(),
): string | null {
  for (const root of roots) {
    // Compares at call time: index.ts loads this module before it defines CANVAS_ROOT.
    if (root !== STICKIES_ROOT && root !== CANVAS_ROOT) {
      return `root ${root.slice(0, 64)} is not allowed`;
    }
  }
  return null;
}

/**
 * Checks the canvas root: it may hold only a phase from PHASES (ADR-0024) and a name that
 * passes isCanvasName (ADR-0181).
 * A document with no canvas root passes. The check never creates the root.
 */
export function checkCanvasRoot(doc: Y.Doc): string | null {
  if (!doc.share.has(CANVAS_ROOT)) {
    return null;
  }
  let canvas: Y.Map<unknown>;
  try {
    canvas = doc.getMap<unknown>(CANVAS_ROOT);
  } catch {
    return "canvas root is not a map";
  }
  for (const key of canvas.keys()) {
    if (key !== "phase" && key !== "name") {
      return `canvas key ${key.slice(0, 64)} is not allowed`;
    }
  }
  const multiKey = multiValueKey(canvas);
  if (multiKey !== null) {
    return `canvas key ${multiKey} holds more than one value`;
  }
  if (canvas.has("phase") && !isPhase(canvas.get("phase"))) {
    return "phase is not one of PHASES";
  }
  if (canvas.has("name") && !isCanvasName(canvas.get("name"))) {
    return "name is not a valid canvas name";
  }
  return null;
}

/**
 * Checks the roots, then only the given sticky keys. A key that the
 * stickies map no longer holds is a deleted sticky and passes.
 * Returns the first reason, or null.
 */
export function checkChangedStickies(
  doc: Y.Doc,
  changedKeys: Iterable<string>,
  roots?: Iterable<string>,
): string | null {
  const rootNames = Array.from(roots ?? doc.share.keys());
  const rootReason = checkRoots(doc, rootNames);
  if (rootReason !== null) {
    return rootReason;
  }
  if (rootNames.includes(CANVAS_ROOT)) {
    const canvasReason = checkCanvasRoot(doc);
    if (canvasReason !== null) {
      return canvasReason;
    }
  }
  const stickies = stickiesOf(doc);
  for (const key of changedKeys) {
    if (!stickies.has(key)) {
      continue;
    }
    if (multiValueKey(stickies, [key]) !== null) {
      return "sticky entry holds more than one value";
    }
    const reason = checkStickyValue(key, stickies.get(key));
    if (reason !== null) {
      return reason;
    }
  }
  return null;
}

/** Signals a REST sticky body that breaks the schema. The sync server maps it to 400 invalid-sticky. */
export class StickyInputError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(reason);
    this.name = "StickyInputError";
    this.reason = reason;
  }
}

function fail(reason: string | null): void {
  if (reason !== null) {
    throw new StickyInputError(reason);
  }
}

function readBody(body: unknown): Record<string, unknown> {
  if (!isPlainObject(body)) {
    throw new StickyInputError("body is not an object");
  }
  for (const key of Object.keys(body)) {
    if (!(INPUT_FIELDS as readonly string[]).includes(key)) {
      throw new StickyInputError(`unknown field ${key}`);
    }
  }
  return body;
}

function kindReason(kind: unknown): string | null {
  return isStickyKind(kind) ? null : "kind is not one of STICKY_KINDS";
}

/** Parses a create body: text, x, y, an optional kind, and an optional note, with no other keys. */
export function parseStickyInput(body: unknown): StickyInput {
  const fields = readBody(body);
  const { text, kind, x, y } = fields;
  fail(textReason(text));
  if ("kind" in fields) {
    fail(kindReason(kind));
  }
  fail(inputCoordinateReason("x", x));
  fail(inputCoordinateReason("y", y));
  const input: StickyInput = {
    text: text as string,
    x: x as number,
    y: y as number,
  };
  if ("kind" in fields) {
    input.kind = kind as StickyInput["kind"];
  }
  if ("note" in fields) {
    fail(noteReason(fields.note));
    input.note = fields.note as string;
  }
  return input;
}

/** Parses a patch body: any non-empty subset of text, kind, note, x, and y, with no other keys. An empty note clears it. */
export function parseStickyPatch(body: unknown): StickyPatch {
  const fields = readBody(body);
  if (Object.keys(fields).length === 0) {
    throw new StickyInputError("patch is empty");
  }
  const patch: StickyPatch = {};
  if ("text" in fields) {
    fail(textReason(fields.text));
    patch.text = fields.text as string;
  }
  if ("kind" in fields) {
    fail(kindReason(fields.kind));
    patch.kind = fields.kind as StickyPatch["kind"];
  }
  if ("note" in fields) {
    fail(noteReason(fields.note));
    patch.note = fields.note as string;
  }
  for (const name of ["x", "y"] as const) {
    if (name in fields) {
      fail(inputCoordinateReason(name, fields[name]));
      patch[name] = fields[name] as number;
    }
  }
  return patch;
}
