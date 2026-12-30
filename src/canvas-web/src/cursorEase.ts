import { AWARENESS_SEND_INTERVAL_MS } from "./awarenessPacer";

/**
 * Eases a remote cursor between the points its page sends (ADR-0209). A page sends a point at most
 * once a send interval, so each move spans one interval. A move starts where the cursor shows, so a
 * new point mid-move never makes it jump. The move runs at a steady pace: a curve that slows at
 * each point would pulse at every update while the pointer keeps moving.
 */

export const CURSOR_EASE_MS = AWARENESS_SEND_INTERVAL_MS;

export interface EasePoint {
  x: number;
  y: number;
}

export interface CursorTrack {
  from: EasePoint;
  to: EasePoint;
  start: number;
  duration: number;
}

/** Where a track shows its cursor at a time. */
export function trackPoint(track: CursorTrack, now: number): EasePoint {
  if (track.duration <= 0 || now >= track.start + track.duration) return track.to;
  const t = Math.max(0, (now - track.start) / track.duration);
  return { x: track.from.x + (track.to.x - track.from.x) * t, y: track.from.y + (track.to.y - track.from.y) * t };
}

/** True once the cursor rests at its target. */
export function trackDone(track: CursorTrack, now: number): boolean {
  return track.duration <= 0 || now >= track.start + track.duration;
}

/**
 * Starts a move to a new point from where the old track shows the cursor now. A first point, or
 * reduced motion, places the cursor at once.
 */
export function moveTrack(previous: CursorTrack | null, to: EasePoint, now: number, reducedMotion: boolean): CursorTrack {
  if (!previous || reducedMotion) return { from: to, to, start: now, duration: 0 };
  const from = trackPoint(previous, now);
  if (from.x === to.x && from.y === to.y) return { from: to, to, start: now, duration: 0 };
  return { from, to, start: now, duration: CURSOR_EASE_MS };
}
