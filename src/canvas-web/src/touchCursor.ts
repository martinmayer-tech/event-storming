/**
 * The cursor of a touch-only device (ADR-0238). A finger moves the pointer only while it is down,
 * so a phone shares the board point at the centre of its view instead, and a touch never moves
 * the cursor on any device.
 */

/** A media query reader, as `window.matchMedia` gives it. */
export type MediaReader = (query: string) => { matches: boolean };

/** A rectangle on the page, as `getBoundingClientRect` gives it. */
export interface PageRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** The part of the layout viewport that shows, as `window.visualViewport` gives it. */
export interface VisualArea {
  offsetLeft: number;
  offsetTop: number;
  width: number;
  height: number;
}

/** True when the device has a coarse pointer and no fine pointer at all, as a phone or a tablet. */
export function isTouchOnly(read: MediaReader | undefined): boolean {
  if (!read) return false;
  return read("(pointer: coarse)").matches && !read("(any-pointer: fine)").matches;
}

/** True for a mouse or a pen. A touch pointer never moves or clears the shared cursor. */
export function sharesPointer(pointerType: string): boolean {
  return pointerType !== "touch";
}

/**
 * The centre of the part of the canvas that shows, in canvas pixels. The on-screen keyboard shrinks
 * the visual viewport, so it counts. With no visual viewport, or none of the canvas in it, the
 * centre of the whole canvas stands in.
 */
export function visibleCentre(canvas: PageRect, visual: VisualArea | null): { x: number; y: number } {
  const whole = { x: canvas.width / 2, y: canvas.height / 2 };
  if (!visual) return whole;
  const left = Math.max(canvas.left, visual.offsetLeft);
  const top = Math.max(canvas.top, visual.offsetTop);
  const right = Math.min(canvas.left + canvas.width, visual.offsetLeft + visual.width);
  const bottom = Math.min(canvas.top + canvas.height, visual.offsetTop + visual.height);
  if (right <= left || bottom <= top) return whole;
  return { x: (left + right) / 2 - canvas.left, y: (top + bottom) / 2 - canvas.top };
}
