import { panBy, zoomAt, type Viewport, type ViewPoint } from "./viewport";

/** One move of a two-finger gesture: the midpoint's move, the new midpoint, and the zoom factor (ADR-0236). */
export type TouchStep = { dx: number; dy: number; centre: ViewPoint; factor: number };

/** Fingers closer than this, in screen pixels, give no zoom, so the factor stays finite. */
const MIN_PINCH_DISTANCE = 1;

/**
 * The step from a pair of fingers at `a0` and `b0` to the same pair at `a1` and `b1`, in screen pixels.
 * The view pans by the midpoint's move and zooms about the new midpoint by the ratio of the distances.
 */
export function pinchStep(a0: ViewPoint, b0: ViewPoint, a1: ViewPoint, b1: ViewPoint): TouchStep {
  const before = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
  const centre = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
  const from = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const to = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  const ratio = from >= MIN_PINCH_DISTANCE && to >= MIN_PINCH_DISTANCE ? to / from : 1;
  return { dx: centre.x - before.x, dy: centre.y - before.y, centre, factor: Number.isFinite(ratio) ? ratio : 1 };
}

/** Applies a step to a view. `zoomAt` keeps the scale within MIN_SCALE and MAX_SCALE. */
export function applyTouchStep(view: Viewport, step: TouchStep): Viewport {
  return zoomAt(panBy(view, step.dx, step.dy), step.centre, step.factor);
}

export type TouchGesture = {
  /** Adds a finger, or moves a known one. True when this finger makes the pair, so the gesture starts now. */
  down(id: number, point: ViewPoint): boolean;
  /** Moves a finger. Gives the step of the pair, or null when the finger is not one of a running pair. */
  move(id: number, point: ViewPoint): TouchStep | null;
  /** Lifts a finger. A lift or a cancel ends the gesture only when no finger remains. */
  up(id: number): void;
  /** True from the second finger until every finger lifts. */
  active(): boolean;
  /** Whether the finger is down. */
  has(id: number): boolean;
  /** How many fingers are down. */
  count(): number;
};

/**
 * Tracks touch pointers apart from PixiJS (ADR-0236). The first two fingers down make the pair. After a
 * lift, the next finger down takes the free place, and its first step starts from where both fingers are.
 */
export function createTouchGesture(): TouchGesture {
  const points = new Map<number, ViewPoint>();
  let running = false;

  const pair = (): [number, number] | null => {
    const [first, second] = points.keys();
    return first === undefined || second === undefined ? null : [first, second];
  };

  return {
    down(id, point) {
      const known = points.has(id);
      if (Number.isFinite(point.x) && Number.isFinite(point.y)) points.set(id, { ...point });
      if (known || running || points.size < 2) {
        if (running && !known && points.size >= 2) return pair()?.includes(id) ?? false;
        return false;
      }
      running = true;
      return true;
    },
    move(id, point) {
      const previous = points.get(id);
      if (!previous || !Number.isFinite(point.x) || !Number.isFinite(point.y)) return null;
      points.set(id, { ...point });
      const ids = pair();
      if (!running || !ids || !ids.includes(id)) return null;
      const other = points.get(ids[0] === id ? ids[1] : ids[0])!;
      return pinchStep(previous, other, point, other);
    },
    up(id) {
      points.delete(id);
      if (points.size === 0) running = false;
    },
    active: () => running,
    has: (id) => points.has(id),
    count: () => points.size,
  };
}
