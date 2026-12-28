import type * as Y from "yjs";
import {
  CanvasFullError,
  DEFAULT_STICKY_KIND,
  addSticky,
  deleteSticky,
  exceedsCanvasCap,
  listStickies,
  stickiesOf,
  type Sticky,
  type StickyInput,
  type StickyKind,
} from "./index";
import { parseStickyInput } from "./schema";

/**
 * Agent batches (ADR-0194). An agent adds many stickies in one call. Each sticky of the call
 * carries the same batch id, so a person can keep or undo the whole batch as one step.
 */

/** The most stickies one batch call may add. */
export const MAX_BATCH_STICKIES = 200;
/** The gap between two events on the timeline, wider than a sticky. */
export const BATCH_EVENT_GAP = 240;
/** The gap between two rows of stickies near an event. */
export const BATCH_ROW_GAP = 180;
/** Rows of linked stickies stay above this many rows, so the unlinked row sits clear below them. */
const UNLINKED_ROW = 4;

export type BatchLayout = "timeline" | "none";

/** One sticky of a batch. `event` links it to an earlier domain event of the same batch, by index. */
export type BatchItem = Omit<StickyInput, "x" | "y" | "author"> & { event?: number; x?: number; y?: number };

export interface StickyBatch {
  layout: BatchLayout;
  stickies: BatchItem[];
}

/** Signals a batch body that breaks the rules. The sync server maps it to 400 `invalid-batch`. */
export class BatchInputError extends RangeError {
  constructor(reason: string) {
    super(reason);
    this.name = "BatchInputError";
  }
}

/** Kinds that the layout puts above their event: problems and chances. */
const ABOVE_KINDS: ReadonlySet<StickyKind> = new Set<StickyKind>(["hotspot", "opportunity"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function kindOf(item: { kind?: StickyKind }): StickyKind {
  return item.kind ?? DEFAULT_STICKY_KIND;
}

/** Parses one item. The sticky fields follow parseStickyInput, and x and y travel together. */
function parseItem(raw: unknown, index: number, layout: BatchLayout, earlier: BatchItem[]): BatchItem {
  if (!isPlainObject(raw)) throw new BatchInputError(`sticky ${index} is not an object`);
  const { event, ...fields } = raw;
  const placed = "x" in fields || "y" in fields;
  if (placed !== ("x" in fields && "y" in fields)) throw new BatchInputError(`sticky ${index} needs both x and y`);
  if (!placed && layout === "none") throw new BatchInputError(`sticky ${index} needs x and y with no layout`);
  let input: StickyInput;
  try {
    input = parseStickyInput(placed ? fields : { ...fields, x: 0, y: 0 });
  } catch (error) {
    throw new BatchInputError(`sticky ${index}: ${error instanceof Error ? error.message : "invalid"}`);
  }
  const item: BatchItem = { ...input };
  if (!placed) {
    delete item.x;
    delete item.y;
  }
  if (event !== undefined) {
    const target = typeof event === "number" && Number.isInteger(event) ? earlier[event] : undefined;
    if (!target || kindOf(target) !== "domain-event") {
      throw new BatchInputError(`sticky ${index} links to no earlier domain event`);
    }
    item.event = event as number;
  }
  return item;
}

/** Parses a batch body: `{ stickies, layout? }`. The layout defaults to the timeline. */
export function parseStickyBatch(body: unknown): StickyBatch {
  if (!isPlainObject(body)) throw new BatchInputError("body is not an object");
  for (const key of Object.keys(body)) {
    if (key !== "stickies" && key !== "layout") throw new BatchInputError(`unknown field ${key.slice(0, 64)}`);
  }
  const layout = body.layout ?? "timeline";
  if (layout !== "timeline" && layout !== "none") throw new BatchInputError("layout is not timeline or none");
  const { stickies } = body;
  if (!Array.isArray(stickies) || stickies.length === 0 || stickies.length > MAX_BATCH_STICKIES) {
    throw new BatchInputError(`stickies is not a list of 1 to ${MAX_BATCH_STICKIES}`);
  }
  const items: BatchItem[] = [];
  stickies.forEach((raw, index) => items.push(parseItem(raw, index, layout, items)));
  return { layout, stickies: items };
}

/**
 * Places each item of a batch (ADR-0194). Events run left to right in the given order, after the
 * rightmost domain event already on the board and on its row. A linked sticky stacks on its
 * event's column: hotspots and opportunities above, every other kind below. Unlinked stickies
 * that are not events run in a row below the timeline. A given x and y stay as they are.
 */
export function layoutTimeline(
  existing: readonly Pick<Sticky, "kind" | "x" | "y">[],
  items: readonly BatchItem[],
): { x: number; y: number }[] {
  const events = existing.filter((sticky) => sticky.kind === "domain-event");
  const rightmost = events.reduce<Pick<Sticky, "x" | "y"> | null>(
    (best, sticky) => (best === null || sticky.x > best.x ? sticky : best),
    null,
  );
  const startX = rightmost ? rightmost.x + BATCH_EVENT_GAP : 0;
  const rowY = rightmost ? rightmost.y : 0;
  const spots: { x: number; y: number }[] = [];
  const above = new Map<number, number>();
  const below = new Map<number, number>();
  let nextEvent = 0;
  let nextLoose = 0;
  items.forEach((item) => {
    if (item.x !== undefined && item.y !== undefined) {
      spots.push({ x: item.x, y: item.y });
      return;
    }
    if (kindOf(item) === "domain-event") {
      spots.push({ x: startX + nextEvent * BATCH_EVENT_GAP, y: rowY });
      nextEvent += 1;
      return;
    }
    if (item.event !== undefined) {
      const anchor = spots[item.event] ?? { x: startX, y: rowY };
      const side = ABOVE_KINDS.has(kindOf(item)) ? above : below;
      const step = (side.get(item.event) ?? 0) + 1;
      side.set(item.event, step);
      const sign = side === above ? -1 : 1;
      spots.push({ x: anchor.x, y: anchor.y + sign * step * BATCH_ROW_GAP });
      return;
    }
    spots.push({ x: startX + nextLoose * BATCH_EVENT_GAP, y: rowY + UNLINKED_ROW * BATCH_ROW_GAP });
    nextLoose += 1;
  });
  return spots;
}

/** Adds placed stickies in one transaction, each with the author and the batch id. */
export function addStickyBatch(
  doc: Y.Doc,
  items: readonly (Omit<BatchItem, "x" | "y" | "event"> & { x: number; y: number; event?: number })[],
  mark: { author: string; batch: string },
): Sticky[] {
  if (exceedsCanvasCap(doc, items.length)) throw new CanvasFullError();
  const added: Sticky[] = [];
  doc.transact(() => {
    for (const { event, ...item } of items) {
      void event;
      const sticky = addSticky(doc, { ...item, author: mark.author });
      stickiesOf(doc).get(sticky.id)?.set("batch", mark.batch);
      added.push({ ...sticky, batch: mark.batch });
    }
  });
  return added;
}

/** The stickies of each pending batch, by batch id, in creation order. */
export function batchesOf(doc: Y.Doc): Map<string, string[]> {
  const batches = new Map<string, string[]>();
  for (const sticky of listStickies(doc)) {
    if (sticky.batch === undefined) continue;
    const ids = batches.get(sticky.batch) ?? [];
    ids.push(sticky.id);
    batches.set(sticky.batch, ids);
  }
  return batches;
}

/** Keeps a batch: clears its mark in one transaction. Returns how many stickies it held. */
export function keepBatch(doc: Y.Doc, batch: string): number {
  const ids = batchesOf(doc).get(batch) ?? [];
  if (ids.length === 0) return 0;
  doc.transact(() => {
    for (const id of ids) stickiesOf(doc).get(id)?.delete("batch");
  });
  return ids.length;
}

/** Undoes a batch: deletes its stickies and their connectors in one transaction. Returns the count. */
export function undoBatch(doc: Y.Doc, batch: string): number {
  const ids = batchesOf(doc).get(batch) ?? [];
  if (ids.length === 0) return 0;
  doc.transact(() => {
    for (const id of ids) deleteSticky(doc, id);
  });
  return ids.length;
}

/** True when the value can be a batch id. */
export function isBatchId(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
