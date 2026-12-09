import type { ViewRect } from "./viewport";

/** The screen pixels around the view in which stickies still draw. */
export const CULL_MARGIN = 100;

/** Below this scale the scene hides the text labels of every sticky. */
export const LABEL_MIN_SCALE = 0.5;

/**
 * Tells whether a canvas rectangle overlaps the visible rectangle.
 * The visible rectangle grows by CULL_MARGIN screen pixels, divided by `scale`.
 */
export function isVisible(rect: ViewRect, bounds: ViewRect, scale = 1): boolean {
  const margin = CULL_MARGIN / scale;
  return (
    rect.x + rect.width >= bounds.x - margin &&
    rect.x <= bounds.x + bounds.width + margin &&
    rect.y + rect.height >= bounds.y - margin &&
    rect.y <= bounds.y + bounds.height + margin
  );
}

/** Tells whether the scene draws text labels at this scale. */
export function labelsVisible(scale: number): boolean {
  return scale >= LABEL_MIN_SCALE;
}
