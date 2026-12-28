import * as Y from "yjs";
import { isCanvasName, isStickyCoordinate, nextCreatedAt, normaliseCanvasName, stickiesOf } from "./index";

/**
 * Lanes, frames, and connectors (ADR-0190). Each lives in its own Yjs root, keyed by a UUID, so the
 * update check reads only the entries a change touched. A frame stores no list of its contents: a drag
 * reads what lies inside it at the start.
 */

/** The root that holds the swimlanes. */
export const LANES_ROOT = "lanes";
/** The root that holds the frames. */
export const FRAMES_ROOT = "frames";
/** The root that holds the connectors. */
export const CONNECTORS_ROOT = "connectors";

/** The most lanes one canvas may hold. A Big Picture board needs a handful. */
export const MAX_CANVAS_LANES = 50;
/** The most frames one canvas may hold. */
export const MAX_CANVAS_FRAMES = 500;
/** The most connectors one canvas may hold, one per sticky of the sticky cap. */
export const MAX_CANVAS_CONNECTORS = 20_000;

/** The smallest lane height and frame side, in canvas pixels. */
export const MIN_OBJECT_SIZE = 40;
/** The largest lane height and frame side, in canvas pixels. */
export const MAX_OBJECT_SIZE = 100_000;

/** The height a new lane takes when none is given. */
export const DEFAULT_LANE_HEIGHT = 240;
/** The size a new frame takes when none is given. */
export const DEFAULT_FRAME_WIDTH = 640;
export const DEFAULT_FRAME_HEIGHT = 400;

/** The marks an agent batch leaves on each object it writes, so the history panel can undo the batch (ADR-0197). */
export type BatchMarks = { batch?: string; author?: string };

export type Lane = { id: string; name: string; y: number; height: number; createdAt: number } & BatchMarks;
export type LaneInput = { name: string; y: number; height?: number };
export type LanePatch = { name?: string; y?: number; height?: number };

export type Frame = {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  createdAt: number;
} & BatchMarks;
export type FrameInput = { name: string; x: number; y: number; width?: number; height?: number };
export type FramePatch = { name?: string; x?: number; y?: number; width?: number; height?: number };

/** An arrow from one sticky to another. */
export type Connector = { id: string; from: string; to: string; createdAt: number } & BatchMarks;
export type ConnectorInput = { from: string; to: string };

/** Signals an add that would take the canvas past the cap of a board object. */
export class BoardObjectsFullError extends Error {
  constructor(what: string, cap: number) {
    super(`a canvas holds at most ${cap.toLocaleString("en-GB")} ${what}`);
    this.name = "BoardObjectsFullError";
  }
}

/** A lane or frame name follows the canvas name rules: 1 to 80 code points, trimmed, with no control character. */
export function isObjectName(value: unknown): value is string {
  return isCanvasName(value);
}

/** Holds for a finite size from MIN_OBJECT_SIZE to MAX_OBJECT_SIZE. */
export function isObjectSize(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= MIN_OBJECT_SIZE && value <= MAX_OBJECT_SIZE;
}

export function lanesOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>(LANES_ROOT);
}

export function framesOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>(FRAMES_ROOT);
}

export function connectorsOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>(CONNECTORS_ROOT);
}

function assertName(name: unknown): void {
  if (name !== undefined && !isObjectName(name)) throw new RangeError("Name is not a valid name");
}

function assertCoordinate(value: unknown): void {
  if (value !== undefined && !isStickyCoordinate(value)) throw new RangeError("Coordinate is outside the range");
}

function assertSize(value: unknown): void {
  if (value !== undefined && !isObjectSize(value)) throw new RangeError("Size is outside the range");
}

/** Holds when `adding` more entries would take the root past `cap`. */
function exceeds<T>(root: Y.Map<T>, cap: number, adding: number): boolean {
  if (root._map.size + adding <= cap) return false;
  return root.size + adding > cap;
}

function store(root: Y.Map<Y.Map<unknown>>, value: Record<string, unknown> & { id: string }): void {
  root.set(value.id, new Y.Map<unknown>(Object.entries(value)));
}

/** Sets each given field whose value differs, in one transaction. Returns false for an unknown id. */
function patchEntry(doc: Y.Doc, root: Y.Map<Y.Map<unknown>>, id: string, patch: Record<string, unknown>): boolean {
  const entry = root.get(id);
  if (entry === undefined) return false;
  const changed = Object.entries(patch).filter(([field, value]) => value !== undefined && entry.get(field) !== value);
  if (changed.length > 0) {
    doc.transact(() => {
      for (const [field, value] of changed) entry.set(field, value);
    });
  }
  return true;
}

function deleteEntry(root: Y.Map<Y.Map<unknown>>, id: string): boolean {
  if (!root.has(id)) return false;
  root.delete(id);
  return true;
}

function read<T>(root: Y.Map<Y.Map<unknown>>): T[] {
  const entries: T[] = [];
  for (const entry of root.values()) if (entry instanceof Y.Map) entries.push(entry.toJSON() as T);
  return entries;
}

function byCreation(a: { createdAt: number; id: string }, b: { createdAt: number; id: string }): number {
  if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Adds a lane. Throws a RangeError for a bad field and a BoardObjectsFullError at the cap. */
export function addLane(doc: Y.Doc, input: LaneInput): Lane {
  assertName(input.name);
  if (!isObjectName(input.name)) throw new RangeError("Name is not a valid name");
  if (!isStickyCoordinate(input.y)) throw new RangeError("Coordinate is outside the range");
  assertSize(input.height);
  if (exceeds(lanesOf(doc), MAX_CANVAS_LANES, 1)) throw new BoardObjectsFullError("lanes", MAX_CANVAS_LANES);
  const lane: Lane = {
    id: crypto.randomUUID(),
    name: input.name,
    y: input.y,
    height: input.height ?? DEFAULT_LANE_HEIGHT,
    createdAt: nextCreatedAt(Date.now()),
  };
  store(lanesOf(doc), lane);
  return lane;
}

export function updateLane(doc: Y.Doc, id: string, patch: LanePatch): boolean {
  assertName(patch.name);
  assertCoordinate(patch.y);
  assertSize(patch.height);
  return patchEntry(doc, lanesOf(doc), id, { name: patch.name, y: patch.y, height: patch.height });
}

export function deleteLane(doc: Y.Doc, id: string): boolean {
  return deleteEntry(lanesOf(doc), id);
}

/** Every lane, top to bottom, then by creation time. */
export function listLanes(doc: Y.Doc): Lane[] {
  return read<Lane>(lanesOf(doc)).sort((a, b) => (a.y !== b.y ? a.y - b.y : byCreation(a, b)));
}

/** Adds a frame. Throws a RangeError for a bad field and a BoardObjectsFullError at the cap. */
export function addFrame(doc: Y.Doc, input: FrameInput): Frame {
  if (!isObjectName(input.name)) throw new RangeError("Name is not a valid name");
  if (!isStickyCoordinate(input.x) || !isStickyCoordinate(input.y)) throw new RangeError("Coordinate is outside the range");
  assertSize(input.width);
  assertSize(input.height);
  if (exceeds(framesOf(doc), MAX_CANVAS_FRAMES, 1)) throw new BoardObjectsFullError("frames", MAX_CANVAS_FRAMES);
  const frame: Frame = {
    id: crypto.randomUUID(),
    name: input.name,
    x: input.x,
    y: input.y,
    width: input.width ?? DEFAULT_FRAME_WIDTH,
    height: input.height ?? DEFAULT_FRAME_HEIGHT,
    createdAt: nextCreatedAt(Date.now()),
  };
  store(framesOf(doc), frame);
  return frame;
}

export function updateFrame(doc: Y.Doc, id: string, patch: FramePatch): boolean {
  assertName(patch.name);
  assertCoordinate(patch.x);
  assertCoordinate(patch.y);
  assertSize(patch.width);
  assertSize(patch.height);
  const { name, x, y, width, height } = patch;
  return patchEntry(doc, framesOf(doc), id, { name, x, y, width, height });
}

export function deleteFrame(doc: Y.Doc, id: string): boolean {
  return deleteEntry(framesOf(doc), id);
}

/** Every frame, by creation time, so a later frame draws above an earlier one. */
export function listFrames(doc: Y.Doc): Frame[] {
  return read<Frame>(framesOf(doc)).sort(byCreation);
}

/** The connector between two stickies, either way round, or undefined. */
export function connectorBetween(doc: Y.Doc, a: string, b: string): Connector | undefined {
  for (const connector of read<Connector>(connectorsOf(doc))) {
    if ((connector.from === a && connector.to === b) || (connector.from === b && connector.to === a)) return connector;
  }
  return undefined;
}

/**
 * Connects two stickies, from first to second. A pair that is already joined gives the connector it
 * holds. Throws a RangeError for a sticky joined to itself or one the canvas does not hold.
 */
export function addConnector(doc: Y.Doc, input: ConnectorInput): Connector {
  const stickies = stickiesOf(doc);
  if (input.from === input.to) throw new RangeError("A connector cannot join a sticky to itself");
  if (!stickies.has(input.from) || !stickies.has(input.to)) throw new RangeError("A connector needs two stickies of the canvas");
  const held = connectorBetween(doc, input.from, input.to);
  if (held) return held;
  if (exceeds(connectorsOf(doc), MAX_CANVAS_CONNECTORS, 1)) {
    throw new BoardObjectsFullError("connectors", MAX_CANVAS_CONNECTORS);
  }
  const connector: Connector = {
    id: crypto.randomUUID(),
    from: input.from,
    to: input.to,
    createdAt: nextCreatedAt(Date.now()),
  };
  store(connectorsOf(doc), connector);
  return connector;
}

export function deleteConnector(doc: Y.Doc, id: string): boolean {
  return deleteEntry(connectorsOf(doc), id);
}

/** Deletes every connector that touches the sticky. Never creates the root. Returns the count. */
export function deleteConnectorsOf(doc: Y.Doc, stickyId: string): number {
  if (!doc.share.has(CONNECTORS_ROOT)) return 0;
  const root = connectorsOf(doc);
  const gone: string[] = [];
  for (const [id, entry] of root) {
    if (entry instanceof Y.Map && (entry.get("from") === stickyId || entry.get("to") === stickyId)) gone.push(id);
  }
  for (const id of gone) root.delete(id);
  return gone.length;
}

/**
 * Every connector whose two stickies the canvas holds, by creation time. A concurrent delete can leave
 * a connector to a sticky that is gone, and no reader ever shows one.
 */
export function listConnectors(doc: Y.Doc): Connector[] {
  const stickies = stickiesOf(doc);
  return read<Connector>(connectorsOf(doc))
    .filter((connector) => stickies.has(connector.from) && stickies.has(connector.to))
    .sort(byCreation);
}

/** Trims a typed name. Returns null when the result is not a valid name. */
export function normaliseObjectName(raw: unknown): string | null {
  return normaliseCanvasName(raw);
}
