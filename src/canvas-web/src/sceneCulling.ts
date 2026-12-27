import type { ViewRect } from "./viewport";

/** The screen pixels around the view in which stickies still draw. */
export const CULL_MARGIN = 100;

/**
 * The screen pixels around the view that one cull covers (ADR-0186). The view then moves this far,
 * less the margin, before the scene culls again, so most pan frames change no sticky's visibility.
 */
export const CULL_REACH = 400;

/** A cull that covers more than this many times the area it needs runs again, as after a zoom in. */
export const CULL_MAX_AREA_FACTOR = 4;

/** Below this scale the scene hides the text labels of every sticky. */
export const LABEL_MIN_SCALE = 0.5;

/** Grows a canvas rectangle by `pixels` screen pixels on every side, at `scale`. */
export function expandRect(rect: ViewRect, pixels: number, scale: number): ViewRect {
  const margin = pixels / scale;
  return {
    x: rect.x - margin,
    y: rect.y - margin,
    width: rect.width + 2 * margin,
    height: rect.height + 2 * margin,
  };
}

/** Tells whether two canvas rectangles overlap, edges included. */
export function overlaps(rect: ViewRect, area: ViewRect): boolean {
  return (
    rect.x + rect.width >= area.x &&
    rect.x <= area.x + area.width &&
    rect.y + rect.height >= area.y &&
    rect.y <= area.y + area.height
  );
}

/**
 * Tells whether a canvas rectangle overlaps the visible rectangle.
 * The visible rectangle grows by CULL_MARGIN screen pixels, divided by `scale`.
 */
export function isVisible(rect: ViewRect, bounds: ViewRect, scale = 1): boolean {
  return overlaps(rect, expandRect(bounds, CULL_MARGIN, scale));
}

/** The area that a cull of the visible `bounds` covers at `scale`. */
export function cullArea(bounds: ViewRect, scale: number): ViewRect {
  return expandRect(bounds, CULL_REACH, scale);
}

/**
 * Tells whether the scene must cull again: the last cull no longer covers the view and its margin,
 * or it covers far more than a new cull would.
 */
export function needsCull(culled: ViewRect | null, bounds: ViewRect, scale: number): boolean {
  if (!culled) return true;
  const needed = expandRect(bounds, CULL_MARGIN, scale);
  const covers =
    culled.x <= needed.x &&
    culled.y <= needed.y &&
    culled.x + culled.width >= needed.x + needed.width &&
    culled.y + culled.height >= needed.y + needed.height;
  if (!covers) return true;
  const fresh = cullArea(bounds, scale);
  return culled.width * culled.height > CULL_MAX_AREA_FACTOR * fresh.width * fresh.height;
}

/** Tells whether the scene draws text labels at this scale. */
export function labelsVisible(scale: number): boolean {
  return scale >= LABEL_MIN_SCALE;
}
