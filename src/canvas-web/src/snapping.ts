/**
 * Snapping with guides (ADR-0245). A drag moves a box by an offset. The box's left, centre, and right
 * snap to the left, centre, or right of any target within the tolerance, and its top, middle, and
 * bottom the same way. Each axis snaps on its own. An axis with no match snaps to the grid when the
 * grid is on. The function knows canvas units only, so the tests drive it with no scene.
 */

/** How near, in screen pixels, an edge or a centre must come to snap. */
export const SNAP_DISTANCE = 6;
/** The board grid step, in canvas pixels, as the dot grid draws it. */
export const SNAP_GRID = 24;

export type SnapBox = { x: number; y: number; width: number; height: number };
export type SnapOffset = { dx: number; dy: number };
/** A guide line: along x (a vertical line at `at`) or y (a horizontal line at `at`), from `from` to `to`. */
export type Guide = { axis: "x" | "y"; at: number; from: number; to: number };
export type SnapResult = SnapOffset & { guides: Guide[] };

/** The bounding box of boxes, or null for none. */
export function boundsOf(boxes: readonly SnapBox[]): SnapBox | null {
  if (boxes.length === 0) return null;
  const left = Math.min(...boxes.map((box) => box.x));
  const top = Math.min(...boxes.map((box) => box.y));
  const right = Math.max(...boxes.map((box) => box.x + box.width));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: left, y: top, width: right - left, height: bottom - top };
}

const lines = (start: number, size: number) => [start, start + size / 2, start + size];

/** The nearest match on one axis: the shift that lands a moving line on a target line, or null. */
function nearest(moving: readonly number[], targets: readonly SnapBox[], axis: "x" | "y", tolerance: number): number | null {
  let best: number | null = null;
  for (const target of targets) {
    const own = axis === "x" ? lines(target.x, target.width) : lines(target.y, target.height);
    for (const a of moving) {
      for (const b of own) {
        const shift = b - a;
        if (Math.abs(shift) <= tolerance && (best === null || Math.abs(shift) < Math.abs(best))) best = shift;
      }
    }
  }
  return best;
}

/** The guides on one axis once the box sits at its snapped place: one per moving line that a target meets. */
function guidesOf(box: SnapBox, targets: readonly SnapBox[], axis: "x" | "y"): Guide[] {
  const guides: Guide[] = [];
  const moving = axis === "x" ? lines(box.x, box.width) : lines(box.y, box.height);
  for (const at of moving) {
    let from = axis === "x" ? box.y : box.x;
    let to = axis === "x" ? box.y + box.height : box.x + box.width;
    let met = false;
    for (const target of targets) {
      const own = axis === "x" ? lines(target.x, target.width) : lines(target.y, target.height);
      if (!own.some((line) => Math.abs(line - at) < 0.5)) continue;
      met = true;
      from = Math.min(from, axis === "x" ? target.y : target.x);
      to = Math.max(to, axis === "x" ? target.y + target.height : target.x + target.width);
    }
    if (met) guides.push({ axis, at, from, to });
  }
  return guides;
}

/**
 * Snaps a drag. `moving` is the dragged box where the drag started, and `offset` how far the pointer
 * has taken it. `tolerance` is in canvas units. `grid` is the grid step, or null when grid snapping is off.
 */
export function snapOffset(moving: SnapBox, offset: SnapOffset, targets: readonly SnapBox[], tolerance: number, grid: number | null): SnapResult {
  const at = { ...moving, x: moving.x + offset.dx, y: moving.y + offset.dy };
  const shiftX = nearest(lines(at.x, at.width), targets, "x", tolerance);
  const shiftY = nearest(lines(at.y, at.height), targets, "y", tolerance);
  let dx = offset.dx + (shiftX ?? 0);
  let dy = offset.dy + (shiftY ?? 0);
  if (shiftX === null && grid !== null) dx += Math.round(at.x / grid) * grid - at.x;
  if (shiftY === null && grid !== null) dy += Math.round(at.y / grid) * grid - at.y;
  const landed = { ...moving, x: moving.x + dx, y: moving.y + dy };
  const guides = [...(shiftX === null ? [] : guidesOf(landed, targets, "x")), ...(shiftY === null ? [] : guidesOf(landed, targets, "y"))];
  return { dx, dy, guides };
}
