import * as Y from "yjs";
import { isSubject } from "./workshop";

/**
 * Batch moves (ADR-0202). An agent's tidy, or a pivotal event that makes room, moves objects that
 * people placed. The moves root keeps the old and new place of each moved object under the batch id,
 * so the History panel can put them back in one undo step. Only the server writes a record. A live
 * connection may delete one, which a person's undo does.
 */

/** The root that holds one move record for each batch that moved objects. */
export const MOVES_ROOT = "moves";
/** The board keeps this many move records. A new record drops the oldest past it. */
export const MAX_MOVE_RECORDS = 20;
/**
 * One record moves at most every sticky, lane, and frame a canvas holds: 20,000 + 50 + 500. The sum
 * stays a literal, because index.ts loads this module before it defines the caps. A test checks it.
 */
export const MAX_MOVE_PLACES = 20_550;

export type MoveRoot = "stickies" | "lanes" | "frames";

/** The fields a move changes on each kind of object. */
export const MOVE_FIELDS: Readonly<Record<MoveRoot, readonly string[]>> = {
  stickies: ["x", "y"],
  lanes: ["y", "height"],
  frames: ["x", "y", "width", "height"],
};

/** One moved object: where it was, and where the batch put it. */
export type MovePlace = { root: MoveRoot; id: string; from: Record<string, number>; to: Record<string, number> };

export type MoveRecord = { batch: string; author: string; createdAt: number; places: MovePlace[] };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RECORD_FIELDS: ReadonlySet<string> = new Set(["id", "author", "createdAt", "places"]);

export function movesOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>(MOVES_ROOT);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Checks one side of a place: exactly the fields of its root, each a finite number. */
function sideReason(root: MoveRoot, side: unknown): boolean {
  if (!isPlainObject(side)) return false;
  const fields = MOVE_FIELDS[root];
  const keys = Object.keys(side);
  return keys.length === fields.length && fields.every((field) => typeof side[field] === "number" && Number.isFinite(side[field]));
}

function placeOk(place: unknown): boolean {
  if (!isPlainObject(place)) return false;
  const keys = Object.keys(place);
  if (keys.length !== 4) return false;
  const { root, id, from, to } = place;
  if (root !== "stickies" && root !== "lanes" && root !== "frames") return false;
  if (typeof id !== "string" || !UUID_PATTERN.test(id)) return false;
  return sideReason(root, from) && sideReason(root, to);
}

/** Checks one move record against its key. A reason never quotes the record. */
export function checkMoveValue(key: string, value: unknown): string | null {
  if (!(value instanceof Y.Map)) return "move record is not a map";
  if (!UUID_PATTERN.test(key)) return "move record key is not a UUID";
  if (value.get("id") !== key) return "move record id differs from its key";
  for (const field of value.keys()) {
    if (!RECORD_FIELDS.has(field)) return `field ${field.slice(0, 64)} is not part of a move record`;
  }
  for (let item = value._start; item !== null; item = item.right) {
    if (!item.deleted) return "move record holds list content";
  }
  for (const field of value.keys()) {
    const item = value._map.get(field);
    if (item !== undefined && !item.deleted && item.length !== 1) return `field ${field} holds more than one value`;
  }
  if (!isSubject(value.get("author"))) return "author is not a subject";
  const createdAt = value.get("createdAt");
  if (typeof createdAt !== "number" || !Number.isFinite(createdAt) || createdAt < 0) return "createdAt is not a finite number of 0 or more";
  const places = value.get("places");
  if (!Array.isArray(places) || places.length > MAX_MOVE_PLACES) return `places is not a list of at most ${MAX_MOVE_PLACES}`;
  if (!places.every(placeOk)) return "a place is not a valid move";
  return null;
}

/** Checks only the given keys of the moves root. A key the root no longer holds passes. */
export function checkChangedMoves(doc: Y.Doc, changedKeys: Iterable<string>): string | null {
  if (!doc.share.has(MOVES_ROOT)) return null;
  let map: Y.Map<unknown>;
  try {
    map = doc.getMap<unknown>(MOVES_ROOT);
  } catch {
    return "moves root is not a map";
  }
  for (const key of changedKeys) {
    if (!map.has(key)) continue;
    const item = map._map.get(key);
    if (item !== undefined && !item.deleted && item.length !== 1) return "entry holds more than one value";
    const reason = checkMoveValue(key, map.get(key));
    if (reason !== null) return reason;
  }
  return null;
}

/**
 * Writes the move record of a batch, and drops the oldest records past MAX_MOVE_RECORDS. Call it
 * inside the transaction that moves the objects, so the record and the moves land together.
 */
export function recordMoves(doc: Y.Doc, marks: { author: string; batch: string }, places: readonly MovePlace[]): void {
  if (places.length === 0) return;
  const root = movesOf(doc);
  doc.transact(() => {
    const entry = new Y.Map<unknown>();
    entry.set("id", marks.batch);
    entry.set("author", marks.author);
    entry.set("createdAt", Date.now());
    entry.set("places", places.map((place) => ({ root: place.root, id: place.id, from: { ...place.from }, to: { ...place.to } })));
    root.set(marks.batch, entry);
    const records = listMoveRecords(doc);
    for (const old of records.slice(MAX_MOVE_RECORDS)) root.delete(old.batch);
  });
}

/** Every valid move record, newest first. */
export function listMoveRecords(doc: Y.Doc): MoveRecord[] {
  const records: MoveRecord[] = [];
  if (!doc.share.has(MOVES_ROOT)) return records;
  for (const [key, entry] of movesOf(doc)) {
    if (checkMoveValue(key, entry) !== null) continue;
    records.push({
      batch: key,
      author: entry.get("author") as string,
      createdAt: entry.get("createdAt") as number,
      places: (entry.get("places") as MovePlace[]).map((place) => ({ ...place, from: { ...place.from }, to: { ...place.to } })),
    });
  }
  return records.sort((a, b) => b.createdAt - a.createdAt || (a.batch < b.batch ? 1 : -1));
}

/**
 * Puts back each object of a batch's moves that still sits where the batch put it, and deletes the
 * record. An object that a person moved since keeps its new place. Returns how many it put back.
 * Call it inside the transaction of the undo.
 */
export function restoreMoves(doc: Y.Doc, batch: string): number {
  if (!doc.share.has(MOVES_ROOT)) return 0;
  const root = movesOf(doc);
  const entry = root.get(batch);
  if (entry === undefined) return 0;
  const places = checkMoveValue(batch, entry) === null ? (entry.get("places") as MovePlace[]) : [];
  let restored = 0;
  doc.transact(() => {
    for (const place of places) {
      const target = doc.getMap<Y.Map<unknown>>(place.root).get(place.id);
      if (!(target instanceof Y.Map)) continue;
      const fields = MOVE_FIELDS[place.root];
      if (!fields.every((field) => target.get(field) === place.to[field])) continue;
      for (const field of fields) target.set(field, place.from[field]);
      restored += 1;
    }
    root.delete(batch);
  });
  return restored;
}
