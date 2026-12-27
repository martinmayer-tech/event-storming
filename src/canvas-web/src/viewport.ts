import { CHAT_COORDINATE_LIMIT } from "@event-storming/board-model";

/** The pan and zoom of the canvas. A canvas point p shows at (p.x * scale + x, p.y * scale + y). */
export type Viewport = { x: number; y: number; scale: number };

/** A point in either screen or canvas pixels. */
export type ViewPoint = { x: number; y: number };

/** A rectangle in canvas pixels. */
export type ViewRect = { x: number; y: number; width: number; height: number };

/** The smallest scale a view can take. */
export const MIN_SCALE = 0.1;

/** The largest scale a view can take. */
export const MAX_SCALE = 4;

/** The largest pan offset in screen pixels, in either direction. */
export const MAX_OFFSET = 1e9;

/** The view of a new canvas, with no pan and no zoom. */
export const DEFAULT_VIEWPORT: Viewport = { x: 0, y: 0, scale: 1 };

/** Throws a RangeError unless every value is a finite number. */
function assertFinite(...values: number[]): void {
  if (!values.every(Number.isFinite)) {
    throw new RangeError("Viewport input must be a finite number");
  }
}

function clampOffset(value: number): number {
  return Math.min(MAX_OFFSET, Math.max(-MAX_OFFSET, value));
}

function assertView(view: Viewport): void {
  assertFinite(view.x, view.y, view.scale);
}

/**
 * The canvas point at the middle of a screen of this size. Each coordinate clamps to the chat limit,
 * since a far pan at minimum zoom passes it, and chat and voice send from this point (ADR-0101).
 */
export function viewCentre(view: Viewport, width: number, height: number): ViewPoint {
  const centre = screenToWorld(view, { x: width / 2, y: height / 2 });
  const clamp = (value: number) => Math.min(CHAT_COORDINATE_LIMIT, Math.max(-CHAT_COORDINATE_LIMIT, value));
  return { x: clamp(centre.x), y: clamp(centre.y) };
}

/** Converts a screen point to the canvas point it shows. */
export function screenToWorld(view: Viewport, point: ViewPoint): ViewPoint {
  assertView(view);
  assertFinite(point.x, point.y);
  return {
    x: (point.x - view.x) / view.scale,
    y: (point.y - view.y) / view.scale,
  };
}

/** Converts a canvas point to the screen point that shows it. */
export function worldToScreen(view: Viewport, point: ViewPoint): ViewPoint {
  assertView(view);
  assertFinite(point.x, point.y);
  return {
    x: point.x * view.scale + view.x,
    y: point.y * view.scale + view.y,
  };
}

/** Moves the view by screen pixels. */
export function panBy(view: Viewport, dx: number, dy: number): Viewport {
  assertView(view);
  assertFinite(dx, dy);
  return {
    x: clampOffset(view.x + dx),
    y: clampOffset(view.y + dy),
    scale: view.scale,
  };
}

/**
 * Multiplies the scale by `factor` and clamps it to MIN_SCALE and MAX_SCALE.
 * The canvas point under `screenPoint` stays fixed.
 */
export function zoomAt(
  view: Viewport,
  screenPoint: ViewPoint,
  factor: number,
): Viewport {
  assertView(view);
  assertFinite(screenPoint.x, screenPoint.y, factor);
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
  const anchor = screenToWorld(view, screenPoint);
  return {
    x: clampOffset(screenPoint.x - anchor.x * scale),
    y: clampOffset(screenPoint.y - anchor.y * scale),
    scale,
  };
}

/** Gives the canvas rectangle that a screen of `width` by `height` shows. */
export function visibleRect(
  view: Viewport,
  width: number,
  height: number,
): ViewRect {
  assertView(view);
  assertFinite(width, height);
  const origin = screenToWorld(view, { x: 0, y: 0 });
  return {
    x: origin.x,
    y: origin.y,
    width: width / view.scale,
    height: height / view.scale,
  };
}

/**
 * Moves the view so the canvas `point` shows at the centre of a screen of
 * `width` by `height`. The scale stays as it is.
 */
export function centreOn(
  view: Viewport,
  point: ViewPoint,
  width: number,
  height: number,
): Viewport {
  assertView(view);
  assertFinite(point.x, point.y, width, height);
  return {
    x: clampOffset(width / 2 - point.x * view.scale),
    y: clampOffset(height / 2 - point.y * view.scale),
    scale: view.scale,
  };
}

/** The screen pixels that chrome covers on each side of the canvas area, kept clear by a fit. */
export type ViewInsets = { top: number; right: number; bottom: number; left: number };

/**
 * The view that shows the whole canvas `rect` in the screen area left clear by `insets`, centred there.
 * The scale stays within MIN_SCALE and MAX_SCALE and never passes `maxScale`, so a lone sticky does not fill the screen.
 * An empty rect, or no room on the screen, keeps the view as it is.
 */
export function fitRect(
  view: Viewport,
  rect: ViewRect,
  width: number,
  height: number,
  insets: ViewInsets,
  maxScale = 1,
): Viewport {
  assertView(view);
  assertFinite(rect.x, rect.y, rect.width, rect.height, width, height, maxScale);
  assertFinite(insets.top, insets.right, insets.bottom, insets.left);
  const roomWidth = width - insets.left - insets.right;
  const roomHeight = height - insets.top - insets.bottom;
  if (rect.width <= 0 || rect.height <= 0 || roomWidth <= 0 || roomHeight <= 0) {
    return view;
  }
  const scale = Math.min(
    MAX_SCALE,
    maxScale,
    Math.max(MIN_SCALE, Math.min(roomWidth / rect.width, roomHeight / rect.height)),
  );
  const centreX = insets.left + roomWidth / 2;
  const centreY = insets.top + roomHeight / 2;
  return {
    x: clampOffset(centreX - (rect.x + rect.width / 2) * scale),
    y: clampOffset(centreY - (rect.y + rect.height / 2) * scale),
    scale,
  };
}

/**
 * The smallest pan that brings the canvas `rect` into the screen area left clear by `insets` (ADR-0186).
 * A rect already in that area keeps the view as it is, and the scale never changes.
 * A rect wider or taller than the area lines up with the area's left or top edge.
 */
export function revealRect(
  view: Viewport,
  rect: ViewRect,
  width: number,
  height: number,
  insets: ViewInsets,
): Viewport {
  assertView(view);
  assertFinite(rect.x, rect.y, rect.width, rect.height, width, height);
  assertFinite(insets.top, insets.right, insets.bottom, insets.left);
  const shift = (start: number, size: number, low: number, high: number): number => {
    if (high - low <= 0) return 0;
    if (start < low || size > high - low) return low - start;
    if (start + size > high) return high - (start + size);
    return 0;
  };
  const left = rect.x * view.scale + view.x;
  const top = rect.y * view.scale + view.y;
  const dx = shift(left, rect.width * view.scale, insets.left, width - insets.right);
  const dy = shift(top, rect.height * view.scale, insets.top, height - insets.bottom);
  if (dx === 0 && dy === 0) return view;
  return { x: clampOffset(view.x + dx), y: clampOffset(view.y + dy), scale: view.scale };
}
