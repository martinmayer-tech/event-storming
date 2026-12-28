/**
 * Pure helpers for a selection of many stickies (ADR-0189). The page holds the selection as a set of
 * ids, and the scene redraws the edge of a sticky only when it joins or leaves that set.
 */

/** A box on the canvas, in canvas pixels. */
export type Box = { x: number; y: number; width: number; height: number };

/** The empty selection. One shared object, so an empty selection never counts as a change. */
export const NO_SELECTION: ReadonlySet<string> = new Set();

/** The ids in one set and not the other: the stickies whose edge a change of selection redraws. */
export function selectionDiff(before: ReadonlySet<string>, after: ReadonlySet<string>): Set<string> {
  const changed = new Set<string>();
  for (const id of before) if (!after.has(id)) changed.add(id);
  for (const id of after) if (!before.has(id)) changed.add(id);
  return changed;
}

/** The ids of each box that the rectangle touches, in the order given. */
export function idsInRect(boxes: Iterable<Box & { id: string }>, rect: Box): string[] {
  const right = rect.x + rect.width;
  const bottom = rect.y + rect.height;
  const found: string[] = [];
  for (const box of boxes) {
    if (box.x <= right && box.x + box.width >= rect.x && box.y <= bottom && box.y + box.height >= rect.y) {
      found.push(box.id);
    }
  }
  return found;
}

/** The rectangle between two corners, whichever way the drag went. */
export function rectBetween(a: { x: number; y: number }, b: { x: number; y: number }): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };
}

/** Adds the id to the selection, or takes it out. */
export function toggled(selection: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(selection);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next.size === 0 ? NO_SELECTION : next;
}

/** The selection with every id added. */
export function withAll(selection: ReadonlySet<string>, ids: Iterable<string>): ReadonlySet<string> {
  const next = new Set(selection);
  for (const id of ids) next.add(id);
  return next.size === 0 ? NO_SELECTION : next;
}

/** The ids from `anchor` to `id` in list order, both ends included. Without the anchor, the id alone. */
export function rangeBetween(order: readonly string[], anchor: string | null, id: string): string[] {
  const end = order.indexOf(id);
  const start = anchor === null ? -1 : order.indexOf(anchor);
  if (end < 0) return [];
  if (start < 0) return [id];
  return order.slice(Math.min(start, end), Math.max(start, end) + 1);
}
