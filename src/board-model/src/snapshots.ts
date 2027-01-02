import * as Y from "yjs";
import { CONNECTORS_ROOT, FRAMES_ROOT, LANES_ROOT, listConnectors, listFrames, listLanes } from "./boardObjects";
import { MOVES_ROOT } from "./batchMoves";
import type { BoardImageInput } from "./image/boardSvg";
import type { PillInput } from "./image/badgeLook";
import { CANVAS_ROOT, STICKIES_ROOT, listStickies, nameOf, normaliseCanvasName, type Sticky } from "./index";
import { ITEMS_ROOT, listItems } from "./items";
import { reactionTally } from "./reactions";
import { REACTIONS_ROOT, VOTES_ROOT, WORKSHOP_ROOTS, WORKSHOP_STEPS, peopleOf, reactionsHidden, readWorkshop, type WorkshopStep } from "./workshop";

/**
 * Board snapshots (ADR-0210). A snapshot keeps the board document as it stood at one moment. The sync
 * server stores its Yjs state, and every reader draws, reports, or compares it with the code that reads
 * the live board. Awareness, which carries cursors, edit outlines, and locks, lives outside the document,
 * so no snapshot holds it.
 */

/** The most snapshots one canvas keeps. */
export const MAX_SNAPSHOTS = 50;
/** The largest stored state of one snapshot, in bytes. */
export const MAX_SNAPSHOT_BYTES = 8 * 1024 * 1024;
/** A sticky that moved less than this far, in board units, reads as unmoved. */
export const MOVE_TOLERANCE = 1;

/**
 * A board document with its roots defined before any update applies, as the update check does. The list
 * is built at each call, since this module and the index import each other.
 */
function emptyBoard(): Y.Doc {
  const doc = new Y.Doc();
  for (const root of [STICKIES_ROOT, CANVAS_ROOT, LANES_ROOT, FRAMES_ROOT, CONNECTORS_ROOT, ITEMS_ROOT, MOVES_ROOT, ...WORKSHOP_ROOTS]) doc.getMap(root);
  return doc;
}

/** Empties a root of per-person entries. */
function clearRoot(doc: Y.Doc, root: string): void {
  const map = doc.getMap<unknown>(root);
  for (const key of [...map.keys()]) map.delete(key);
}

/**
 * The state a snapshot stores: a copy of the board document. Ballots stay out until the reveal, and
 * reactions stay out while the facilitator hides them, so a snapshot keeps nothing the board hid.
 */
export function snapshotState(doc: Y.Doc): Uint8Array {
  const copy = emptyBoard();
  try {
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(doc));
    const workshop = readWorkshop(copy);
    copy.transact(() => {
      if (workshop.vote?.state !== "revealed") clearRoot(copy, VOTES_ROOT);
      if (reactionsHidden(workshop)) clearRoot(copy, REACTIONS_ROOT);
    });
    return Y.encodeStateAsUpdate(copy);
  } finally {
    copy.destroy();
  }
}

/** Reads a stored snapshot state into a board document. Throws when the bytes are not a Yjs update. */
export function loadSnapshot(state: Uint8Array): Y.Doc {
  const doc = emptyBoard();
  try {
    Y.applyUpdate(doc, state);
  } catch (error) {
    doc.destroy();
    throw error;
  }
  return doc;
}

/** Trims a snapshot name that a person or an agent typed, with the canvas name rules. Null when it fails them. */
export function normaliseSnapshotName(raw: unknown): string | null {
  return normaliseCanvasName(raw);
}

/** The name of a workshop step, such as "Chaotic exploration". */
export function stepName(step: WorkshopStep): string {
  return WORKSHOP_STEPS.find((entry) => entry.id === step)?.name ?? step;
}

/** The name an automatic snapshot takes when a step ends, such as "End of Chaotic exploration". */
export function automaticSnapshotName(step: WorkshopStep | null): string {
  return step === null ? "Before the first step" : `End of ${stepName(step)}`;
}

/** The reactions a picture draws: none while they hide, and no reader's own mark (ADR-0206). */
export function imageReactionsOf(doc: Y.Doc): Map<string, PillInput[]> {
  if (reactionsHidden(readWorkshop(doc))) return new Map();
  return new Map([...reactionTally(doc)].map(([id, rows]) => [id, rows.map(({ reaction, emoji, count }) => ({ reaction, emoji, count }))]));
}

/** What the shared renderer draws of a board document: the server image, the app export, and a snapshot all read it. */
export function boardImageInputOf(doc: Y.Doc): BoardImageInput {
  return {
    name: nameOf(doc),
    stickies: listStickies(doc),
    lanes: listLanes(doc),
    frames: listFrames(doc),
    connectors: listConnectors(doc),
    items: listItems(doc),
    authorNames: peopleOf(doc),
    reactions: imageReactionsOf(doc),
  };
}

/** The sticky fields a compare reports as changed. A move is reported apart. */
export const DIFF_FIELDS = ["text", "kind", "note", "pivotal", "validated", "resolved", "rephrase"] as const;
export type DiffField = (typeof DIFF_FIELDS)[number];

/** The value of a compared field, with an absent note as empty text and an absent flag as false. */
export type DiffValue = string | boolean;

export type StickyRef = { id: string; kind: Sticky["kind"]; text: string };
export type MovedSticky = StickyRef & { from: { x: number; y: number }; to: { x: number; y: number } };
export type ChangedSticky = StickyRef & {
  fields: DiffField[];
  before: Partial<Record<DiffField, DiffValue>>;
  after: Partial<Record<DiffField, DiffValue>>;
};

/** What changed between two boards. A sticky that moved and changed shows in both lists. */
export type StickyDiff = {
  added: StickyRef[];
  removed: StickyRef[];
  moved: MovedSticky[];
  changed: ChangedSticky[];
  /** Stickies on both boards with no move and no change. */
  unchanged: number;
};

function fieldValue(sticky: Sticky, field: DiffField): DiffValue {
  if (field === "text" || field === "kind") return sticky[field];
  if (field === "note") return sticky.note ?? "";
  return sticky[field] === true;
}

function refOf(sticky: Sticky): StickyRef {
  return { id: sticky.id, kind: sticky.kind, text: sticky.text };
}

/**
 * Compares the stickies of two boards by id. A sticky only in the later board was added, and one only in
 * the earlier board was removed. Each list keeps the board's timeline order.
 */
export function diffStickies(before: readonly Sticky[], after: readonly Sticky[]): StickyDiff {
  const earlier = new Map(before.map((sticky) => [sticky.id, sticky]));
  const later = new Set(after.map((sticky) => sticky.id));
  const diff: StickyDiff = { added: [], removed: [], moved: [], changed: [], unchanged: 0 };
  for (const sticky of after) {
    const old = earlier.get(sticky.id);
    if (!old) {
      diff.added.push(refOf(sticky));
      continue;
    }
    const moved = Math.abs(old.x - sticky.x) >= MOVE_TOLERANCE || Math.abs(old.y - sticky.y) >= MOVE_TOLERANCE;
    if (moved) diff.moved.push({ ...refOf(sticky), from: { x: old.x, y: old.y }, to: { x: sticky.x, y: sticky.y } });
    const fields = DIFF_FIELDS.filter((field) => fieldValue(old, field) !== fieldValue(sticky, field));
    if (fields.length > 0) {
      diff.changed.push({
        ...refOf(sticky),
        fields,
        before: Object.fromEntries(fields.map((field) => [field, fieldValue(old, field)])),
        after: Object.fromEntries(fields.map((field) => [field, fieldValue(sticky, field)])),
      });
    }
    if (!moved && fields.length === 0) diff.unchanged += 1;
  }
  for (const sticky of before) if (!later.has(sticky.id)) diff.removed.push(refOf(sticky));
  return diff;
}
