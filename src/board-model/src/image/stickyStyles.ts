import {
  DEFAULT_STICKY_KIND,
  isStickyKind,
  type StickyKind,
} from "../index";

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
  /** The colour of the shape's edge, at full alpha. A style without one draws the shared grey outline (ADR-0205). */
  edge?: string;
  /** A bare style draws its text alone, with no card, no kind line, and no shadow (ADR-0190). */
  bare?: true;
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
  // A pale, washed-out teal octagon with a thin, darker teal edge, so it reads on the white board (ADR-0205).
  aggregate: {
    name: "Aggregate",
    fill: "#c4ece6",
    width: 220,
    height: 160,
    rotation: 0,
    outline: "octagon",
    edge: "#7cc9bf",
  },
  // The book notation of ADR-0188: a purple-magenta hotspot, apart from the system pink.
  hotspot: {
    name: "Hotspot",
    fill: "#d65cff",
    width: 120,
    height: 120,
    rotation: 45,
    outline: "rectangle",
  },
  // A green diamond, the hotspot's opposite number in the problems and opportunities step.
  opportunity: {
    name: "Opportunity",
    fill: "#4cd17a",
    width: 120,
    height: 120,
    rotation: 45,
    outline: "rectangle",
  },
  "value-created": {
    name: "Value created",
    fill: "#b5e550",
    width: 140,
    height: 80,
    rotation: 0,
    outline: "rounded",
  },
  "value-destroyed": {
    name: "Value destroyed",
    fill: "#ff6b6b",
    width: 140,
    height: 80,
    rotation: 0,
    outline: "rounded",
  },
  // Free text that names a part of the board. It draws no card, so the fill only backs a selected edge.
  label: {
    name: "Label",
    fill: "#ffffff",
    width: 240,
    height: 56,
    rotation: 0,
    outline: "rectangle",
    bare: true,
  },
  // A definition of a term, placed below the flow (ADR-0193). Pale blue-grey, apart from every kind colour.
  glossary: {
    name: "Glossary",
    fill: "#dde6f3",
    width: 240,
    height: 120,
    rotation: 0,
    outline: "rectangle",
  },
};

/** The text colour on every fill. Its lowest contrast is 5.66:1, on the hotspot. */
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

/** The bounding box of a shape turned about its centre. */
export function boundingBox(style: Pick<StickyStyle, "width" | "height" | "rotation">): { width: number; height: number } {
  const radians = (style.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  return {
    width: style.width * cos + style.height * sin,
    height: style.width * sin + style.height * cos,
  };
}

/**
 * Gives the outline polygon after its turn, inside the bounding box from `(0, 0)` to its size.
 * An upright shape keeps the points of `outlinePoints`.
 */
export function turnedOutlinePoints(style: StickyStyle): number[] {
  const points = outlinePoints(style);
  if (style.rotation === 0) return points;
  const box = boundingBox(style);
  const radians = (style.rotation * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const turned: number[] = [];
  for (let index = 0; index < points.length; index += 2) {
    const x = (points[index] ?? 0) - style.width / 2;
    const y = (points[index + 1] ?? 0) - style.height / 2;
    turned.push(box.width / 2 + x * cos - y * sin, box.height / 2 + x * sin + y * cos);
  }
  return turned;
}

/** The space in px between a sticky's edge and its labels. */
const STICKY_PADDING = 8;

/** The height in px of the kind label line, above the sticky text. */
export const KIND_LABEL_HEIGHT = 18;

/**
 * The upright area for the labels. An upright shape uses its whole box.
 * A square turned 45 degrees holds an upright square half its box wide.
 * An octagon moves the labels in by half its corner cut, so they clear the corners.
 */
export function labelArea(style: StickyStyle): { x: number; y: number; width: number } {
  const box = boundingBox(style);
  const inset = style.rotation === 0 ? 0 : box.width / 4;
  const side = style.outline === "octagon" ? OCTAGON_CUT / 2 : 0;
  // The cut-top corners take the top-left of the box, so the labels start below the cut (ADR-0183).
  const top = style.outline === "cut-top" ? OUTLINE_INSET / 2 : 0;
  return {
    x: inset + side + STICKY_PADDING,
    y: inset + side + top + STICKY_PADDING,
    width: box.width - inset * 2 - side * 2 - STICKY_PADDING * 2,
  };
}

/** The row in px kept free at the foot of a card for the author's name and the pin avatars (ADR-0199). */
export const AUTHOR_ROW_HEIGHT = 14;

/**
 * The room for a sticky's labels in the shape's own frame, before its turn (ADR-0199). The kind line
 * sits at `y`, and the text runs from `textTop` for `textHeight`. A turned square uses its whole side,
 * and the scene turns the labels with it. The frame stays clear of the arrow tip, the hexagon points,
 * the octagon corners, and the cut top. A bare label has no kind line and no author row.
 */
export function textFrame(style: StickyStyle): { x: number; y: number; width: number; textTop: number; textHeight: number } {
  let x = STICKY_PADDING;
  let y = STICKY_PADDING;
  let width = style.width - STICKY_PADDING * 2;
  let bottom = style.height - STICKY_PADDING;
  if (style.outline === "arrow") width -= OUTLINE_INSET;
  if (style.outline === "hexagon") {
    x += OUTLINE_INSET;
    width -= OUTLINE_INSET * 2;
  }
  if (style.outline === "cut-top") y += OUTLINE_INSET / 2;
  if (style.outline === "octagon") {
    x += OCTAGON_CUT / 2;
    y += OCTAGON_CUT / 2;
    width -= OCTAGON_CUT;
    bottom -= OCTAGON_CUT / 2;
  }
  if (style.bare) return { x, y, width, textTop: y, textHeight: bottom - y };
  const textTop = y + KIND_LABEL_HEIGHT;
  return { x, y, width, textTop, textHeight: bottom - AUTHOR_ROW_HEIGHT - textTop };
}

/** How much larger a pivotal event draws than a plain domain event (ADR-0190). */
export const PIVOTAL_SCALE = 1.3;

/** The side of the square note marker, in sticky pixels. */
export const NOTE_MARKER_SIZE = 16;

/** The width that an outline cuts from the top-right corner of its box. */
function topRightCut(style: StickyStyle): number {
  switch (style.outline) {
    case "arrow":
    case "cut-top":
    case "hexagon":
      return OUTLINE_INSET;
    case "octagon":
    case "rectangle":
    case "rounded":
      return 0;
  }
}

/**
 * The rectangle of the note marker in the node's own pixels.
 * It sits in the top-right corner of the upright label area, inside the outline.
 */
export function noteMarkerRect(style: StickyStyle): { x: number; y: number; width: number; height: number } {
  const area = labelArea(style);
  return {
    x: area.x + area.width - NOTE_MARKER_SIZE - topRightCut(style),
    y: area.y,
    width: NOTE_MARKER_SIZE,
    height: NOTE_MARKER_SIZE,
  };
}

/** The style of a pivotal event: the domain-event card, larger, with its own name on the card. */
export const PIVOTAL_STYLE: StickyStyle = {
  ...STICKY_STYLES["domain-event"],
  name: "Pivotal event",
  width: Math.round(STICKY_STYLES["domain-event"].width * PIVOTAL_SCALE),
  height: Math.round(STICKY_STYLES["domain-event"].height * PIVOTAL_SCALE),
};

/** Every style the board can draw, for the shadow atlas. */
export const ALL_STYLES: readonly StickyStyle[] = [...Object.values(STICKY_STYLES), PIVOTAL_STYLE];

/** Every style that casts a shadow. A bare label casts none. */
export const SHADOW_STYLES: readonly StickyStyle[] = ALL_STYLES.filter((style) => !style.bare);

/** True for a domain event that holds the pivotal mark. Any other kind ignores the mark. */
export function isPivotal(sticky: { kind: unknown; pivotal?: boolean }): boolean {
  return sticky.kind === "domain-event" && sticky.pivotal === true;
}

/** Reads the style a sticky draws with: the pivotal style for a pivotal event, or its kind's style. */
export function styleForSticky(sticky: { kind: unknown; pivotal?: boolean }): StickyStyle {
  return isPivotal(sticky) ? PIVOTAL_STYLE : styleForKind(sticky.kind);
}

/** Reads the style of a kind. Any other value takes the domain-event style. */
export function styleForKind(kind: unknown): StickyStyle {
  return STICKY_STYLES[isStickyKind(kind) ? kind : DEFAULT_STICKY_KIND];
}
