import * as Y from "yjs";
import { deleteConnectorsOf } from "./boardObjects";
import { isSubject } from "./workshop";
import { isBatchId } from "./agentBatch";
import { normaliseTags, writeTags } from "./tags";

export const MAX_STICKY_TEXT_LENGTH = 500;

/** The longest technology note a sticky may hold (ADR-0024). */
export const MAX_STICKY_NOTE_LENGTH = 500;

/**
 * The largest absolute x or y of a new or moved sticky (ADR-0080). At the largest zoom, the view
 * can still centre a sticky this far out. Stored stickies past it still pass the document check.
 */
export const MAX_COORDINATE = 1e8;

/** The most stickies one canvas may hold, ten times the workshop target (ADR-0151). */
export const MAX_CANVAS_STICKIES = 20_000;

/** Holds for a finite number within MAX_COORDINATE either way. */
export function isStickyCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= MAX_COORDINATE;
}

/**
 * The thirteen sticky kind ids, in legend order (ADR-0006). The book kinds of ADR-0188 come next, then
 * the label of ADR-0190, and the glossary of ADR-0193 comes last, so every stored kind keeps its place.
 */
export const STICKY_KINDS = [
  "domain-event",
  "command",
  "actor",
  "policy",
  "read-model",
  "external-system",
  "aggregate",
  "hotspot",
  "opportunity",
  "value-created",
  "value-destroyed",
  "label",
  "glossary",
] as const;

export type StickyKind = (typeof STICKY_KINDS)[number];

/** The kind a sticky reads as when it holds no kind field (ADR-0007). */
export const DEFAULT_STICKY_KIND: StickyKind = "domain-event";

/**
 * The EventStorming workshop formats, in method order (ADR-0024, ADR-0198). The book calls these
 * formats. It keeps "phase" for the stages of the business flow between pivotal events.
 */
export const FORMATS = [
  "big-picture",
  "process-modelling",
  "software-design",
] as const;

export type Format = (typeof FORMATS)[number];

export const FORMAT_LABELS: Readonly<Record<Format, string>> = {
  "big-picture": "Big Picture",
  "process-modelling": "Process Modelling",
  "software-design": "Software Design",
};

/** The format a canvas reads as when it holds no format. */
export const DEFAULT_FORMAT: Format = "big-picture";

/** The Yjs root that holds the canvas settings: the format and the name. */
export const CANVAS_ROOT = "canvas";

/** The key of the canvas root that holds the format. It keeps its old name, so saved boards need no migration (ADR-0198). */
const FORMAT_KEY = "phase";

function kindsOf(kinds: readonly StickyKind[]): readonly StickyKind[] {
  return STICKY_KINDS.filter((kind) => kinds.includes(kind));
}

/**
 * The kinds each format offers in the palette and legend, in STICKY_KINDS order.
 * The format guides the palette, the legend, and the format guide of ADR-0207. No write path refuses a kind because of it.
 */
export const FORMAT_KINDS: Readonly<Record<Format, readonly StickyKind[]>> = {
  "big-picture": kindsOf([
    "domain-event",
    "actor",
    "external-system",
    "hotspot",
    "opportunity",
    "value-created",
    "value-destroyed",
    "glossary",
  ]),
  "process-modelling": kindsOf([
    "domain-event",
    "command",
    "actor",
    "policy",
    "read-model",
    "external-system",
    "hotspot",
    "opportunity",
    "value-created",
    "value-destroyed",
    "glossary",
  ]),
  // A label is board structure, not a kind of the method, so no palette lists it (ADR-0190).
  "software-design": STICKY_KINDS.filter((kind) => kind !== "label"),
};

export function isFormat(value: unknown): value is Format {
  return (FORMATS as readonly unknown[]).includes(value);
}

/** Reads the canvas format. A missing root or key reads as big-picture. Never creates the root. */
export function formatOf(doc: Y.Doc): Format {
  if (!doc.share.has(CANVAS_ROOT)) {
    return DEFAULT_FORMAT;
  }
  const format: unknown = doc.getMap(CANVAS_ROOT).get(FORMAT_KEY);
  return isFormat(format) ? format : DEFAULT_FORMAT;
}

/**
 * Writes the format in one transaction. Writes nothing when the stored format matches.
 * Throws a RangeError for an unknown format and changes nothing.
 */
export function setFormat(doc: Y.Doc, format: Format): void {
  if (!isFormat(format)) {
    throw new RangeError("Format is not one of FORMATS");
  }
  const canvas = doc.getMap<unknown>(CANVAS_ROOT);
  if (canvas.get(FORMAT_KEY) === format) {
    return;
  }
  doc.transact(() => {
    canvas.set(FORMAT_KEY, format);
  });
}

/** @deprecated Use FORMATS. The old name of the workshop formats (ADR-0198). */
export const PHASES = FORMATS;
/** @deprecated Use Format. */
export type Phase = Format;
/** @deprecated Use FORMAT_LABELS. */
export const PHASE_LABELS = FORMAT_LABELS;
/** @deprecated Use DEFAULT_FORMAT. */
export const DEFAULT_PHASE = DEFAULT_FORMAT;
/** @deprecated Use FORMAT_KINDS. */
export const PHASE_KINDS = FORMAT_KINDS;
/** @deprecated Use isFormat. */
export const isPhase = isFormat;
/** @deprecated Use formatOf. */
export const phaseOf = formatOf;
/** @deprecated Use setFormat. */
export const setPhase = setFormat;

/** The longest canvas name, in code points (ADR-0181). */
export const MAX_CANVAS_NAME_LENGTH = 80;

/** The name a canvas reads as when it holds no name (ADR-0181). */
export const DEFAULT_CANVAS_NAME = "Untitled canvas";

/** The key of the canvas root that holds the name. */
const NAME_KEY = "name";

/**
 * Characters a name may not hold: control characters, line and paragraph separators, bidi
 * overrides and isolates, and lone surrogates. Each can hide or reorder text (ADR-0181).
 */
const NAME_FORBIDDEN =
  /[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/u;

/**
 * Holds for a stored canvas name: a string of 1 to MAX_CANVAS_NAME_LENGTH code points, with no
 * space at either end and no forbidden character.
 */
export function isCanvasName(value: unknown): value is string {
  if (typeof value !== "string" || value !== value.trim()) {
    return false;
  }
  const length = Array.from(value).length;
  return length >= 1 && length <= MAX_CANVAS_NAME_LENGTH && !NAME_FORBIDDEN.test(value);
}

/** Trims a name that a person typed. Returns null when the result is not a valid name. */
export function normaliseCanvasName(raw: unknown): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const name = raw.trim();
  return isCanvasName(name) ? name : null;
}

/** True when the canvas holds a name of its own. Never creates the canvas root. */
export function hasCanvasName(doc: Y.Doc): boolean {
  return doc.share.has(CANVAS_ROOT) && isCanvasName(doc.getMap(CANVAS_ROOT).get(NAME_KEY));
}

/** Reads the canvas name. A missing root or key reads as DEFAULT_CANVAS_NAME. Never creates the root. */
export function nameOf(doc: Y.Doc): string {
  if (!doc.share.has(CANVAS_ROOT)) {
    return DEFAULT_CANVAS_NAME;
  }
  const name: unknown = doc.getMap(CANVAS_ROOT).get(NAME_KEY);
  return isCanvasName(name) ? name : DEFAULT_CANVAS_NAME;
}

/**
 * Writes the name in one transaction. Writes nothing when the stored name matches.
 * Throws a RangeError for a name that fails isCanvasName and changes nothing.
 */
export function setCanvasName(doc: Y.Doc, name: string): void {
  if (!isCanvasName(name)) {
    throw new RangeError("Name is not a valid canvas name");
  }
  const canvas = doc.getMap<unknown>(CANVAS_ROOT);
  if (canvas.get(NAME_KEY) === name) {
    return;
  }
  doc.transact(() => {
    canvas.set(NAME_KEY, name);
  });
}

export type StickyInput = {
  text: string;
  kind?: StickyKind;
  /** An empty note stores no key. */
  note?: string;
  /** Marks a pivotal event (ADR-0190). False stores no key. */
  pivotal?: boolean;
  /** The subject of the person or agent who wrote the sticky (ADR-0191). */
  author?: string;
  /** Marks an event the walk-through checked (ADR-0191). False stores no key. */
  validated?: boolean;
  /** Marks a hotspot the group resolved (ADR-0191). False stores no key. */
  resolved?: boolean;
  /** Flags a sticky to reword, the book's quiet turn (ADR-0193). False stores no key. */
  rephrase?: boolean;
  /** The tags of ADR-0250. */
  tags?: readonly string[];
  x: number;
  y: number;
};

export type Sticky = {
  id: string;
  kind: StickyKind;
  text: string;
  x: number;
  y: number;
  createdAt: number;
  /** Present only when the sticky holds a non-empty note. */
  note?: string;
  /** Present only on a pivotal event (ADR-0190). */
  pivotal?: true;
  /** The subject of the writer, when the sticky records one (ADR-0191). */
  author?: string;
  /** Present only on a validated event (ADR-0191). */
  validated?: true;
  /** Present only on a resolved hotspot (ADR-0191). */
  resolved?: true;
  /** Present only on a sticky flagged to reword (ADR-0193). */
  rephrase?: true;
  /** The tags of ADR-0250, 1 to 10 names. */
  tags?: string[];
  /** The agent batch that added the sticky (ADR-0194). It stays, so the history panel can undo the batch (ADR-0197). */
  batch?: string;
  /**
   * The id of the domain event an agent batch linked the sticky to (ADR-0202). Readers trust it only
   * while the sticky stays in that event's column, so a sticky that a person drags away reads as unlinked.
   */
  event?: string;
};

export type StickyPatch = {
  text?: string;
  kind?: StickyKind;
  /** An empty note deletes the key. */
  note?: string;
  /** True marks a pivotal event, and false deletes the key. Either value deletes an old phase label (ADR-0190, ADR-0198). */
  pivotal?: boolean;
  /** True ticks the sticky as validated, and false deletes the key (ADR-0191). */
  validated?: boolean;
  /** True marks the sticky resolved, and false deletes the key (ADR-0191). */
  resolved?: boolean;
  /** True flags the sticky to reword, and false deletes the key (ADR-0193). */
  rephrase?: boolean;
  /** The tags of ADR-0250. An empty list clears them. */
  tags?: readonly string[];
  x?: number;
  y?: number;
};

const PATCH_FIELDS = ["text", "kind", "x", "y"] as const;

/** The true-or-absent flags of a sticky: pivotal (ADR-0190), validated, resolved (ADR-0191), and rephrase (ADR-0193). */
export const FLAG_FIELDS = ["pivotal", "validated", "resolved", "rephrase"] as const;

/** The sticky key where versions before ADR-0198 stored a phase label. The schema still allows it, and readers drop it. */
export const OLD_PIVOTAL_LABEL = "pivotalLabel";

/** Internal accessor shared with canvasJson. */
export function stickiesOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>("stickies");
}

export function isStickyKind(value: unknown): value is StickyKind {
  return (STICKY_KINDS as readonly unknown[]).includes(value);
}

/** Throws a RangeError for any given field that breaks a sticky rule. */
function assertValidFields(patch: StickyPatch): void {
  if (patch.kind !== undefined && !isStickyKind(patch.kind)) {
    throw new RangeError("Sticky kind is not one of STICKY_KINDS");
  }
  if (patch.text !== undefined && patch.text.length > MAX_STICKY_TEXT_LENGTH) {
    throw new RangeError(
      `Sticky text exceeds ${MAX_STICKY_TEXT_LENGTH} characters`,
    );
  }
  if (patch.note !== undefined && patch.note.length > MAX_STICKY_NOTE_LENGTH) {
    throw new RangeError(
      `Sticky note exceeds ${MAX_STICKY_NOTE_LENGTH} characters`,
    );
  }
  for (const coordinate of [patch.x, patch.y]) {
    if (coordinate !== undefined && !Number.isFinite(coordinate)) {
      throw new RangeError("Sticky coordinates must be finite numbers");
    }
    if (coordinate !== undefined && !isStickyCoordinate(coordinate)) {
      throw new RangeError(`Sticky coordinates must lie within ${MAX_COORDINATE} either way`);
    }
  }
}

/** Signals an add or an import that would take the canvas past MAX_CANVAS_STICKIES. */
export class CanvasFullError extends Error {
  constructor() {
    super(`a canvas holds at most ${MAX_CANVAS_STICKIES.toLocaleString("en-GB")} stickies`);
    this.name = "CanvasFullError";
  }
}

/** Holds when `adding` more stickies would take the canvas past MAX_CANVAS_STICKIES. */
export function exceedsCanvasCap(doc: Y.Doc, adding = 1): boolean {
  const stickies = stickiesOf(doc);
  // `_map` also holds deleted keys, so a small one needs no walk. `size` walks every key.
  if (stickies._map.size + adding <= MAX_CANVAS_STICKIES) return false;
  return stickies.size + adding > MAX_CANVAS_STICKIES;
}

/** Throws a CanvasFullError on a full canvas, and writes nothing. */
export function addSticky(doc: Y.Doc, input: StickyInput): Sticky {
  assertValidFields(input);
  if (input.author !== undefined && !isSubject(input.author)) {
    throw new RangeError("Sticky author is not a subject");
  }
  if (exceedsCanvasCap(doc)) throw new CanvasFullError();

  const sticky: Sticky = {
    id: crypto.randomUUID(),
    kind: input.kind ?? DEFAULT_STICKY_KIND,
    text: input.text,
    x: input.x,
    y: input.y,
    createdAt: nextCreatedAt(Date.now()),
  };
  if (input.note !== undefined && input.note !== "") {
    sticky.note = input.note;
  }
  if (input.pivotal === true) {
    sticky.pivotal = true;
  }
  if (input.author !== undefined) sticky.author = input.author;
  if (input.validated === true) sticky.validated = true;
  if (input.resolved === true) sticky.resolved = true;
  if (input.rephrase === true) sticky.rephrase = true;
  if (input.tags !== undefined) {
    const tags = normaliseTags(input.tags);
    if (tags.length > 0) sticky.tags = tags;
  }

  stickiesOf(doc).set(sticky.id, new Y.Map<unknown>(Object.entries(sticky)));

  return sticky;
}

/**
 * Sets each patch field whose value differs, in one transaction.
 * Returns false and writes nothing for an unknown id.
 */
export function updateSticky(
  doc: Y.Doc,
  id: string,
  patch: StickyPatch,
): boolean {
  assertValidFields(patch);

  const sticky = stickiesOf(doc).get(id);
  if (sticky === undefined) {
    return false;
  }

  const changed = PATCH_FIELDS.filter(
    (field) => patch[field] !== undefined && sticky.get(field) !== patch[field],
  );
  const note = patch.note;
  const noteChanged =
    note !== undefined &&
    (note === "" ? sticky.has("note") : sticky.get("note") !== note);
  const flags = FLAG_FIELDS.filter(
    (field) => patch[field] !== undefined && (sticky.get(field) === true) !== patch[field],
  );
  // A pivotal event names no phase (ADR-0198). Any write to the flag deletes a label an older version stored.
  const labelChanged = patch.pivotal !== undefined && sticky.has(OLD_PIVOTAL_LABEL);
  const tags = patch.tags === undefined ? undefined : normaliseTags(patch.tags);
  const held = sticky.get("tags");
  const tagsChanged =
    tags !== undefined &&
    (tags.length === 0 ? sticky.has("tags") : JSON.stringify(held) !== JSON.stringify(tags));
  if (changed.length > 0 || noteChanged || flags.length > 0 || labelChanged || tagsChanged) {
    doc.transact(() => {
      if (tagsChanged) writeTags(sticky, tags);
      for (const field of changed) {
        sticky.set(field, patch[field]);
      }
      if (noteChanged) {
        if (note === "") {
          sticky.delete("note");
        } else {
          sticky.set("note", note);
        }
      }
      for (const field of flags) {
        if (patch[field]) sticky.set(field, true);
        else sticky.delete(field);
      }
      if (labelChanged) sticky.delete(OLD_PIVOTAL_LABEL);
    });
  }

  return true;
}

/**
 * Removes the sticky and every connector that touches it, in one transaction, so one undo brings
 * both back (ADR-0190). Returns false for an unknown id.
 */
export function deleteSticky(doc: Y.Doc, id: string): boolean {
  const stickies = stickiesOf(doc);
  if (!stickies.has(id)) {
    return false;
  }
  doc.transact(() => {
    stickies.delete(id);
    deleteConnectorsOf(doc, id);
  });
  return true;
}

/** A last time further ahead than this means the clock moved back, so the next sticky follows the clock. */
const MAX_CREATED_AHEAD_MS = 10_000;
let lastCreatedAt = Number.NEGATIVE_INFINITY;

/**
 * Returns a creation time after every earlier one of this process (ADR-0160). Two stickies made
 * in the same millisecond would otherwise list in the order of their random ids.
 */
export function nextCreatedAt(now: number): number {
  const next = lastCreatedAt + 1;
  lastCreatedAt = next > now && next - now <= MAX_CREATED_AHEAD_MS ? next : now;
  return lastCreatedAt;
}

/** Orders by creation time, then by id so ties are deterministic. The board page sorts with it too (ADR-0186). */
export function compareStickies(a: Sticky, b: Sticky): number {
  if (a.createdAt !== b.createdAt) {
    return a.createdAt - b.createdAt;
  }
  if (a.id === b.id) {
    return 0;
  }
  return a.id < b.id ? -1 : 1;
}

/** Reads a sticky map. A note that is not a non-empty string reads as no note. */
function readSticky(entry: Y.Map<unknown>): Sticky {
  const sticky = entry.toJSON() as Sticky;
  if ("note" in sticky && (typeof sticky.note !== "string" || sticky.note === "")) {
    delete sticky.note;
  }
  for (const field of FLAG_FIELDS) {
    if (field in sticky && sticky[field] !== true) delete sticky[field];
  }
  if ("author" in sticky && !isSubject(sticky.author)) delete sticky.author;
  if ("batch" in sticky && !isBatchId(sticky.batch)) delete sticky.batch;
  // A link holds a sticky id, the same UUID form as a batch id (ADR-0202).
  if ("event" in sticky && !isBatchId(sticky.event)) delete sticky.event;
  // An older version stored a phase label on a pivotal event. No reader shows it (ADR-0198).
  delete (sticky as { [OLD_PIVOTAL_LABEL]?: unknown })[OLD_PIVOTAL_LABEL];
  return isStickyKind(sticky.kind)
    ? sticky
    : { ...sticky, kind: DEFAULT_STICKY_KIND };
}

/** Reads one sticky by id, or undefined. It reads that sticky alone, so it costs the same on any canvas size. */
export function getSticky(doc: Y.Doc, id: string): Sticky | undefined {
  const entry = stickiesOf(doc).get(id);
  return entry instanceof Y.Map ? readSticky(entry) : undefined;
}

export function listStickies(doc: Y.Doc): Sticky[] {
  return Array.from(stickiesOf(doc).values(), readSticky).sort(
    compareStickies,
  );
}

/** Every sticky in no set order, for a reader that sorts its own results, such as the search. */
export function listStickiesUnsorted(doc: Y.Doc): Sticky[] {
  return Array.from(stickiesOf(doc).values(), readSticky);
}

export * from "./boardObjects";
export * from "./workshop";
export * from "./reactions";
export * from "./templates";
export * from "./canvasJson";
export * from "./schema";
export * from "./chat";
export * from "./agentBatch";
export * from "./arrange";
export * from "./denseLayout";
export * from "./batchMoves";
export * from "./pivotalEvent";
export * from "./formatGuide";
export * from "./report";
export * from "./liveAwareness";
export * from "./snapshots";
export * from "./items";
export * from "./connectorRoute";
export * from "./layout";
export * from "./tags";
export * from "./mindMap";
export * from "./search";
export * from "./richText";
export * from "./tableCells";
export * from "./pasteGrid";
