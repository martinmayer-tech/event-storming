import * as Y from "yjs";
import {
  CANVAS_ROOT,
  STICKIES_ROOT,
  DEFAULT_STICKY_KIND,
  isStickyKind,
  nameOf,
  formatOf,
  stickiesOf,
  type Format,
  type StickyKind,
} from "@event-storming/board-model";

/** The most sticky kinds a home page card shows (ADR-0181). */
export const MAX_PREVIEW_KINDS = 6;

/** What the home page shows of a canvas, read from its Yjs state (ADR-0181). */
export interface CanvasSummary {
  name: string;
  /** The workshop format. The field keeps the name of its database column (ADR-0198). */
  phase: Format;
  /** At most MAX_PREVIEW_KINDS kinds, picked evenly from left to right. Empty for an empty canvas. */
  preview: StickyKind[];
}

/**
 * Reads the name, the workshop format, and a preview of the kinds. The preview sorts the stickies by x,
 * then y, and picks MAX_PREVIEW_KINDS of them at even steps, so it follows the flow of the board.
 */
export function summariseCanvas(doc: Y.Doc): CanvasSummary {
  const placed: { kind: StickyKind; x: number; y: number }[] = [];
  if (doc.share.has(STICKIES_ROOT)) {
    for (const sticky of stickiesOf(doc).values()) {
      if (!(sticky instanceof Y.Map)) continue;
      const kind: unknown = sticky.get("kind");
      const x: unknown = sticky.get("x");
      const y: unknown = sticky.get("y");
      placed.push({
        kind: isStickyKind(kind) ? kind : DEFAULT_STICKY_KIND,
        x: typeof x === "number" && Number.isFinite(x) ? x : 0,
        y: typeof y === "number" && Number.isFinite(y) ? y : 0,
      });
    }
  }
  placed.sort((a, b) => a.x - b.x || a.y - b.y);
  const count = Math.min(MAX_PREVIEW_KINDS, placed.length);
  const preview: StickyKind[] = [];
  for (let index = 0; index < count; index += 1) {
    const pick = placed[Math.floor((index * placed.length) / count)];
    if (pick) preview.push(pick.kind);
  }
  return { name: nameOf(doc), phase: formatOf(doc), preview };
}

/** Reads the summary from a stored state, for rows stored before the summary columns existed. */
export function summariseState(state: Uint8Array): CanvasSummary {
  const doc = new Y.Doc();
  try {
    // Define the root types before the update applies (quirk Q-16).
    doc.getMap(STICKIES_ROOT);
    doc.getMap(CANVAS_ROOT);
    Y.applyUpdate(doc, state);
    return summariseCanvas(doc);
  } finally {
    doc.destroy();
  }
}
