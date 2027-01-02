/**
 * Layout actions for a selection (ADR-0246): align six ways, distribute two ways, and tidy into a grid.
 * One pure function serves the page, the REST route, and the MCP tool, so people and agents get the
 * same result.
 */
import type * as Y from "yjs";
import { getSticky, stickiesOf, updateSticky } from "./index";
import { stickySize } from "./denseLayout";
import { getItem, updateItem } from "./items";

export const LAYOUT_ACTIONS = [
  "align-left",
  "align-centre",
  "align-right",
  "align-top",
  "align-middle",
  "align-bottom",
  "distribute-horizontal",
  "distribute-vertical",
  "tidy",
] as const;
export type LayoutAction = (typeof LAYOUT_ACTIONS)[number];

/** The words the page shows for each action. */
export const LAYOUT_LABELS: Readonly<Record<LayoutAction, string>> = {
  "align-left": "Align left",
  "align-centre": "Align centre",
  "align-right": "Align right",
  "align-top": "Align top",
  "align-middle": "Align middle",
  "align-bottom": "Align bottom",
  "distribute-horizontal": "Distribute horizontally",
  "distribute-vertical": "Distribute vertically",
  tidy: "Tidy into a grid",
};

/** The gap tidy leaves between cells, in canvas pixels. */
export const SELECTION_TIDY_GAP = 24;
/** The most boxes one layout call moves. */
export const MAX_LAYOUT_BOXES = 500;

export type LayoutBox = { id: string; x: number; y: number; width: number; height: number; locked?: boolean };
export type LayoutMove = { id: string; x: number; y: number };

export function isLayoutAction(value: unknown): value is LayoutAction {
  return (LAYOUT_ACTIONS as readonly unknown[]).includes(value);
}

/** The fewest boxes each action needs. */
export function layoutMinimum(action: LayoutAction): number {
  return action.startsWith("distribute") ? 3 : 2;
}

const round = (value: number) => Math.round(value);

/**
 * The new place of each box that moves under the action. A locked box stays and still counts for the
 * bounding box. Fewer boxes than the action needs give no moves.
 */
export function layoutBoxes(boxes: readonly LayoutBox[], action: LayoutAction): LayoutMove[] {
  if (boxes.length < layoutMinimum(action)) return [];
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  const places = new Map<string, { x: number; y: number }>();
  const put = (box: LayoutBox, x: number, y: number) => places.set(box.id, { x: round(x), y: round(y) });
  switch (action) {
    case "align-left":
      for (const box of boxes) put(box, left, box.y);
      break;
    case "align-centre":
      for (const box of boxes) put(box, (left + right) / 2 - box.width / 2, box.y);
      break;
    case "align-right":
      for (const box of boxes) put(box, right - box.width, box.y);
      break;
    case "align-top":
      for (const box of boxes) put(box, box.x, top);
      break;
    case "align-middle":
      for (const box of boxes) put(box, box.x, (top + bottom) / 2 - box.height / 2);
      break;
    case "align-bottom":
      for (const box of boxes) put(box, box.x, bottom - box.height);
      break;
    case "distribute-horizontal":
    case "distribute-vertical": {
      const horizontal = action === "distribute-horizontal";
      const start = (box: LayoutBox) => (horizontal ? box.x : box.y);
      const size = (box: LayoutBox) => (horizontal ? box.width : box.height);
      const ordered = [...boxes].sort((a, b) => start(a) + size(a) / 2 - (start(b) + size(b) / 2) || (a.id < b.id ? -1 : 1));
      const first = ordered[0]!;
      const last = ordered.at(-1)!;
      const span = start(last) + size(last) - start(first);
      const gap = (span - ordered.reduce((sum, box) => sum + size(box), 0)) / (ordered.length - 1);
      let at = start(first);
      for (const box of ordered) {
        if (horizontal) put(box, at, box.y);
        else put(box, box.x, at);
        at += size(box) + gap;
      }
      // The two outer boxes keep their places exactly.
      put(first, first.x, first.y);
      put(last, last.x, last.y);
      break;
    }
    case "tidy": {
      const columns = Math.ceil(Math.sqrt(boxes.length));
      const cellWidth = Math.max(...boxes.map((box) => box.width));
      const cellHeight = Math.max(...boxes.map((box) => box.height));
      const byRow = [...boxes].sort((a, b) => a.y + a.height / 2 - (b.y + b.height / 2) || a.x - b.x);
      for (let row = 0; row * columns < byRow.length; row += 1) {
        const members = byRow.slice(row * columns, (row + 1) * columns).sort((a, b) => a.x - b.x || a.y - b.y);
        members.forEach((box, column) => put(box, left + column * (cellWidth + SELECTION_TIDY_GAP), top + row * (cellHeight + SELECTION_TIDY_GAP)));
      }
      break;
    }
  }
  const moves: LayoutMove[] = [];
  for (const box of boxes) {
    const place = places.get(box.id);
    if (!place || box.locked) continue;
    if (place.x !== box.x || place.y !== box.y) moves.push({ id: box.id, ...place });
  }
  return moves;
}

/**
 * Applies a layout action to stickies and items of a canvas in one transaction (ADR-0246). An id the
 * canvas does not hold is skipped. Returns the moves it wrote.
 */
export function applyLayout(doc: Y.Doc, ids: readonly string[], action: LayoutAction): LayoutMove[] {
  const stickies = stickiesOf(doc);
  const boxes: LayoutBox[] = [];
  const kinds = new Map<string, "sticky" | "item">();
  for (const id of new Set(ids)) {
    const sticky = stickies.has(id) ? getSticky(doc, id) : undefined;
    if (sticky) {
      boxes.push({ id, x: sticky.x, y: sticky.y, ...stickySize(sticky) });
      kinds.set(id, "sticky");
      continue;
    }
    const item = getItem(doc, id);
    if (item) {
      boxes.push({ id, x: item.x, y: item.y, width: item.width, height: item.height, ...(item.locked ? { locked: true } : {}) });
      kinds.set(id, "item");
    }
  }
  const moves = layoutBoxes(boxes, action);
  if (moves.length === 0) return moves;
  doc.transact(() => {
    for (const move of moves) {
      if (kinds.get(move.id) === "sticky") updateSticky(doc, move.id, { x: move.x, y: move.y });
      else updateItem(doc, move.id, { x: move.x, y: move.y });
    }
  });
  return moves;
}
