/**
 * The proximity chat checks that the sync server and the browser share (0000024, ADR-0035).
 * A message carries a canvas point. A reader sees it when the point lies near their view centre.
 */

/** A reader sees a message within this many canvas units of their view centre. */
export const CHAT_RADIUS = 1000;
/** The most code points a message holds after a trim. */
export const MAX_CHAT_TEXT_LENGTH = 500;
/** The largest absolute value of a chat point coordinate. */
export const CHAT_COORDINATE_LIMIT = 1e10;

/** A point in canvas units. */
export interface ChatPoint {
  x: number;
  y: number;
}

/** Control characters, apart from tab (U+0009) and line feed (U+000A). */
// eslint-disable-next-line no-control-regex
const FORBIDDEN_CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/;

/**
 * Turns each CRLF pair and lone CR into a line feed, trims the text, and checks it (ADR-0122).
 * Returns null for a text that is empty after the trim, holds more than 500 code points, or holds
 * a control character other than a line break or tab.
 */
export function normaliseChatText(text: unknown): string | null {
  if (typeof text !== "string") return null;
  const trimmed = text.replace(/\r\n?/g, "\n").trim();
  if (trimmed.length === 0 || FORBIDDEN_CONTROL.test(trimmed)) return null;
  if (Array.from(trimmed).length > MAX_CHAT_TEXT_LENGTH) return null;
  return trimmed;
}

/** Holds for finite coordinates with an absolute value of at most 1e10. */
export function isChatPoint(x: unknown, y: unknown): boolean {
  return [x, y].every(
    (value) => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= CHAT_COORDINATE_LIMIT,
  );
}

/** Holds when `point` lies within `CHAT_RADIUS` canvas units of `centre`, edge included. */
export function isNearChat(point: ChatPoint, centre: ChatPoint): boolean {
  return Math.hypot(point.x - centre.x, point.y - centre.y) <= CHAT_RADIUS;
}
