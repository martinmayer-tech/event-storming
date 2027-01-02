import * as Y from "yjs";
import { checkItemFields } from "./items";
import { isBatchId } from "./agentBatch";
import {
  CANVAS_ROOT,
  FLAG_FIELDS,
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
import {
  MAX_OBJECT_SIZE,
  MIN_OBJECT_SIZE,
  isObjectName,
  isObjectSize,
  normaliseObjectName,
  isConnectorArrow,
  isConnectorLabel,
  isConnectorStyle,
  normaliseConnectorLabel,
  type ConnectorInput,
  type ConnectorPatch,
  type FrameInput,
  type FramePatch,
  type LaneInput,
  type LanePatch,
} from "./boardObjects";
import {
  MAX_CANVAS_PEOPLE,
  MAX_PINS_EACH,
  MAX_VOTES_EACH,
  PEOPLE_ROOT,
  PINS_ROOT,
  REACTIONS_ROOT,
  VOTES_ROOT,
  WORKSHOP_ROOT,
  isSubject,
  isTimerSeconds,
  isVotesEach,
  isGuideDoneList,
  isWorkshopStep,
} from "./workshop";
import { reactionsReason } from "./reactions";
import { normaliseTags, tagsReason } from "./tags";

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

const INPUT_FIELDS = ["text", "kind", "note", "pivotal", "pivotalLabel", "validated", "resolved", "rephrase", "tags", "x", "y"] as const;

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
  "pivotal",
  "pivotalLabel",
  "author",
  "validated",
  "resolved",
  "rephrase",
  "batch",
  "event",
  "tags",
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
  for (const flag of FLAG_FIELDS) {
    if (value.has(flag) && value.get(flag) !== true) return `${flag} is not true`;
  }
  if (value.has("author") && !isSubject(value.get("author"))) {
    return "author is not a subject";
  }
  if (value.has("batch") && !isBatchId(value.get("batch"))) {
    return "batch is not a UUID";
  }
  if (value.has("event") && !(typeof value.get("event") === "string" && UUID_PATTERN.test(value.get("event") as string))) {
    return "event is not a sticky id";
  }
  if (value.has("pivotalLabel") && !isObjectName(value.get("pivotalLabel"))) {
    return "pivotalLabel is not a valid name";
  }
  if (value.has("tags")) {
    const tagReason = tagsReason(value.get("tags"));
    if (tagReason !== null) return tagReason;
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

/** The roots of ADR-0190. A function reads them, since index.ts loads this module first. */
// The moves root of ADR-0202 holds the places an agent batch changed.
// The items root of ADR-0240 holds shapes, strokes, free text, and plain stickies.
const OBJECT_ROOTS: ReadonlySet<string> = new Set(["lanes", "frames", "connectors", "workshop", "votes", "pins", "people", "reactions", "moves", "items"]);

/** Refuses any root name other than stickies, canvas, the board object roots, and the workshop roots of ADR-0191. Reads every root of the document by default. */
export function checkRoots(
  doc: Y.Doc,
  roots: Iterable<string> = doc.share.keys(),
): string | null {
  for (const root of roots) {
    // Compares at call time: index.ts loads this module before it defines CANVAS_ROOT.
    if (root !== STICKIES_ROOT && root !== CANVAS_ROOT && !OBJECT_ROOTS.has(root)) {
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
  for (const flag of FLAG_FIELDS) {
    if (flag in fields) {
      fail(flagReason(flag, fields[flag]));
      input[flag] = fields[flag] as boolean;
    }
  }
  if ("tags" in fields) input.tags = readTags(fields.tags);
  if ("pivotalLabel" in fields && readOldPivotalLabel(fields.pivotalLabel)) {
    if ((input.kind ?? "domain-event") !== "domain-event") fail("pivotalLabel needs a domain event");
    input.pivotal = true;
  }
  return input;
}

/**
 * Reads the deprecated pivotalLabel field (ADR-0198). A pivotal event names no phase, so the text
 * goes nowhere. A string still marks the event pivotal, as it did before, and null changes nothing.
 * Returns true when the field asks for the pivotal mark.
 */
export function readOldPivotalLabel(value: unknown): boolean {
  if (value === null) return false;
  if (typeof value !== "string") throw new StickyInputError("pivotalLabel is not a string");
  return true;
}

/** Reads a tags list from a body (ADR-0250): a list of names, normalised. Throws a StickyInputError naming the rule. */
export function readTags(value: unknown): string[] {
  if (!Array.isArray(value)) throw new StickyInputError("tags is not a list");
  try {
    return normaliseTags(value);
  } catch (error) {
    throw new StickyInputError(error instanceof Error ? error.message : "tags breaks the tag rules");
  }
}

function flagReason(name: string, value: unknown): string | null {
  return typeof value === "boolean" ? null : `${name} is not a boolean`;
}

/** Parses a patch body: any non-empty subset of text, kind, note, the three flags, x, and y, with no other keys. An empty note clears it. */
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
  for (const flag of FLAG_FIELDS) {
    if (flag in fields) {
      fail(flagReason(flag, fields[flag]));
      patch[flag] = fields[flag] as boolean;
    }
  }
  for (const name of ["x", "y"] as const) {
    if (name in fields) {
      fail(inputCoordinateReason(name, fields[name]));
      patch[name] = fields[name] as number;
    }
  }
  if ("tags" in fields) patch.tags = readTags(fields.tags);
  if ("pivotalLabel" in fields && readOldPivotalLabel(fields.pivotalLabel) && patch.pivotal === undefined) {
    patch.pivotal = true;
  }
  return patch;
}

/** The fields each board object map may hold, and how each is checked (ADR-0190). */
type FieldRule = (value: unknown) => string | null;

const nameRule: FieldRule = (value) => (isObjectName(value) ? null : "name is not a valid name");
const coordinateRule = (name: string): FieldRule => (value) =>
  isFiniteNumber(value) ? null : `${name} is not a finite number`;
const sizeRule = (name: string): FieldRule => (value) =>
  isObjectSize(value) ? null : `${name} is outside ${MIN_OBJECT_SIZE} to ${MAX_OBJECT_SIZE}`;
const idRule = (name: string): FieldRule => (value) =>
  typeof value === "string" && UUID_PATTERN.test(value) ? null : `${name} is not a sticky id`;
const createdRule: FieldRule = (value) =>
  isFiniteNumber(value) && value >= 0 ? null : "createdAt is not a finite number of 0 or more";

const OBJECT_RULES: Readonly<Record<string, Readonly<Record<string, FieldRule>>>> = {
  lanes: { name: nameRule, y: coordinateRule("y"), height: sizeRule("height"), createdAt: createdRule },
  frames: {
    name: nameRule,
    x: coordinateRule("x"),
    y: coordinateRule("y"),
    width: sizeRule("width"),
    height: sizeRule("height"),
    createdAt: createdRule,
  },
  connectors: { from: idRule("from"), to: idRule("to"), createdAt: createdRule },
};

/** The marks an agent batch adds to the objects it writes (ADR-0197). Each is optional. */
const OPTIONAL_OBJECT_RULES: Readonly<Record<string, FieldRule>> = {
  batch: (value) => (isBatchId(value) ? null : "batch is not a UUID"),
  author: (value) => (isSubject(value) ? null : "author is not a subject"),
};

/** The fields one root's entries may hold beside the required ones (ADR-0243). */
const OPTIONAL_ROOT_RULES: Readonly<Record<string, Readonly<Record<string, FieldRule>>>> = {
  connectors: {
    style: (value) => (isConnectorStyle(value) ? null : "style is not straight, elbow, or curved"),
    arrow: (value) => (isConnectorArrow(value) ? null : "arrow is not end, start, both, or none"),
    label: (value) => (isConnectorLabel(value) ? null : "label breaks the label rules"),
  },
};

/** Checks one lane, frame, or connector map against its key. Every field of OBJECT_RULES is required. */
export function checkObjectValue(root: string, key: string, value: unknown): string | null {
  const rules = OBJECT_RULES[root];
  if (rules === undefined) return `root ${root.slice(0, 64)} holds no board objects`;
  if (!(value instanceof Y.Map)) return "entry is not a map";
  if (!UUID_PATTERN.test(key)) return "entry key is not a UUID";
  if (value.get("id") !== key) return "entry id differs from its key";
  const optional = { ...OPTIONAL_OBJECT_RULES, ...(OPTIONAL_ROOT_RULES[root] ?? {}) };
  for (const field of value.keys()) {
    if (field !== "id" && !(field in rules) && !(field in optional)) {
      return `field ${field.slice(0, 64)} is not part of the entry`;
    }
  }
  if (holdsListContent(value)) return "entry holds list content";
  const multiField = multiValueKey(value);
  if (multiField !== null) return `field ${multiField} holds more than one value`;
  for (const [field, rule] of Object.entries(rules)) {
    const reason = rule(value.get(field));
    if (reason !== null) return reason;
  }
  for (const [field, rule] of Object.entries(optional)) {
    if (!value.has(field)) continue;
    const reason = rule(value.get(field));
    if (reason !== null) return reason;
  }
  if (root === "connectors" && value.get("from") === value.get("to")) return "connector joins a sticky to itself";
  return null;
}

/** The root of ADR-0240. A literal, since index.ts loads this module before items.ts. */
const ITEMS_ROOT_NAME = "items";

/** Checks the Yjs shape of one item entry, then its fields against the type table of ADR-0240. */
function itemEntryReason(key: string, value: unknown): string | null {
  if (!(value instanceof Y.Map)) return "entry is not a map";
  if (holdsListContent(value)) return "entry holds list content";
  const multiField = multiValueKey(value);
  if (multiField !== null) return `field ${multiField} holds more than one value`;
  return checkItemFields(key, value);
}

/** Checks only the given keys of one board object root. A key the root no longer holds passes. */
export function checkChangedObjects(doc: Y.Doc, root: string, changedKeys: Iterable<string>): string | null {
  if (!doc.share.has(root)) return null;
  let map: Y.Map<unknown>;
  try {
    map = doc.getMap<unknown>(root);
  } catch {
    return `${root} root is not a map`;
  }
  for (const key of changedKeys) {
    if (!map.has(key)) continue;
    if (multiValueKey(map, [key]) !== null) return "entry holds more than one value";
    const reason = root === ITEMS_ROOT_NAME ? itemEntryReason(key, map.get(key)) : checkObjectValue(root, key, map.get(key));
    if (reason !== null) return reason;
  }
  return null;
}

function readObjectBody(body: unknown, fields: readonly string[], partial: boolean): Record<string, unknown> {
  if (!isPlainObject(body)) throw new StickyInputError("body is not an object");
  for (const key of Object.keys(body)) {
    if (!fields.includes(key)) throw new StickyInputError(`unknown field ${key}`);
  }
  if (partial && Object.keys(body).length === 0) throw new StickyInputError("patch is empty");
  return body;
}

/** Reads the named fields of a lane or frame body. Names are trimmed, and sizes and coordinates bounded. */
function readObjectFields(fields: Record<string, unknown>, required: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(fields)) {
    if (field === "name") {
      const name = normaliseObjectName(value);
      if (name === null) throw new StickyInputError("name is not a valid name");
      out.name = name;
    } else if (field === "x" || field === "y") {
      fail(inputCoordinateReason(field, value));
      out[field] = value;
    } else {
      if (!isObjectSize(value)) throw new StickyInputError(`${field} is outside ${MIN_OBJECT_SIZE} to ${MAX_OBJECT_SIZE}`);
      out[field] = value;
    }
  }
  for (const field of required) {
    if (!(field in out)) throw new StickyInputError(`${field} is missing`);
  }
  return out;
}

const LANE_FIELDS = ["name", "y", "height"] as const;
const FRAME_FIELDS = ["name", "x", "y", "width", "height"] as const;

export function parseLaneInput(body: unknown): LaneInput {
  return readObjectFields(readObjectBody(body, LANE_FIELDS, false), ["name", "y"]) as LaneInput;
}

export function parseLanePatch(body: unknown): LanePatch {
  return readObjectFields(readObjectBody(body, LANE_FIELDS, true), []) as LanePatch;
}

export function parseFrameInput(body: unknown): FrameInput {
  return readObjectFields(readObjectBody(body, FRAME_FIELDS, false), ["name", "x", "y"]) as FrameInput;
}

export function parseFramePatch(body: unknown): FramePatch {
  return readObjectFields(readObjectBody(body, FRAME_FIELDS, true), []) as FramePatch;
}

/** Reads the optional style, arrow, and label of a connector body (ADR-0243). A label comes back trimmed. */
function readConnectorLook(fields: Record<string, unknown>): ConnectorPatch {
  const out: ConnectorPatch = {};
  if ("style" in fields) {
    if (!isConnectorStyle(fields.style)) throw new StickyInputError("style is not straight, elbow, or curved");
    out.style = fields.style;
  }
  if ("arrow" in fields) {
    if (!isConnectorArrow(fields.arrow)) throw new StickyInputError("arrow is not end, start, both, or none");
    out.arrow = fields.arrow;
  }
  if ("label" in fields) {
    const label = normaliseConnectorLabel(fields.label);
    if (label === null) throw new StickyInputError("label is not 0 to 120 code points of plain text");
    out.label = label;
  }
  return out;
}

/** Parses a connector body: two sticky or item ids, in lower case, and an optional style, arrow, and label. */
export function parseConnectorInput(body: unknown): ConnectorInput {
  const fields = readObjectBody(body, ["from", "to", "style", "arrow", "label"], false);
  for (const name of ["from", "to"] as const) {
    const value = fields[name];
    if (typeof value !== "string" || !UUID_PATTERN.test(value)) throw new StickyInputError(`${name} is not a sticky id`);
  }
  const look = readConnectorLook(fields);
  if (look.label === "") delete look.label;
  return { from: (fields.from as string).toLowerCase(), to: (fields.to as string).toLowerCase(), ...look };
}

/** Parses a connector patch: a style, an arrow, or a label. An empty label removes it. */
export function parseConnectorPatch(body: unknown): ConnectorPatch {
  return readConnectorLook(readObjectBody(body, ["style", "arrow", "label"], true));
}

/** The keys the workshop root may hold, and how each is checked (ADR-0191). */
const WORKSHOP_RULES: Readonly<Record<string, FieldRule>> = {
  step: (value) => (isWorkshopStep(value) ? null : "step is not one of WORKSHOP_STEPS"),
  timerEndsAt: (value) => (isFiniteNumber(value) && value >= 0 ? null : "timerEndsAt is not a finite number of 0 or more"),
  timerSeconds: (value) => (isTimerSeconds(value) ? null : "timerSeconds is outside the range"),
  holdHotspots: (value) => (value === true ? null : "holdHotspots is not true"),
  narrator: (value) => (isSubject(value) ? null : "narrator is not a subject"),
  voteState: (value) => (value === "open" || value === "revealed" ? null : "voteState is not open or revealed"),
  votesEach: (value) => (isVotesEach(value) ? null : `votesEach is not 1 to ${MAX_VOTES_EACH}`),
  askedMissing: (value) => (value === true ? null : "askedMissing is not true"),
  hideReactions: (value) => (value === true ? null : "hideReactions is not true"),
  guideDone: (value) => (isGuideDoneList(value) ? null : "guideDone is not a list of distinct guide step ids"),
};

/** A list of sticky ids of at most `cap` entries. Duplicates count, as two votes on one item do. */
function idListReason(value: unknown, cap: number, what: string): string | null {
  if (!Array.isArray(value)) return `${what} is not a list`;
  if (value.length > cap) return `${what} holds more than ${cap} entries`;
  for (const id of value) {
    if (typeof id !== "string" || !UUID_PATTERN.test(id)) return `${what} holds an entry that is not a sticky id`;
  }
  return null;
}

/** The per-key value rule of each keyed workshop root. */
const KEYED_RULES: Readonly<Record<string, FieldRule>> = {
  [VOTES_ROOT]: (value) => idListReason(value, MAX_VOTES_EACH, "ballot"),
  [PINS_ROOT]: (value) => idListReason(value, MAX_PINS_EACH, "pins"),
  [PEOPLE_ROOT]: (value) => (isCanvasName(value) ? null : "name is not a valid name"),
  // A call at check time, since index.ts loads this module before reactions.ts (ADR-0206).
  [REACTIONS_ROOT]: (value) => reactionsReason(value),
};

/** The entry cap of each keyed workshop root. */
export const WORKSHOP_ROOT_CAP = MAX_CANVAS_PEOPLE;

/**
 * Checks only the given keys of one workshop root (ADR-0191). A key the root no longer holds passes.
 * Who may change which key is a rule of the sync server, which knows the writer.
 */
export function checkChangedWorkshop(doc: Y.Doc, root: string, changedKeys: Iterable<string>): string | null {
  if (!doc.share.has(root)) return null;
  let map: Y.Map<unknown>;
  try {
    map = doc.getMap<unknown>(root);
  } catch {
    return `${root} root is not a map`;
  }
  for (const key of changedKeys) {
    if (!map.has(key)) continue;
    if (multiValueKey(map, [key]) !== null) return "entry holds more than one value";
    const value = map.get(key);
    if (root === WORKSHOP_ROOT) {
      const rule = WORKSHOP_RULES[key];
      if (rule === undefined) return `workshop key ${key.slice(0, 64)} is not allowed`;
      const reason = rule(value);
      if (reason !== null) return reason;
      continue;
    }
    const rule = KEYED_RULES[root];
    if (rule === undefined) return `root ${root.slice(0, 64)} holds no workshop entries`;
    if (!isSubject(key)) return "entry key is not a subject";
    const reason = rule(value);
    if (reason !== null) return reason;
  }
  return null;
}
