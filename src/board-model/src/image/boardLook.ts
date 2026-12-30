/**
 * The look of the board structure that the scene and the image renderer share (ADR-0203): pivotal
 * boundary lines, lanes, frames, connectors, the board colour, and the sticky shadow. The scene draws
 * with PixiJS and the renderer writes SVG, so both read these values from one place.
 */

/**
 * The colour of a pivotal boundary line: the muted text token, a dark grey that reads as a phase
 * boundary and never as an error (ADR-0199).
 */
export const PIVOTAL_LINE_COLOUR = "#5b616b";
export const PIVOTAL_LINE_ALPHA = 0.9;
/** The width of a boundary line, in screen pixels at any zoom, so it reads at 25 percent. */
export const PIVOTAL_LINE_WIDTH = 2;
/** The length of one dash of a boundary line, and the gap after it, in screen pixels. */
export const PIVOTAL_DASH = 10;
export const PIVOTAL_DASH_GAP = 6;

/** The band colour of a lane, faint so the stickies stay the strongest marks. */
export const LANE_FILL = "#5b6b8c";
export const LANE_FILL_ALPHA = 0.06;
export const LANE_EDGE_ALPHA = 0.35;
/** The lane tab size, in screen pixels at any zoom. */
export const LANE_TAB_WIDTH = 160;
export const LANE_TAB_HEIGHT = 26;
export const LANE_TAB_ALPHA = 0.92;

/** The frame body colour and the edge of a frame at rest. */
export const FRAME_FILL = "#ffffff";
export const FRAME_FILL_ALPHA = 0.35;
export const FRAME_EDGE = "#5b6b8c";
export const FRAME_EDGE_ALPHA = 0.5;
export const FRAME_TITLE_ALPHA = 0.12;
/** The height of a frame title bar above the frame, in canvas pixels. */
export const FRAME_TITLE_HEIGHT = 28;

/** The font of lane and frame names. */
export const STRUCTURE_FONT_SIZE = 13;

/** The colour of a connector arrow, dark enough to read over any sticky fill. */
export const CONNECTOR_COLOUR = "#3d4a63";
export const CONNECTOR_ALPHA = 0.9;
export const CONNECTOR_WIDTH = 2;
/** The length of an arrowhead side, in canvas pixels. */
export const ARROWHEAD_LENGTH = 14;
export const ARROWHEAD_SPREAD = Math.PI / 7;

/** The board colour and its dot grid, as `tokens.css` and `styles.css` give them. */
export const BOARD_COLOUR = "#f5f5f2";
export const GRID_DOT_COLOUR = "#d3d2cb";
/** The spacing of the board grid, in canvas pixels. */
export const GRID_SPACING = 24;

/** One drop shadow: its offset down and to the right, its blur, and its alpha, in canvas pixels. */
export type ShadowSpec = { x: number; y: number; blur: number; alpha: number };
/** The shadow of a sticky at rest, as the design handoff gives it. */
export const RESTING_SHADOW: ShadowSpec = { x: 5, y: 6, blur: 8, alpha: 0.4 };
/** The shadow colour, before its alpha. */
export const SHADOW_COLOUR = "rgb(20, 20, 20)";

/** A box on the canvas: a sticky's place and drawn size. */
export type Box = { x: number; y: number; width: number; height: number };

/** The point where a ray from a box's centre towards a target leaves the box. */
export function edgePoint(box: Box, toward: { x: number; y: number }): { x: number; y: number } {
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const dx = toward.x - cx;
  const dy = toward.y - cy;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const t = Math.min(dx === 0 ? Infinity : box.width / 2 / Math.abs(dx), dy === 0 ? Infinity : box.height / 2 / Math.abs(dy));
  return { x: cx + dx * t, y: cy + dy * t };
}

/** The two ends of a connector between two boxes, edge to edge, and the two sides of its head. */
export function connectorPath(from: Box, to: Box): { start: { x: number; y: number }; end: { x: number; y: number }; left: { x: number; y: number }; right: { x: number; y: number } } {
  const centreTo = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
  const centreFrom = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const start = edgePoint(from, centreTo);
  const end = edgePoint(to, centreFrom);
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const head = (turn: number) => ({
    x: end.x - ARROWHEAD_LENGTH * Math.cos(angle + turn),
    y: end.y - ARROWHEAD_LENGTH * Math.sin(angle + turn),
  });
  return { start, end, left: head(ARROWHEAD_SPREAD), right: head(-ARROWHEAD_SPREAD) };
}
