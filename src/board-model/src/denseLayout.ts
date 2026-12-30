import type { StickyKind } from "./index";

/**
 * The dense wall (ADR-0200). Real boards are packed: stickies sit close and often overlap a little.
 * Agent batches leave a small gap and move each sticky by a small seeded offset. Tidy up keeps a
 * strict grid with a slightly larger gap and no offsets, so nothing overlaps after a tidy.
 */

/** The gap between neighbours that an agent batch places, before the offsets. */
export const BATCH_GAP = 8;
/** The gap between neighbours after Tidy up, which has no offsets. */
export const TIDY_GAP = 16;
/** The largest offset across that an agent batch gives a sticky. Neighbours overlap by at most 2 × 12 − 8. */
export const BATCH_JITTER_X = 12;
/** The largest offset down or up that an agent batch gives a sticky. It stays inside the lane padding. */
export const BATCH_JITTER_Y = 10;
/** The room between a lane's edge and the stickies inside it. */
export const BATCH_LANE_PADDING = 16;
/** The gap between two lanes that one batch or a tidy stacks. */
export const BATCH_LANE_GAP = 8;
/** The room a frame leaves around the stickies it holds. */
export const BATCH_FRAME_PADDING = 16;

/** The drawn size of each kind in px. The board draws the same sizes (stickyStyles.ts). */
export const STICKY_SIZES: Readonly<Record<StickyKind, { width: number; height: number }>> = {
  "domain-event": { width: 160, height: 100 },
  command: { width: 160, height: 100 },
  actor: { width: 100, height: 80 },
  policy: { width: 220, height: 100 },
  "read-model": { width: 160, height: 100 },
  "external-system": { width: 220, height: 100 },
  aggregate: { width: 220, height: 160 },
  hotspot: { width: 120, height: 120 },
  opportunity: { width: 120, height: 120 },
  "value-created": { width: 140, height: 80 },
  "value-destroyed": { width: 140, height: 80 },
  label: { width: 240, height: 56 },
  glossary: { width: 240, height: 120 },
};

/** The drawn size of a pivotal domain event, 1.3 times a domain event (stickyStyles.ts). */
export const PIVOTAL_SIZE: Readonly<{ width: number; height: number }> = { width: 208, height: 130 };

/** The drawn size of a sticky. A pivotal domain event draws larger. A missing kind is a domain event. */
export function stickySize(sticky: { kind?: StickyKind; pivotal?: boolean }): { width: number; height: number } {
  const kind = sticky.kind ?? "domain-event";
  if (kind === "domain-event" && sticky.pivotal === true) return { ...PIVOTAL_SIZE };
  const size = STICKY_SIZES[kind] ?? STICKY_SIZES["domain-event"];
  return { ...size };
}

/** FNV-1a over the text, a 32-bit hash. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** One step of mulberry32: a number in [0, 1) and the next state. */
function next(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

/**
 * The offset of one sticky of a batch (ADR-0200): whole pixels, at most BATCH_JITTER_X across and
 * BATCH_JITTER_Y down or up. The seed and the sticky's index fix it, so a re-run gives the same wall.
 */
export function seededOffset(seed: string, index: number): { dx: number; dy: number } {
  const [a, state] = next(hash(`${seed}:${index}`));
  const [b] = next(state);
  // Adding 0 turns a rounded -0 into 0.
  return { dx: Math.round((a * 2 - 1) * BATCH_JITTER_X) + 0, dy: Math.round((b * 2 - 1) * BATCH_JITTER_Y) + 0 };
}

/**
 * True while a linked sticky still sits in its event's column (ADR-0202). Its left edge lies from
 * 2 × BATCH_JITTER_X before the event to the event's right edge. A pivotal event's column also holds
 * the start of its clear column, where its stickies below go. A sticky that a person drags to another
 * column reads as unlinked, so readers fall back to the nearest event.
 */
export function eventLinkHolds(
  sticky: { x: number },
  event: { kind?: StickyKind; pivotal?: boolean; x: number },
): boolean {
  const width = stickySize(event).width;
  const reach = event.pivotal === true ? width + TIDY_GAP + 2 * BATCH_JITTER_X + 1 : width;
  return sticky.x >= event.x - 2 * BATCH_JITTER_X && sticky.x < event.x + reach;
}
