/**
 * The board box that zoom to fit and the minimap use, and the map between the board and the
 * minimap (ADR-0247). Lanes reach across the board, so they stay out of the box.
 */
import type { Frame, Item, Sticky } from "@event-storming/board-model";
import { boundingBox, styleForSticky } from "./stickyStyles";
import type { ViewPoint, ViewRect } from "./viewport";

/** The box that holds every given box, or null with none. */
export function unionRects(rects: Iterable<ViewRect>): ViewRect | null {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const rect of rects) {
    left = Math.min(left, rect.x);
    top = Math.min(top, rect.y);
    right = Math.max(right, rect.x + rect.width);
    bottom = Math.max(bottom, rect.y + rect.height);
  }
  return left === Infinity ? null : { x: left, y: top, width: right - left, height: bottom - top };
}

/** The content of the board that the minimap draws. */
export type BoardContent = {
  stickies: readonly Sticky[];
  items: readonly Item[];
  frames: readonly Frame[];
};

/** One box of the minimap picture, in board units, with its fill. */
export type ContentBox = ViewRect & { fill: string };

/** The minimap fills, in the board's muted tones, so the view box stands out. */
export const MINIMAP_FILLS = {
  sticky: "#f2c14e",
  item: "#8c959f",
  frame: "rgba(87, 96, 106, 0.18)",
} as const;

/** The boxes of the board content, frames first so the stickies and items draw over them. */
export function contentBoxes({ stickies, items, frames }: BoardContent): ContentBox[] {
  const boxes: ContentBox[] = [];
  for (const frame of frames) boxes.push({ x: frame.x, y: frame.y, width: frame.width, height: frame.height, fill: MINIMAP_FILLS.frame });
  for (const item of items) boxes.push({ x: item.x, y: item.y, width: item.width, height: item.height, fill: MINIMAP_FILLS.item });
  for (const sticky of stickies) {
    const box = boundingBox(styleForSticky(sticky));
    boxes.push({ x: sticky.x, y: sticky.y, width: box.width, height: box.height, fill: MINIMAP_FILLS.sticky });
  }
  return boxes;
}

/** The map from board units to minimap pixels. */
export type MinimapTransform = { scale: number; x: number; y: number };

/** The margin in minimap pixels around the board box. */
export const MINIMAP_MARGIN = 8;

/** Fits a board box inside a minimap of the given size, centred, with the margin on the longer side. */
export function minimapTransform(extent: ViewRect, width: number, height: number): MinimapTransform {
  const room = { width: Math.max(1, width - 2 * MINIMAP_MARGIN), height: Math.max(1, height - 2 * MINIMAP_MARGIN) };
  const scale = Math.min(room.width / Math.max(1, extent.width), room.height / Math.max(1, extent.height));
  return {
    scale,
    x: (width - extent.width * scale) / 2 - extent.x * scale,
    y: (height - extent.height * scale) / 2 - extent.y * scale,
  };
}

/** A board box in minimap pixels. */
export function toMinimap(rect: ViewRect, map: MinimapTransform): ViewRect {
  return { x: rect.x * map.scale + map.x, y: rect.y * map.scale + map.y, width: rect.width * map.scale, height: rect.height * map.scale };
}

/** The board point under a minimap pixel. */
export function fromMinimap(point: ViewPoint, map: MinimapTransform): ViewPoint {
  return { x: (point.x - map.x) / map.scale, y: (point.y - map.y) / map.scale };
}

/** The key of a zoom to fit shortcut: Shift+1 fits the board, Shift+2 the selection (ADR-0247). */
export function fitShortcut(event: { code: string; shiftKey: boolean; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): "board" | "selection" | null {
  if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey) return null;
  // The physical key, so a layout that puts "!" elsewhere still works.
  if (event.code === "Digit1") return "board";
  if (event.code === "Digit2") return "selection";
  return null;
}
