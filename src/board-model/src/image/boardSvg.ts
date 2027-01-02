/**
 * The board image renderer (ADR-0203). It turns a board into one SVG document with no browser and no
 * server code, so the app's export and the server's image route draw the same picture. It reads the
 * sticky styles, the text fit rule, and the structure look that the scene draws with.
 */
import type { Connector, Frame, Lane } from "../boardObjects";
import type { Sticky } from "../index";
import {
  ITEM_BODY_FONT_SIZE,
  ITEM_LINE_HEIGHT,
  ITEM_PALETTE,
  STROKE_LOOK,
  compareItems,
  shapeOutline,
  shapeTextBox,
  type Item,
} from "../items";
import { BRANCH_LOOK, TOPIC_EDGE, TOPIC_PADDING, TOPIC_RADIUS, branchCurve, topicFontSize } from "../mindMap";
import { TAG_CHIP, tagChipPlaces, tagsOf } from "../tags";
import { plainText } from "../richText";
import { tableCellBox } from "../tableCells";
import {
  FLAG_OFFSET,
  FLAG_PENNANT,
  FLAG_POLE,
  MARK_EDGE,
  MARK_INK,
  NAME_ALPHA,
  NAME_COLOUR,
  NAME_FONT_FAMILY,
  NAME_FONT_SIZE,
  TICK_INSET,
  TICK_RADIUS,
  VALIDATED_COLOUR,
  EMOJI_FONT_FAMILY,
  PILL_EDGE,
  PILL_FILL,
  PILL_FONT_SIZE,
  PILL_COUNT_X,
  PILL_EMOJI_SIZE,
  PILL_HEIGHT,
  PILL_PAD,
  authorLine,
  countText,
  isAgentAuthor,
  nameSpot,
  reactionRow,
  shownAuthor,
  type PillInput,
  type ReactionPill,
} from "./badgeLook";
import { REACTION_MARKS } from "./reactionMarks";
import { ROUTE_CORRIDOR, connectorRoute, headWings, type RoutePoint } from "../connectorRoute";
import {
  ARROWHEAD_LENGTH,
  ARROWHEAD_SPREAD,
  BOARD_COLOUR,
  CONNECTOR_ALPHA,
  CONNECTOR_COLOUR,
  CONNECTOR_WIDTH,
  FRAME_EDGE,
  FRAME_EDGE_ALPHA,
  FRAME_FILL,
  FRAME_FILL_ALPHA,
  FRAME_TITLE_ALPHA,
  FRAME_TITLE_HEIGHT,
  GRID_DOT_COLOUR,
  GRID_SPACING,
  LANE_EDGE_ALPHA,
  LANE_FILL,
  LANE_FILL_ALPHA,
  LANE_TAB_ALPHA,
  LANE_TAB_HEIGHT,
  LANE_TAB_WIDTH,
  PIVOTAL_DASH,
  PIVOTAL_DASH_GAP,
  PIVOTAL_LINE_ALPHA,
  PIVOTAL_LINE_COLOUR,
  PIVOTAL_LINE_WIDTH,
  RESTING_SHADOW,
  SHADOW_COLOUR,
  STRUCTURE_FONT_SIZE,
  type Box,
} from "./boardLook";
import {
  NOTE_MARKER_SIZE,
  STICKY_TEXT_COLOUR,
  boundingBox,
  noteMarkerRect,
  outlinePoints,
  styleForSticky,
  textFrame,
  type StickyStyle,
} from "./stickyStyles";
import { fitText, lineHeightOf, wrapText, type TextMeasure } from "./stickyText";

/** The part of the board an image shows. A rectangle is in canvas pixels, as the current view is. */
export type ImageArea =
  | { kind: "board" }
  | { kind: "frame"; id: string }
  | { kind: "lane"; id: string }
  | { kind: "stickies"; ids: readonly string[] }
  | { kind: "rect"; x: number; y: number; width: number; height: number };

/** The parts of the board an image draws. Stickies always draw. */
export type ImageInclude = {
  lanes: boolean;
  frames: boolean;
  connectors: boolean;
  pivotal: boolean;
  authors: boolean;
  /** The emoji reaction pills of ADR-0206. */
  reactions: boolean;
  grid: boolean;
};

/** What an image draws when the caller names nothing: the board as the app shows it, with no grid. */
export const DEFAULT_IMAGE_INCLUDE: ImageInclude = {
  lanes: true,
  frames: true,
  connectors: true,
  pivotal: true,
  authors: true,
  reactions: true,
  grid: false,
};

export type ImageBackground = "plain" | "transparent";

/** The board an image draws: the stickies and the structure, and the names to show for authors. */
export type BoardImageInput = {
  name?: string;
  stickies: readonly Sticky[];
  lanes?: readonly Lane[];
  frames?: readonly Frame[];
  connectors?: readonly Connector[];
  /** The items of ADR-0240. They draw above the stickies in z order. */
  items?: readonly Item[];
  /** The display name of each author subject, for the names on the stickies (ADR-0197). */
  authorNames?: ReadonlyMap<string, string>;
  /**
   * The reactions each sticky shows, by sticky id, most first (ADR-0206). The caller leaves them out
   * while the facilitator hides them.
   */
  reactions?: ReadonlyMap<string, readonly PillInput[]>;
};

/** How a pill draws its reaction: as the emoji, or as a small vector mark for a rasteriser with no emoji font. */
export type ReactionGlyphs = "emoji" | "drawn";

/** The two text measures of the fit rule: one for plain sticky text, one for a bold label (ADR-0199). */
export type ImageMeasures = { plain: TextMeasure; bold: TextMeasure };

export type BoardImageOptions = {
  area?: ImageArea;
  include?: Partial<ImageInclude>;
  background?: ImageBackground;
  /** Image pixels per canvas pixel. Defaults to 1. */
  scale?: number;
  measures: ImageMeasures;
  /** The export time the file records. Defaults to now. */
  exportedAt?: Date;
  /** How the reaction pills draw their reactions. Defaults to the emoji (ADR-0206). */
  reactionGlyphs?: ReactionGlyphs;
  /**
   * Draws the blurred card shadows. Defaults to true. The PDF poster leaves them out, since a PDF has no
   * blur filter and a hard shadow would read as a second card (ADR-0208).
   */
  shadows?: boolean;
  /**
   * Draws only what reaches into this part of the area, as one page of a tiled poster does (ADR-0208).
   * Lanes and pivotal lines still span the whole area. Defaults to the whole area.
   */
  within?: Box;
};

/** The canvas room around the content of a board, lane, or sticky area. */
export const IMAGE_MARGIN = 40;
/** The canvas room a board or lane area leaves at its left for the lane tabs, so no sticky covers a name. */
export const LANE_GUTTER = LANE_TAB_WIDTH + 16;
/** The area of a board with nothing on it. */
const EMPTY_AREA: Box = { x: 0, y: 0, width: 640, height: 400 };

/** The font of the sticky text and the kind line, as the scene sets it. */
const STICKY_FONT_FAMILY = "system-ui, sans-serif";
const STICKY_FONT_SIZE = 14;
const LABEL_FONT_SIZE = 22;
const KIND_FONT_SIZE = 12;
/** The share of the font size from the top of a text line to its baseline, for the scene's fonts. */
const BASELINE_RATIO = 0.95;
/** The note marker's text and fill. */
const NOTE_MARKER_LABEL = "T";
const NOTE_MARKER_FONT_SIZE = 11;
/** The thin edge on every card. */
const STICKY_EDGE_ALPHA = 0.35;
/** The thin dark edge of a shape or a plain sticky item. */
const ITEM_EDGE = "#1f2328";
const ITEM_EDGE_ALPHA = 0.6;
/** The corner radius of a rounded box, as a share of its shorter side, and its largest value. */
const ROUNDED_SHARE = 0.15;
const ROUNDED_MAX = 24;
/** The share of a plain sticky item that its text keeps clear of on each side. */
const STICKY_ITEM_INSET = 0.08;

/** Signals an area that names a frame, lane, or sticky the board does not hold. */
export class ImageAreaError extends Error {
  constructor(readonly code: "frame-not-found" | "lane-not-found" | "stickies-not-found") {
    super(code);
    this.name = "ImageAreaError";
  }
}

/** One built picture: its canvas area, the markup inside the root, and what the file records. */
export type BoardScene = {
  area: Box;
  defs: string;
  body: string;
  background: ImageBackground;
  title: string;
  exportedAt: string;
};

/** Rounds to two decimals, so the file stays small and reads the same on every machine. */
function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/** Characters XML 1.0 forbids, which the file must never hold. Matching them is the point of this pattern. */
// eslint-disable-next-line no-control-regex
const XML_FORBIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

/** Escapes text for an XML text node or a quoted attribute. */
export function xmlText(text: string): string {
  return text
    .replace(XML_FORBIDDEN, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function points(flat: readonly number[]): string {
  const pairs: string[] = [];
  for (let index = 0; index < flat.length; index += 2) pairs.push(`${n(flat[index] ?? 0)},${n(flat[index + 1] ?? 0)}`);
  return pairs.join(" ");
}

/** The drawn box of a sticky: its place and the bounding box of its turned shape. */
export function stickyBox(sticky: Sticky): Box {
  const box = boundingBox(styleForSticky(sticky));
  return { x: sticky.x, y: sticky.y, width: box.width, height: box.height };
}

function union(boxes: readonly Box[]): Box | null {
  if (boxes.length === 0) return null;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const box of boxes) {
    left = Math.min(left, box.x);
    top = Math.min(top, box.y);
    right = Math.max(right, box.x + box.width);
    bottom = Math.max(bottom, box.y + box.height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
}

function grow(box: Box, by: number, left = by): Box {
  return { x: box.x - left, y: box.y - by, width: box.width + left + by, height: box.height + by * 2 };
}

function overlaps(a: Box, b: Box): boolean {
  return a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;
}

/** The box an item takes on the canvas. */
export function itemBox(item: Item): Box {
  return { x: item.x, y: item.y, width: item.width, height: item.height };
}

function frameBox(frame: Frame): Box {
  return { x: frame.x, y: frame.y - FRAME_TITLE_HEIGHT, width: frame.width, height: frame.height + FRAME_TITLE_HEIGHT };
}

/** Finds the canvas area an image shows, and the stickies it limits the picture to, if any. */
export function imageArea(
  input: BoardImageInput,
  area: ImageArea,
  include: ImageInclude,
): { box: Box; only: ReadonlySet<string> | null } {
  const lanes = include.lanes ? (input.lanes ?? []) : [];
  const gutter = lanes.length > 0 ? LANE_GUTTER : 0;
  switch (area.kind) {
    case "rect":
      return { box: { x: area.x, y: area.y, width: area.width, height: area.height }, only: null };
    case "frame": {
      const frame = (input.frames ?? []).find((entry) => entry.id === area.id);
      if (!frame) throw new ImageAreaError("frame-not-found");
      return { box: grow(frameBox(frame), 16), only: null };
    }
    case "lane": {
      const lane = (input.lanes ?? []).find((entry) => entry.id === area.id);
      if (!lane) throw new ImageAreaError("lane-not-found");
      const inside = input.stickies.map(stickyBox).filter((box) => {
        const centre = box.y + box.height / 2;
        return centre >= lane.y && centre <= lane.y + lane.height;
      });
      const across = union(inside) ?? { x: EMPTY_AREA.x, y: lane.y, width: EMPTY_AREA.width, height: lane.height };
      const box = grow({ x: across.x, y: lane.y, width: across.width, height: lane.height }, IMAGE_MARGIN, IMAGE_MARGIN + LANE_GUTTER);
      return { box: { ...box, y: lane.y - 16, height: lane.height + 32 }, only: null };
    }
    case "stickies": {
      // The chosen area takes stickies and items by id, so a picture fits any selection (ADR-0247).
      const wanted = new Set(area.ids.map((id) => id.toLowerCase()));
      const chosen = input.stickies.filter((sticky) => wanted.has(sticky.id.toLowerCase()));
      const items = (input.items ?? []).filter((item) => wanted.has(item.id.toLowerCase()));
      const box = union([...chosen.map(stickyBox), ...items.map(itemBox)]);
      if (!box) throw new ImageAreaError("stickies-not-found");
      return { box: grow(box, IMAGE_MARGIN), only: new Set([...chosen.map((sticky) => sticky.id), ...items.map((item) => item.id)]) };
    }
    case "board": {
      const boxes = input.stickies.map(stickyBox);
      boxes.push(...(input.items ?? []).map(itemBox));
      if (include.frames) boxes.push(...(input.frames ?? []).map(frameBox));
      let content = union(boxes);
      // Lanes reach across the whole board, so they add height and never width.
      for (const lane of lanes) {
        const base = content ?? { ...EMPTY_AREA, y: lane.y, height: lane.height };
        const top = Math.min(base.y, lane.y);
        const bottom = Math.max(base.y + base.height, lane.y + lane.height);
        content = { x: base.x, y: top, width: base.width, height: bottom - top };
      }
      if (!content) return { box: EMPTY_AREA, only: null };
      return { box: grow(content, IMAGE_MARGIN, IMAGE_MARGIN + gutter), only: null };
    }
  }
}

/** The pixel size of an image of an area at a scale. Each side is at least 1 pixel. */
export function imageSize(area: Box, scale: number): { width: number; height: number } {
  return { width: Math.max(1, Math.round(area.width * scale)), height: Math.max(1, Math.round(area.height * scale)) };
}

/** One line of text at a top-left point, as the scene places a PixiJS text. */
function textLines(
  lines: readonly string[],
  x: number,
  top: number,
  fontSize: number,
  lineHeight: number,
  attributes: string,
): string {
  if (lines.length === 0) return "";
  const spans = lines
    .map((line, index) => `<tspan x="${n(x)}" y="${n(top + BASELINE_RATIO * fontSize + index * lineHeight)}">${xmlText(line)}</tspan>`)
    .join("");
  return `<text font-size="${n(fontSize)}" ${attributes}>${spans}</text>`;
}

/** The transform that turns a shape about its box centre, as the scene turns a hotspot or opportunity. */
function turn(style: StickyStyle, box: { width: number; height: number }): string {
  if (style.rotation === 0) return "";
  return ` transform="translate(${n(box.width / 2)} ${n(box.height / 2)}) rotate(${n(style.rotation)}) translate(${n(-style.width / 2)} ${n(-style.height / 2)})"`;
}

function noteMarker(x: number, y: number): string {
  const size = NOTE_MARKER_SIZE;
  return (
    `<g transform="translate(${n(x)} ${n(y)})"><rect width="${size}" height="${size}" fill="#ffffff" stroke="${STICKY_TEXT_COLOUR}" stroke-opacity="${STICKY_EDGE_ALPHA}"/>` +
    `<text x="${size / 2}" y="${n(size / 2 + NOTE_MARKER_FONT_SIZE * 0.36)}" text-anchor="middle" font-family="${STICKY_FONT_FAMILY}" font-size="${NOTE_MARKER_FONT_SIZE}" font-weight="700" fill="${STICKY_TEXT_COLOUR}">${NOTE_MARKER_LABEL}</text></g>`
  );
}

/**
 * The marks a sticky carries for its own data: the author's name, the walk-through ticks, and the rephrase
 * flag. The name sits along the bottom edge of the shape's own frame and turns with a diamond (ADR-0205).
 */
function marks(
  sticky: Sticky,
  style: StickyStyle,
  box: { width: number; height: number },
  author: string | null,
  reactions: readonly PillInput[],
  glyphs: ReactionGlyphs,
): string {
  const parts: string[] = [];
  const row = reactionRow(style, reactions, 0, author !== null);
  const clipped = author === null ? "" : authorLine(author, style.width, isAgentAuthor(sticky.author), 0, row.room);
  if (clipped !== "") {
    const spot = nameSpot(style);
    const line = [clipped];
    const look = `font-family="${NAME_FONT_FAMILY}" font-weight="500" fill="${NAME_COLOUR}" fill-opacity="${NAME_ALPHA}"`;
    parts.push(
      spot.angle === 0
        ? textLines(line, spot.x, spot.y, NAME_FONT_SIZE, NAME_FONT_SIZE, look)
        : `<g transform="translate(${n(spot.x)} ${n(spot.y)}) rotate(${n(spot.angle)})">${textLines(line, 0, 0, NAME_FONT_SIZE, NAME_FONT_SIZE, look)}</g>`,
    );
  }
  if (sticky.kind === "domain-event" && sticky.validated) {
    const cx = box.width - TICK_INSET - TICK_RADIUS;
    const cy = TICK_INSET + TICK_RADIUS;
    parts.push(
      `<circle cx="${n(cx)}" cy="${n(cy)}" r="${TICK_RADIUS}" fill="${VALIDATED_COLOUR}"/>` +
        `<polyline points="${points([cx - 5, cy, cx - 1, cy + 4, cx + 5, cy - 4])}" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
  } else if (sticky.kind === "hotspot" && sticky.resolved) {
    const x = box.width - TICK_INSET - 16;
    const y = box.height - TICK_INSET - 10;
    parts.push(
      `<polyline points="${points([x, y + 4, x + 5, y + 9, x + 16, y - 2])}" fill="none" stroke="${MARK_INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
    );
  }
  for (const pill of row.pills) parts.push(pillMarkup(pill, glyphs));
  if (sticky.rephrase === true) {
    parts.push(
      `<g transform="translate(${Math.max(TICK_INSET, FLAG_OFFSET.x)} ${FLAG_OFFSET.y})"><rect width="${FLAG_POLE.width}" height="${FLAG_POLE.height}" fill="${MARK_INK}"/>` +
        `<polygon points="${points(FLAG_PENNANT)}" fill="${MARK_INK}" stroke="${MARK_EDGE}" stroke-linejoin="round"/></g>`,
    );
  }
  return parts.join("");
}

/**
 * One reaction pill, at its spot and turn (ADR-0206): a rounded box with the emoji and the count, or
 * the "+N" pill. An image has no reader, so no pill draws as the reader's own.
 */
function pillMarkup(pill: ReactionPill, glyphs: ReactionGlyphs): string {
  const { spot } = pill;
  const place = `translate(${n(spot.x)} ${n(spot.y)})${spot.angle === 0 ? "" : ` rotate(${n(spot.angle)})`}`;
  const count = `font-family="${NAME_FONT_FAMILY}" font-weight="600" fill="${NAME_COLOUR}"`;
  const countTop = (PILL_HEIGHT - PILL_FONT_SIZE) / 2 - 0.5;
  const inner: string[] = [
    `<rect width="${n(pill.width)}" height="${PILL_HEIGHT}" rx="${PILL_HEIGHT / 2}" fill="${PILL_FILL}" stroke="${PILL_EDGE}"/>`,
  ];
  if (pill.kind === "more") {
    inner.push(textLines([`+${pill.hidden}`], PILL_PAD, countTop, PILL_FONT_SIZE, PILL_FONT_SIZE, count));
  } else {
    if (glyphs === "drawn") {
      inner.push(`<g class="reaction-mark" transform="translate(${PILL_PAD} 2)">${REACTION_MARKS[pill.reaction]}</g>`);
    } else {
      inner.push(textLines([pill.emoji], PILL_PAD, (PILL_HEIGHT - PILL_EMOJI_SIZE) / 2 - 1, PILL_EMOJI_SIZE, PILL_EMOJI_SIZE, `font-family="${EMOJI_FONT_FAMILY}"`));
    }
    inner.push(textLines([countText(pill.count)], PILL_COUNT_X, countTop, PILL_FONT_SIZE, PILL_FONT_SIZE, count));
  }
  return `<g class="reaction-pill" transform="${place}">${inner.join("")}</g>`;
}

/** Draws one sticky: its shape, kind line, fitted text, note marker, and marks, at its place. */
function stickyMarkup(
  sticky: Sticky,
  measures: ImageMeasures,
  author: string | null,
  reactions: readonly PillInput[] = [],
  glyphs: ReactionGlyphs = "emoji",
): string {
  const style = styleForSticky(sticky);
  const box = boundingBox(style);
  const frame = textFrame(style);
  const inner: string[] = [];
  if (!style.bare) {
    inner.push(
      `<polygon points="${points(outlinePoints(style))}" fill="${style.fill}" stroke="${style.edge ?? STICKY_TEXT_COLOUR}" stroke-opacity="${style.edge ? 1 : STICKY_EDGE_ALPHA}"/>`,
    );
    inner.push(
      textLines([style.name], frame.x, frame.y, KIND_FONT_SIZE, KIND_FONT_SIZE, `font-family="${STICKY_FONT_FAMILY}" font-weight="700" fill="${STICKY_TEXT_COLOUR}"`),
    );
  }
  const bare = style.bare === true;
  const fitted = fitText(plainText(sticky.text), frame, bare ? LABEL_FONT_SIZE : STICKY_FONT_SIZE, bare ? measures.bold : measures.plain);
  inner.push(
    textLines(
      fitted.text === "" ? [] : fitted.text.split("\n"),
      frame.x,
      frame.textTop,
      fitted.fontSize,
      lineHeightOf(fitted.fontSize),
      `font-family="${STICKY_FONT_FAMILY}" font-weight="${bare ? 700 : 400}" fill="${STICKY_TEXT_COLOUR}"`,
    ),
  );
  let marker = "";
  if (sticky.note !== undefined) {
    // A turned sticky turns its tag too, into the top corner of its kind line, as the scene does.
    if (style.rotation === 0) {
      const rect = noteMarkerRect(style);
      marker = noteMarker(rect.x, rect.y);
    } else {
      inner.push(noteMarker(frame.x + frame.width - NOTE_MARKER_SIZE, frame.y));
    }
  }
  return (
    `<g class="sticky" data-kind="${xmlText(sticky.kind)}" transform="translate(${n(sticky.x)} ${n(sticky.y)})">` +
    `<g${turn(style, box)}>${inner.join("")}</g>${marker}${marks(sticky, style, box, author, reactions, glyphs)}</g>`
  );
}

/** The shadow outline of one card, which the shadow filter blurs under every sticky. */
function shadowMarkup(sticky: Sticky): string {
  const style = styleForSticky(sticky);
  if (style.bare) return "";
  const box = boundingBox(style);
  return `<g transform="translate(${n(sticky.x)} ${n(sticky.y)})"><polygon${turn(style, box)} points="${points(outlinePoints(style))}"/></g>`;
}

function laneMarkup(lane: Lane, area: Box): string {
  const tabX = area.x + 8;
  const tabY = lane.y + 8;
  return (
    `<g class="lane"><rect x="${n(area.x)}" y="${n(lane.y)}" width="${n(area.width)}" height="${n(lane.height)}" fill="${LANE_FILL}" fill-opacity="${LANE_FILL_ALPHA}"/>` +
    `<path d="M${n(area.x)} ${n(lane.y)}H${n(area.x + area.width)}M${n(area.x)} ${n(lane.y + lane.height)}H${n(area.x + area.width)}" stroke="${LANE_FILL}" stroke-opacity="${LANE_EDGE_ALPHA}"/>` +
    `<rect x="${n(tabX)}" y="${n(tabY)}" width="${LANE_TAB_WIDTH}" height="${LANE_TAB_HEIGHT}" fill="#ffffff" fill-opacity="${LANE_TAB_ALPHA}" stroke="${LANE_FILL}" stroke-opacity="${LANE_EDGE_ALPHA}"/>` +
    textLines([lane.name], tabX + 8, tabY + 5, STRUCTURE_FONT_SIZE, STRUCTURE_FONT_SIZE, `font-family="${STICKY_FONT_FAMILY}" font-weight="700" fill="${STICKY_TEXT_COLOUR}"`) +
    `</g>`
  );
}

function frameMarkup(frame: Frame): string {
  return (
    `<g class="frame"><rect x="${n(frame.x)}" y="${n(frame.y)}" width="${n(frame.width)}" height="${n(frame.height)}" fill="${FRAME_FILL}" fill-opacity="${FRAME_FILL_ALPHA}" stroke="${FRAME_EDGE}" stroke-opacity="${FRAME_EDGE_ALPHA}" stroke-width="2"/>` +
    `<rect x="${n(frame.x)}" y="${n(frame.y - FRAME_TITLE_HEIGHT)}" width="${n(frame.width)}" height="${FRAME_TITLE_HEIGHT}" fill="${FRAME_EDGE}" fill-opacity="${FRAME_TITLE_ALPHA}"/>` +
    textLines([frame.name], frame.x + 8, frame.y - FRAME_TITLE_HEIGHT + 6, STRUCTURE_FONT_SIZE, STRUCTURE_FONT_SIZE, `font-family="${STICKY_FONT_FAMILY}" font-weight="700" fill="${STICKY_TEXT_COLOUR}"`) +
    `</g>`
  );
}

/**
 * The boundary line of a pivotal event, dashed from the top to the bottom of the image (ADR-0199). The
 * dashes keep their place on the canvas, as the scene's do, so two images of one board line up.
 */
function pivotalMarkup(x: number, area: Box): string {
  const period = PIVOTAL_DASH + PIVOTAL_DASH_GAP;
  const offset = area.y - Math.floor(area.y / period) * period;
  return (
    `<line class="pivotal-line" x1="${n(x)}" y1="${n(area.y)}" x2="${n(x)}" y2="${n(area.y + area.height)}" stroke="${PIVOTAL_LINE_COLOUR}" stroke-opacity="${PIVOTAL_LINE_ALPHA}" ` +
    `stroke-width="${PIVOTAL_LINE_WIDTH}" stroke-dasharray="${PIVOTAL_DASH} ${PIVOTAL_DASH_GAP}" stroke-dashoffset="${n(offset)}"/>`
  );
}

/** The look of a connector label: the text size, and the pill behind it (ADR-0243). */
export const CONNECTOR_LABEL_FONT_SIZE = 13;
const CONNECTOR_LABEL_PAD = 6;

/** A connector's route, heads, and label (ADR-0243, ADR-0244). */
function connectorMarkup(connector: Connector, from: Box, to: Box, obstacles: readonly Box[]): string {
  const route = connectorRoute(from, to, connector, obstacles);
  const [first, ...rest] = route.points as [RoutePoint, ...RoutePoint[]];
  const line = route.curve
    ? `M${n(first.x)} ${n(first.y)}C${rest.map((p) => `${n(p.x)} ${n(p.y)}`).join(" ")}`
    : `M${n(first.x)} ${n(first.y)}${rest.map((p) => `L${n(p.x)} ${n(p.y)}`).join("")}`;
  const heads = route.heads
    .map((head) => {
      const [left, right] = headWings(head, ARROWHEAD_LENGTH, ARROWHEAD_SPREAD);
      return `M${n(left.x)} ${n(left.y)}L${n(head.at.x)} ${n(head.at.y)}L${n(right.x)} ${n(right.y)}`;
    })
    .join("");
  let label = "";
  if (connector.label) {
    const width = [...connector.label].length * CONNECTOR_LABEL_FONT_SIZE * 0.58 + CONNECTOR_LABEL_PAD * 2;
    const height = CONNECTOR_LABEL_FONT_SIZE + CONNECTOR_LABEL_PAD;
    label =
      `<rect class="connector-label" x="${n(route.label.x - width / 2)}" y="${n(route.label.y - height / 2)}" width="${n(width)}" height="${n(height)}" rx="${n(height / 2)}" fill="#ffffff" stroke="${CONNECTOR_COLOUR}" stroke-opacity="0.35"/>` +
      `<text x="${n(route.label.x)}" y="${n(route.label.y)}" font-family="${STICKY_FONT_FAMILY}" font-size="${CONNECTOR_LABEL_FONT_SIZE}" fill="${CONNECTOR_COLOUR}" text-anchor="middle" dominant-baseline="central">${xmlText(connector.label)}</text>`;
  }
  return (
    `<path class="connector" d="${line}${heads}" ` +
    `fill="none" stroke="${CONNECTOR_COLOUR}" stroke-opacity="${CONNECTOR_ALPHA}" stroke-width="${CONNECTOR_WIDTH}"/>` +
    label
  );
}

/** Text wrapped and centred in a box, in the given colour. Lines that do not fit the height stay out. */
function centredText(text: string, box: Box, fontSize: number, colour: string, measure: TextMeasure): string {
  if (text === "") return "";
  const lineHeight = fontSize * ITEM_LINE_HEIGHT;
  const wrapped = wrapText(text, Math.max(1, box.width), fontSize, measure);
  const lines = wrapped.slice(0, Math.max(1, Math.floor(box.height / lineHeight)));
  const top = box.y + (box.height - lines.length * lineHeight) / 2 + (lineHeight - fontSize) / 2;
  return textLines(lines, box.x + box.width / 2, top, fontSize, lineHeight, `font-family="${STICKY_FONT_FAMILY}" text-anchor="middle" fill="${colour}"`);
}

/** The outline of a shape item in its own box. */
function shapeBody(item: Item, fill: string): string {
  const look = `fill="${fill}" stroke="${ITEM_EDGE}" stroke-opacity="${ITEM_EDGE_ALPHA}"`;
  const { width, height } = item;
  switch (item.shape) {
    case "rectangle":
    case undefined:
      return `<rect x="0" y="0" width="${n(width)}" height="${n(height)}" ${look}/>`;
    case "rounded":
      return `<rect x="0" y="0" width="${n(width)}" height="${n(height)}" rx="${n(Math.min(ROUNDED_MAX, Math.min(width, height) * ROUNDED_SHARE))}" ${look}/>`;
    case "circle":
      return `<ellipse cx="${n(width / 2)}" cy="${n(height / 2)}" rx="${n(width / 2)}" ry="${n(height / 2)}" ${look}/>`;
    default:
      return `<polygon points="${points(shapeOutline(item.shape, width, height) ?? [])}" ${look}/>`;
  }
}

const CARD_FILL = "#ffffff";
const CARD_TEXT = "#1f2328";
const CARD_MUTED = "#57606a";

function hostName(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
}

/** A size in bytes as people read it: "812 B", "4.2 KB", or "3.1 MB". */
export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Draws one item at its place (ADR-0240). Each item carries a data-item mark with its type. */
function itemMarkup(item: Item, measures: ImageMeasures): string {
  const palette = ITEM_PALETTE[item.color] ?? ITEM_PALETTE.black;
  const inner: string[] = [];
  switch (item.type) {
    case "shape": {
      const shape = item.shape ?? "rectangle";
      inner.push(shapeBody(item, palette.fill));
      inner.push(centredText(plainText(item.text ?? ""), shapeTextBox(shape, item.width, item.height), ITEM_BODY_FONT_SIZE, palette.text, measures.plain));
      break;
    }
    case "stroke": {
      const flat = item.points ?? [];
      const steps: string[] = [];
      for (let index = 0; index + 1 < flat.length; index += 2) steps.push(`${index === 0 ? "M" : "L"}${n(flat[index]!)} ${n(flat[index + 1]!)}`);
      const alpha = STROKE_LOOK[item.tool ?? "pen"].alpha;
      inner.push(
        `<path d="${steps.join("")}" fill="none" stroke="${palette.fill}" stroke-width="${n(item.thickness ?? STROKE_LOOK.pen.thickness)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${alpha}"/>`,
      );
      break;
    }
    case "text": {
      const fontSize = item.fontSize ?? ITEM_BODY_FONT_SIZE;
      const lineHeight = fontSize * ITEM_LINE_HEIGHT;
      const lines = item.text ? wrapText(plainText(item.text), item.width, fontSize, measures.plain) : [];
      inner.push(textLines(lines, 0, (lineHeight - fontSize) / 2, fontSize, lineHeight, `font-family="${STICKY_FONT_FAMILY}" fill="${palette.fill}"`));
      break;
    }
    case "sticky": {
      const { width, height } = item;
      inner.push(`<rect x="0" y="0" width="${n(width)}" height="${n(height)}" fill="${palette.fill}" stroke="${ITEM_EDGE}" stroke-opacity="${STICKY_EDGE_ALPHA}"/>`);
      const inset = { x: width * STICKY_ITEM_INSET, y: height * STICKY_ITEM_INSET };
      const room = { x: inset.x, y: inset.y, width: width - inset.x * 2, height: height - inset.y * 2 };
      inner.push(centredText(plainText(item.text ?? ""), room, ITEM_BODY_FONT_SIZE, palette.text, measures.plain));
      break;
    }
    case "topic": {
      // A topic of a mind map (ADR-0248): a rounded box, with a root in bold.
      const { width, height } = item;
      const root = item.parent === undefined;
      inner.push(
        `<rect x="0" y="0" width="${n(width)}" height="${n(height)}" rx="${TOPIC_RADIUS}" fill="${palette.fill}" stroke="${TOPIC_EDGE.color}" stroke-opacity="${TOPIC_EDGE.alpha}" stroke-width="${root ? 2.5 : TOPIC_EDGE.width}"/>`,
      );
      const room = { x: TOPIC_PADDING.x, y: TOPIC_PADDING.y, width: width - TOPIC_PADDING.x * 2, height: height - TOPIC_PADDING.y * 2 };
      inner.push(centredText(plainText(item.text ?? ""), room, topicFontSize(root), palette.text, root ? measures.bold : measures.plain));
      break;
    }
    case "image":
    case "file":
    case "link": {
      // A framed card: the image itself stays out of the picture (ADR-0252), so a card names what it holds.
      const { width, height } = item;
      inner.push(`<rect x="0" y="0" width="${n(width)}" height="${n(height)}" rx="6" fill="${CARD_FILL}" stroke="${ITEM_EDGE}" stroke-opacity="${ITEM_EDGE_ALPHA}"/>`);
      const heading = item.type === "link" ? (item.title ?? "") : (item.name ?? "");
      const detail = item.type === "link" ? [item.description, item.site ?? hostName(item.url ?? "")].filter(Boolean).join("\n") : item.type === "file" ? fileSize(item.size ?? 0) : "Image";
      const room = { x: 12, y: 8, width: width - 24, height: height - 16 };
      const top = centredText(heading, { ...room, height: Math.min(room.height, ITEM_BODY_FONT_SIZE * ITEM_LINE_HEIGHT * 2) }, ITEM_BODY_FONT_SIZE - 2, CARD_TEXT, measures.bold);
      const below = { x: room.x, y: room.y + ITEM_BODY_FONT_SIZE * ITEM_LINE_HEIGHT * 2, width: room.width, height: Math.max(0, room.height - ITEM_BODY_FONT_SIZE * ITEM_LINE_HEIGHT * 2) };
      inner.push(top, centredText(detail, below, 13, CARD_MUTED, measures.plain));
      break;
    }
    case "table": {
      // A table (ADR-0254): the grid, and each cell's first lines that fit.
      const cells = item.cells ?? [];
      inner.push(`<rect x="0" y="0" width="${n(item.width)}" height="${n(item.height)}" fill="#ffffff" stroke="${ITEM_EDGE}" stroke-opacity="${ITEM_EDGE_ALPHA}"/>`);
      cells.forEach((row, rowIndex) =>
        row.forEach((cell, colIndex) => {
          const box = tableCellBox(item, rowIndex, colIndex);
          inner.push(`<rect x="${n(box.x)}" y="${n(box.y)}" width="${n(box.width)}" height="${n(box.height)}" fill="${rowIndex === 0 ? "#f2f4f7" : "none"}" stroke="${ITEM_EDGE}" stroke-opacity="0.35"/>`);
          inner.push(centredText(cell, { x: box.x + 6, y: box.y + 4, width: box.width - 12, height: box.height - 8 }, 13, CARD_TEXT, rowIndex === 0 ? measures.bold : measures.plain));
        }),
      );
      break;
    }
  }
  return `<g class="item" data-item="${xmlText(item.type)}" transform="translate(${n(item.x)} ${n(item.y)})">${inner.join("")}</g>`;
}

/** The chips of a tag list under a box (ADR-0250). */
function tagMarkup(tags: readonly string[], box: Box): string {
  return tagChipPlaces(tags, box)
    .map((chip) => {
      const palette = ITEM_PALETTE[chip.colour];
      return (
        `<g class="tag"><rect x="${n(chip.x)}" y="${n(chip.y)}" width="${n(chip.width)}" height="${TAG_CHIP.height}" rx="${TAG_CHIP.radius}" fill="${palette.fill}"/>` +
        `<text x="${n(chip.x + chip.width / 2)}" y="${n(chip.y + TAG_CHIP.height / 2 + TAG_CHIP.fontSize * 0.35)}" font-family="${STICKY_FONT_FAMILY}" font-size="${TAG_CHIP.fontSize}" text-anchor="middle" fill="${palette.text}">${xmlText(chip.name)}</text></g>`
      );
    })
    .join("");
}

/** Builds the picture of a board area: every layer in the scene's order, clipped to what shows. */
export function buildBoardScene(input: BoardImageInput, options: BoardImageOptions): BoardScene {
  const include = { ...DEFAULT_IMAGE_INCLUDE, ...options.include };
  const { box: area, only } = imageArea(input, options.area ?? { kind: "board" }, include);
  const background = options.background ?? "plain";
  // A sticky just outside the area still casts its shadow in, so the check reaches past the edge.
  const part = options.within ?? area;
  const reach = grow(part, RESTING_SHADOW.blur * 2 + Math.max(RESTING_SHADOW.x, RESTING_SHADOW.y));
  const boxes = new Map<string, Box>();
  for (const sticky of input.stickies) boxes.set(sticky.id, stickyBox(sticky));
  const shown = input.stickies.filter((sticky) => (only === null || only.has(sticky.id)) && overlaps(boxes.get(sticky.id)!, reach));
  const names = include.authors ? (input.authorNames ?? new Map<string, string>()) : null;

  const defs: string[] = [];
  const layers: string[] = [];
  if (background === "plain") {
    layers.push(`<rect x="${n(area.x)}" y="${n(area.y)}" width="${n(area.width)}" height="${n(area.height)}" fill="${BOARD_COLOUR}"/>`);
  }
  if (include.grid) {
    const half = GRID_SPACING / 2;
    defs.push(
      `<pattern id="es-grid" x="0" y="0" width="${GRID_SPACING}" height="${GRID_SPACING}" patternUnits="userSpaceOnUse"><circle cx="${half}" cy="${half}" r="1.25" fill="${GRID_DOT_COLOUR}"/></pattern>`,
    );
    layers.push(`<rect x="${n(area.x)}" y="${n(area.y)}" width="${n(area.width)}" height="${n(area.height)}" fill="url(#es-grid)"/>`);
  }
  // The back layer: lanes, frames, then the pivotal lines, as the scene stacks them.
  if (include.lanes) {
    for (const lane of input.lanes ?? []) {
      if (lane.y <= part.y + part.height && lane.y + lane.height >= part.y) layers.push(laneMarkup(lane, area));
    }
  }
  if (include.frames) {
    for (const frame of input.frames ?? []) if (overlaps(frameBox(frame), part)) layers.push(frameMarkup(frame));
  }
  if (include.pivotal) {
    for (const sticky of input.stickies) {
      if (sticky.kind !== "domain-event" || sticky.pivotal !== true) continue;
      const box = boxes.get(sticky.id)!;
      const x = box.x + box.width / 2;
      if (x >= part.x && x <= part.x + part.width) layers.push(pivotalMarkup(x, area));
    }
  }
  // The shadows lie under every sticky and over the structure, as the scene's shadow layer does.
  const shadows = options.shadows === false ? [] : shown.map(shadowMarkup).filter((markup) => markup !== "");
  if (shadows.length > 0) {
    const blur = RESTING_SHADOW.blur / 2;
    defs.push(
      `<filter id="es-shadow" filterUnits="userSpaceOnUse" x="${n(reach.x)}" y="${n(reach.y)}" width="${n(reach.width)}" height="${n(reach.height)}">` +
        `<feGaussianBlur in="SourceAlpha" stdDeviation="${blur}"/><feOffset dx="${RESTING_SHADOW.x}" dy="${RESTING_SHADOW.y}" result="blur"/>` +
        `<feFlood flood-color="${SHADOW_COLOUR}" flood-opacity="${RESTING_SHADOW.alpha}"/><feComposite in2="blur" operator="in"/></filter>`,
    );
    layers.push(`<g class="shadows" filter="url(#es-shadow)">${shadows.join("")}</g>`);
  }
  // The arrows lie over the shadows and under the stickies.
  if (include.connectors) {
    const drawn = new Set([...shown.map((sticky) => sticky.id), ...(only ?? [])]);
    // A connector end may name an item (ADR-0243). A picture of chosen stickies leaves those out.
    const ends = new Map(boxes);
    for (const item of input.items ?? []) if (only === null || only.has(item.id)) ends.set(item.id, itemBox(item));
    let obstacles: Box[] | null = null;
    for (const connector of input.connectors ?? []) {
      if (only !== null && !(drawn.has(connector.from) && drawn.has(connector.to))) continue;
      const from = ends.get(connector.from);
      const to = ends.get(connector.to);
      if (!from || !to || !overlaps(grow(union([from, to])!, ROUTE_CORRIDOR), part)) continue;
      if (connector.style === "elbow" && obstacles === null) {
        // Strokes lie over other things, so an elbow goes around stickies and the other items only (ADR-0244).
        obstacles = [...boxes.values(), ...(only === null ? (input.items ?? []).filter((item) => item.type !== "stroke").map(itemBox) : [])];
      }
      const others = connector.style === "elbow" ? obstacles!.filter((box) => box !== from && box !== to) : [];
      layers.push(connectorMarkup(connector, from, to, others));
    }
  }
  for (const sticky of shown) {
    const reactions = include.reactions ? (input.reactions?.get(sticky.id) ?? []) : [];
    const author = names === null ? null : shownAuthor(sticky.author, names);
    layers.push(stickyMarkup(sticky, options.measures, author, reactions, options.reactionGlyphs ?? "emoji"));
  }
  // The items lie above the stickies, bottom to top. A picture of chosen stickies takes only the chosen items.
  const drawnItems = [...(input.items ?? [])].filter((item) => only === null || only.has(item.id)).sort(compareItems);
  // The branches of a mind map lie under its topics (ADR-0248).
  const topics = new Map(drawnItems.filter((item) => item.type === "topic").map((item) => [item.id, item]));
  for (const topic of topics.values()) {
    const parent = topic.parent === undefined ? undefined : topics.get(topic.parent);
    if (!parent || !overlaps(union([itemBox(parent), itemBox(topic)])!, part)) continue;
    const { from, c1, c2, to } = branchCurve(parent, topic);
    layers.push(
      `<path class="branch" d="M${n(from[0])} ${n(from[1])}C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(to[0])} ${n(to[1])}" fill="none" stroke="${BRANCH_LOOK.color}" stroke-width="${BRANCH_LOOK.width}" stroke-opacity="${BRANCH_LOOK.alpha}"/>`,
    );
  }
  for (const item of drawnItems) {
    const box = itemBox(item);
    const edge = item.type === "stroke" ? (item.thickness ?? 0) / 2 : 0;
    if (overlaps(grow(box, edge), part)) layers.push(itemMarkup(item, options.measures));
  }
  // The tag chips of ADR-0250 lie on top, under each sticky and item.
  for (const sticky of shown) {
    if (tagsOf(sticky).length > 0) layers.push(tagMarkup(tagsOf(sticky), boxes.get(sticky.id)!));
  }
  for (const item of drawnItems) {
    if (tagsOf(item).length > 0 && overlaps(itemBox(item), part)) layers.push(tagMarkup(tagsOf(item), itemBox(item)));
  }
  return {
    area,
    defs: defs.join(""),
    body: layers.join(""),
    background,
    title: input.name?.trim() || "Board",
    exportedAt: (options.exportedAt ?? new Date()).toISOString(),
  };
}

/**
 * Writes the SVG document of a built picture. The view box defaults to the whole area. A strip of the
 * PNG export passes its own part of the area and its own pixel size.
 */
export function boardSvgDocument(
  scene: BoardScene,
  size: { width: number; height: number },
  view: Box = scene.area,
): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}" viewBox="${n(view.x)} ${n(view.y)} ${n(view.width)} ${n(view.height)}" ` +
    `data-board-name="${xmlText(scene.title)}" data-exported-at="${scene.exportedAt}">` +
    `<title>${xmlText(scene.title)}</title><desc>Event Storming board, exported ${scene.exportedAt}</desc>` +
    (scene.defs === "" ? "" : `<defs>${scene.defs}</defs>`) +
    scene.body +
    `</svg>`
  );
}

/** Renders a board area as one SVG document, with its pixel size and canvas area. */
export function renderBoardSvg(
  input: BoardImageInput,
  options: BoardImageOptions,
): { svg: string; width: number; height: number; area: Box; scene: BoardScene } {
  const scene = buildBoardScene(input, options);
  const size = imageSize(scene.area, options.scale ?? 1);
  return { svg: boardSvgDocument(scene, size), ...size, area: scene.area, scene };
}
