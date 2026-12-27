import {
  DEFAULT_STICKY_KIND,
  isStickyKind,
  type StickyKind,
} from "@event-storming/board-model";

/** The outline shape that marks a sticky kind beyond its colour (ADR-0025). */
export type StickyOutline =
  | "rectangle"
  | "arrow"
  | "cut-top"
  | "rounded"
  | "hexagon"
  | "octagon";

/**
 * How one sticky kind looks: name, fill, size in px, turn in degrees,
 * and outline shape.
 */
export type StickyStyle = {
  name: string;
  fill: string;
  width: number;
  height: number;
  rotation: number;
  outline: StickyOutline;
};

/** The style table of ADR-0006, in legend order. */
export const STICKY_STYLES: Record<StickyKind, StickyStyle> = {
  "domain-event": {
    name: "Domain event",
    fill: "#ff9f1c",
    width: 160,
    height: 100,
    rotation: 0,
    outline: "rectangle",
  },
  command: {
    name: "Command",
    fill: "#4fa3f7",
    width: 160,
    height: 100,
    rotation: 0,
    outline: "arrow",
  },
  actor: {
    name: "Actor",
    fill: "#fff275",
    width: 100,
    height: 80,
    rotation: 0,
    outline: "rectangle",
  },
  policy: {
    name: "Policy",
    fill: "#c9a7eb",
    width: 220,
    height: 100,
    rotation: 0,
    outline: "rounded",
  },
  "read-model": {
    name: "Read model",
    fill: "#8fd694",
    width: 160,
    height: 100,
    rotation: 0,
    outline: "cut-top",
  },
  "external-system": {
    name: "External system",
    fill: "#f7a1c4",
    width: 220,
    height: 100,
    rotation: 0,
    outline: "hexagon",
  },
  aggregate: {
    name: "Aggregate",
    fill: "#2ec4b6",
    width: 220,
    height: 160,
    rotation: 0,
    outline: "octagon",
  },
  hotspot: {
    name: "Hotspot",
    fill: "#ff3d9a",
    width: 120,
    height: 120,
    rotation: 45,
    outline: "rectangle",
  },
};

/** The text colour on every fill. Its lowest contrast is 5.29:1. */
export const STICKY_TEXT_COLOUR = "#1a1a1a";

/** The depth in px of each point and corner cut. */
export const OUTLINE_INSET = 20;

/**
 * The depth in px of each corner cut of the `octagon` outline.
 * It takes about a sixth of the aggregate's 160 px side, so the cuts read as straight.
 */
export const OCTAGON_CUT = 28;

/** The corner radius in px of the `rounded` outline. */
export const OUTLINE_RADIUS = 16;

/** The straight segments that draw each rounded corner. */
const ARC_SEGMENTS = 4;

/** Appends one quarter arc, from `start` degrees on, round a corner centre. */
function pushArc(
  points: number[],
  centreX: number,
  centreY: number,
  start: number,
): void {
  for (let step = 0; step <= ARC_SEGMENTS; step += 1) {
    const radians = ((start + (90 * step) / ARC_SEGMENTS) * Math.PI) / 180;
    // Exact tangent points keep the polygon free of rounding drift.
    const cos =
      step === 0 || step === ARC_SEGMENTS
        ? Math.round(Math.cos(radians))
        : Math.cos(radians);
    const sin =
      step === 0 || step === ARC_SEGMENTS
        ? Math.round(Math.sin(radians))
        : Math.sin(radians);
    points.push(centreX + OUTLINE_RADIUS * cos, centreY + OUTLINE_RADIUS * sin);
  }
}

/**
 * Gives the outline polygon of a style in sticky pixels, before its turn.
 * The result is a flat list `[x0, y0, x1, y1, ...]` inside the box from
 * `(0, 0)` to `(width, height)`. PixiJS `Graphics.poly` and SVG both read it.
 */
export function outlinePoints(style: StickyStyle): number[] {
  const { width: w, height: h } = style;
  const inset = OUTLINE_INSET;
  switch (style.outline) {
    case "arrow":
      return [0, 0, w - inset, 0, w, h / 2, w - inset, h, 0, h];
    case "cut-top":
      return [inset, 0, w - inset, 0, w, inset, w, h, 0, h, 0, inset];
    case "hexagon":
      return [
        inset,
        0,
        w - inset,
        0,
        w,
        h / 2,
        w - inset,
        h,
        inset,
        h,
        0,
        h / 2,
      ];
    case "octagon": {
      const c = OCTAGON_CUT;
      return [c, 0, w - c, 0, w, c, w, h - c, w - c, h, c, h, 0, h - c, 0, c];
    }
    case "rounded": {
      const r = OUTLINE_RADIUS;
      const points: number[] = [];
      // Clockwise in screen space: top right, bottom right, bottom left, top left.
      pushArc(points, w - r, r, 270);
      pushArc(points, w - r, h - r, 0);
      pushArc(points, r, h - r, 90);
      pushArc(points, r, r, 180);
      return points;
    }
    case "rectangle":
      return [0, 0, w, 0, w, h, 0, h];
  }
}

/** Reads the style of a kind. Any other value takes the domain-event style. */
export function styleForKind(kind: unknown): StickyStyle {
  return STICKY_STYLES[isStickyKind(kind) ? kind : DEFAULT_STICKY_KIND];
}
