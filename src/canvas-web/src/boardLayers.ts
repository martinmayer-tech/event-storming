/**
 * The board structure the scene draws around the stickies (ADR-0190): pivotal marks, lanes, frames, and
 * connectors. Each part draws only while it lies in the culled area, and draws again only when its own
 * data, its ends, or the culled area change, so an idle board costs nothing (ADR-0186).
 */
import type { Connector, Frame, Lane } from "@event-storming/board-model";
import { Container, Graphics, Rectangle, Text, type FederatedPointerEvent } from "pixi.js";
import { STICKY_TEXT_COLOUR } from "./stickyStyles";
import type { ViewRect } from "./viewport";

/**
 * The colour of a pivotal boundary line: the muted text token, a dark grey that reads as a phase
 * boundary and never as an error (ADR-0199).
 */
export const PIVOTAL_LINE_COLOUR = "#5b616b";

/** The width of a boundary line, in screen pixels at any zoom, so it reads at 25 percent. */
export const PIVOTAL_LINE_WIDTH = 2;
/** The length of one dash of a boundary line, and the gap after it, in screen pixels. */
export const PIVOTAL_DASH = 10;
export const PIVOTAL_DASH_GAP = 6;

/** The gap in screen pixels between a pinned name and the view edge or its line. */
const NAME_INSET = 8;
/** The least screen distance from the left of the view to a lane tab: the rail's usual right edge and a gap. */
export const LANE_TAB_LEFT = 112;
/** The gap between the tool rail's right edge and a lane tab, in screen pixels (ADR-0199). */
const RAIL_GAP = 12;

/**
 * The screen distance from the left of the view to each lane tab (ADR-0199). A rail that grows, as one
 * with a scroll bar does, pushes the tabs right, so it never covers the start of a lane title.
 */
export function laneTabLeft(railRight: number | null): number {
  return railRight === null || railRight <= 0 ? LANE_TAB_LEFT : Math.max(LANE_TAB_LEFT, Math.ceil(railRight) + RAIL_GAP);
}

/**
 * The boundary line of a pivotal event, inside one container that takes no press (ADR-0199). The
 * dashed line through every lane stands in for the book's tape.
 */
export type PivotNode = {
  id: string;
  node: Container;
  line: Graphics;
  /** The canvas x the line last drew at, or null before the first draw. */
  x: number | null;
  /** The culled area and scale the line last drew at. The same pair means no redraw. */
  drawnAcross: ViewRect | null;
  drawnScale: number;
};

/** The containers of the board structure, which the scene adds to its layer. */
export type BoardLayers = {
  /** Lanes, frames, and pivotal lines, under the shadows and the stickies. */
  back: Container;
  lanes: Container;
  frames: Container;
  pivots: Container;
  /** The arrows, above the shadows and under the stickies. */
  connectors: Container;
  pivotNodes: Map<string, PivotNode>;
  laneNodes: Map<string, LaneNode>;
  frameNodes: Map<string, FrameNode>;
  connectorNodes: Map<string, ConnectorNode>;
  /** The connectors at each sticky, so a sticky that moves redraws only its own arrows. */
  connectorsAt: Map<string, Set<string>>;
};

/** Builds a container with a label, which the PixiJS dev tools and the tests read. */
export function labelled(label: string): Container {
  const container = new Container();
  container.label = label;
  return container;
}

export function createBoardLayers(): BoardLayers {
  const back = labelled("back");
  const lanes = labelled("lanes");
  const frames = labelled("frames");
  const pivots = labelled("pivots");
  back.addChild(lanes, frames, pivots);
  // Only the lane tabs, frame titles, and handles take a press. The bands and boxes let it through.
  back.eventMode = "passive";
  const connectors = labelled("connectors");
  connectors.eventMode = "none";
  return {
    back,
    lanes,
    frames,
    pivots,
    connectors,
    pivotNodes: new Map(),
    laneNodes: new Map(),
    frameNodes: new Map(),
    connectorNodes: new Map(),
    connectorsAt: new Map(),
  };
}

/** Makes the boundary line of a pivotal event. It draws nothing until the scene places it. */
export function createPivot(layers: BoardLayers, id: string): PivotNode {
  const node = new Container();
  node.eventMode = "none";
  const line = new Graphics();
  line.label = "pivotal-line";
  node.addChild(line);
  layers.pivots.addChild(node);
  const pivot: PivotNode = { id, node, line, x: null, drawnAcross: null, drawnScale: 0 };
  layers.pivotNodes.set(id, pivot);
  return pivot;
}

export function removePivot(layers: BoardLayers, id: string): void {
  const pivot = layers.pivotNodes.get(id);
  if (!pivot) return;
  layers.pivotNodes.delete(id);
  layers.pivots.removeChild(pivot.node);
  pivot.node.destroy({ children: true });
}

/**
 * Draws the boundary line of a pivotal event whose sticky has the given box (ADR-0199). The line is
 * dashed, at the sticky's centre, from the top to the bottom of the culled area, so it crosses every
 * lane. It hides when it lies outside the culled area. The dashes keep their place on the canvas, so a
 * pan never makes them crawl. A line at the same place across the same area and scale keeps its path.
 */
export function drawPivot(
  pivot: PivotNode,
  sticky: { x: number; y: number; width: number; height: number },
  culled: ViewRect | null,
  scale: number,
): void {
  const x = sticky.x + sticky.width / 2;
  const on = culled !== null && x >= culled.x && x <= culled.x + culled.width;
  if (pivot.node.visible !== on) pivot.node.visible = on;
  if (!on || culled === null) return;
  if (pivot.x === x && pivot.drawnAcross === culled && pivot.drawnScale === scale) return;
  pivot.x = x;
  pivot.drawnAcross = culled;
  pivot.drawnScale = scale;
  const dash = PIVOTAL_DASH / scale;
  const period = (PIVOTAL_DASH + PIVOTAL_DASH_GAP) / scale;
  const top = culled.y;
  const bottom = culled.y + culled.height;
  pivot.line.clear();
  for (let at = Math.floor(top / period) * period; at < bottom; at += period) {
    pivot.line.moveTo(x, at).lineTo(x, at + dash);
  }
  pivot.line.stroke({ width: PIVOTAL_LINE_WIDTH / scale, color: PIVOTAL_LINE_COLOUR, alpha: 0.9 });
}

/** The text colour the structure uses for names on a light band. */
export const STRUCTURE_TEXT_COLOUR = STICKY_TEXT_COLOUR;

/** The presses a lane or frame takes. The scene starts the drag that each one begins. */
export type StructurePresses = {
  laneTab(id: string, event: FederatedPointerEvent): void;
  laneHandle(id: string, event: FederatedPointerEvent): void;
  frameTitle(id: string, event: FederatedPointerEvent): void;
  frameHandle(id: string, event: FederatedPointerEvent): void;
};

/** The band colour of a lane, faint so the stickies stay the strongest marks. */
export const LANE_FILL = "#5b6b8c";
const LANE_FILL_ALPHA = 0.06;
const LANE_EDGE_ALPHA = 0.35;
/** The frame body colour and the edge of a frame at rest. */
export const FRAME_FILL = "#ffffff";
const FRAME_FILL_ALPHA = 0.35;
const FRAME_EDGE = "#5b6b8c";
/** The height of a frame title bar above the frame, in canvas pixels. */
export const FRAME_TITLE_HEIGHT = 28;
/** The side of a frame's resize handle, in canvas pixels. */
export const FRAME_HANDLE_SIZE = 16;
/** The lane tab size and handle size, in screen pixels at any zoom. */
const LANE_TAB_WIDTH = 160;
const LANE_TAB_HEIGHT = 26;
const LANE_HANDLE_WIDTH = 40;
const LANE_HANDLE_HEIGHT = 10;

const STRUCTURE_NAME_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 13,
  fontWeight: "700",
  fill: STICKY_TEXT_COLOUR,
} as const;

/** A drawn lane: the band across the culled area, its name tab, and its resize handle. */
export type LaneNode = {
  id: string;
  lane: Lane;
  node: Container;
  band: Graphics;
  tab: Container;
  name: Text;
  handle: Graphics;
  /** The height the band shows: the stored height, or the height under a resize. */
  height: number;
  drawnAcross: ViewRect | null;
  drawnHeight: number;
};

/** A drawn frame: its body, its title bar above it, and its resize handle. */
export type FrameNode = {
  id: string;
  frame: Frame;
  node: Container;
  body: Graphics;
  title: Container;
  titleBar: Graphics;
  name: Text;
  handle: Graphics;
  /** The size the body shows: the stored size, or the size under a resize. */
  size: { width: number; height: number };
  selected: boolean;
};

function pressable(target: Container, cursor: string, onPress: (event: FederatedPointerEvent) => void): void {
  target.eventMode = "static";
  target.cursor = cursor;
  target.on("pointerdown", (event: FederatedPointerEvent) => {
    if (event.button !== 0) return;
    onPress(event);
  });
}

export function createLane(layers: BoardLayers, lane: Lane, presses: StructurePresses): LaneNode {
  const node = new Container();
  node.eventMode = "passive";
  node.position.set(0, lane.y);
  const band = new Graphics();
  band.label = "lane-band";
  band.eventMode = "none";
  const tab = new Container();
  tab.label = "lane-tab";
  const tabBar = new Graphics().rect(0, 0, LANE_TAB_WIDTH, LANE_TAB_HEIGHT).fill({ color: "#ffffff", alpha: 0.92 }).stroke({ width: 1, color: LANE_FILL, alpha: LANE_EDGE_ALPHA });
  const name = new Text({ text: lane.name, style: STRUCTURE_NAME_STYLE });
  name.position.set(8, 5);
  tab.addChild(tabBar, name);
  tab.hitArea = new Rectangle(0, 0, LANE_TAB_WIDTH, LANE_TAB_HEIGHT);
  pressable(tab, "ns-resize", (event) => presses.laneTab(lane.id, event));
  const handle = new Graphics().rect(0, 0, LANE_HANDLE_WIDTH, LANE_HANDLE_HEIGHT).fill({ color: LANE_FILL, alpha: 0.5 });
  handle.label = "lane-handle";
  handle.hitArea = new Rectangle(0, 0, LANE_HANDLE_WIDTH, LANE_HANDLE_HEIGHT);
  pressable(handle, "row-resize", (event) => presses.laneHandle(lane.id, event));
  node.addChild(band, tab, handle);
  const entry: LaneNode = { id: lane.id, lane, node, band, tab, name, handle, height: lane.height, drawnAcross: null, drawnHeight: -1 };
  layers.laneNodes.set(lane.id, entry);
  return entry;
}

/** Draws a lane's band across the culled area. A band at the same height across the same area keeps its path. */
export function drawLane(entry: LaneNode, culled: ViewRect | null, scale: number): void {
  const top = entry.node.y;
  const on = culled !== null && top <= culled.y + culled.height && top + entry.height >= culled.y;
  if (entry.node.visible !== on) entry.node.visible = on;
  if (!on || culled === null) return;
  if (entry.drawnAcross === culled && entry.drawnHeight === entry.height) return;
  entry.drawnAcross = culled;
  entry.drawnHeight = entry.height;
  const left = culled.x;
  const right = culled.x + culled.width;
  entry.band
    .clear()
    .rect(left, 0, culled.width, entry.height)
    .fill({ color: LANE_FILL, alpha: LANE_FILL_ALPHA })
    .moveTo(left, 0)
    .lineTo(right, 0)
    .moveTo(left, entry.height)
    .lineTo(right, entry.height)
    .stroke({ width: 1 / scale, color: LANE_FILL, alpha: LANE_EDGE_ALPHA });
}

/** Pins a lane's tab and handle to the left edge of the view, right of the tool rail, at one screen size. */
export function placeLaneTab(entry: LaneNode, visible: ViewRect, scale: number, tabLeft = LANE_TAB_LEFT): void {
  const left = visible.x + tabLeft / scale;
  entry.tab.scale.set(1 / scale);
  entry.tab.position.set(left, NAME_INSET / scale);
  entry.handle.scale.set(1 / scale);
  entry.handle.position.set(left, entry.height - (LANE_HANDLE_HEIGHT + 4) / scale);
}

export function removeLane(layers: BoardLayers, id: string): void {
  const entry = layers.laneNodes.get(id);
  if (!entry) return;
  layers.laneNodes.delete(id);
  layers.lanes.removeChild(entry.node);
  entry.node.destroy({ children: true });
}

export function createFrame(layers: BoardLayers, frame: Frame, presses: StructurePresses, selected: boolean): FrameNode {
  const node = new Container();
  node.eventMode = "passive";
  node.position.set(frame.x, frame.y);
  const body = new Graphics();
  body.label = "frame-body";
  body.eventMode = "none";
  const title = new Container();
  title.label = "frame-title";
  const titleBar = new Graphics();
  const name = new Text({ text: frame.name, style: STRUCTURE_NAME_STYLE });
  name.position.set(8, 6);
  title.addChild(titleBar, name);
  title.position.set(0, -FRAME_TITLE_HEIGHT);
  pressable(title, "grab", (event) => presses.frameTitle(frame.id, event));
  const handle = new Graphics().rect(0, 0, FRAME_HANDLE_SIZE, FRAME_HANDLE_SIZE).fill({ color: FRAME_EDGE, alpha: 0.6 });
  handle.label = "frame-handle";
  handle.hitArea = new Rectangle(0, 0, FRAME_HANDLE_SIZE, FRAME_HANDLE_SIZE);
  pressable(handle, "nwse-resize", (event) => presses.frameHandle(frame.id, event));
  node.addChild(body, title, handle);
  const entry: FrameNode = {
    id: frame.id,
    frame,
    node,
    body,
    title,
    titleBar,
    name,
    handle,
    size: { width: frame.width, height: frame.height },
    selected,
  };
  layers.frameNodes.set(frame.id, entry);
  drawFrame(entry);
  return entry;
}

/** Draws a frame's body, title bar, and handle at its shown size, with the accent edge when selected. */
export function drawFrame(entry: FrameNode, accent = "#2F5BD3"): void {
  const { width, height } = entry.size;
  entry.body
    .clear()
    .rect(0, 0, width, height)
    .fill({ color: FRAME_FILL, alpha: FRAME_FILL_ALPHA })
    .stroke(entry.selected ? { width: 3, color: accent, alpha: 1 } : { width: 2, color: FRAME_EDGE, alpha: 0.5 });
  // The title bar runs the full width, so a crowded frame still leaves room to grab it.
  const titleWidth = width;
  entry.titleBar
    .clear()
    .rect(0, 0, titleWidth, FRAME_TITLE_HEIGHT)
    .fill({ color: entry.selected ? accent : FRAME_EDGE, alpha: entry.selected ? 0.18 : 0.12 });
  entry.title.hitArea = new Rectangle(0, 0, titleWidth, FRAME_TITLE_HEIGHT);
  entry.handle.position.set(width - FRAME_HANDLE_SIZE, height - FRAME_HANDLE_SIZE);
}

/** Shows a frame only while it overlaps the culled area. */
export function cullFrame(entry: FrameNode, culled: ViewRect | null): void {
  const { x, y } = entry.node;
  const { width, height } = entry.size;
  const on =
    culled !== null &&
    x <= culled.x + culled.width &&
    x + width >= culled.x &&
    y - FRAME_TITLE_HEIGHT <= culled.y + culled.height &&
    y + height >= culled.y;
  if (entry.node.visible !== on) entry.node.visible = on;
}

export function removeFrame(layers: BoardLayers, id: string): void {
  const entry = layers.frameNodes.get(id);
  if (!entry) return;
  layers.frameNodes.delete(id);
  layers.frames.removeChild(entry.node);
  entry.node.destroy({ children: true });
}

/** True when a box lies wholly inside a frame's body. */
export function insideFrame(
  frame: { x: number; y: number; width: number; height: number },
  box: { x: number; y: number; width: number; height: number },
): boolean {
  return box.x >= frame.x && box.y >= frame.y && box.x + box.width <= frame.x + frame.width && box.y + box.height <= frame.y + frame.height;
}

/** The colour of a connector arrow, dark enough to read over any sticky fill. */
export const CONNECTOR_COLOUR = "#3d4a63";
/** The length of an arrowhead side, in canvas pixels. */
export const ARROWHEAD_LENGTH = 14;
const ARROWHEAD_SPREAD = Math.PI / 7;

/** A box on the canvas: a sticky's place and drawn size. */
export type Box = { x: number; y: number; width: number; height: number };

/** A drawn connector: one Graphics with the line and its head, and the ends it last drew. */
export type ConnectorNode = {
  id: string;
  connector: Connector;
  line: Graphics;
  /** The ends the line last drew, or null until it draws on screen. */
  drawn: string | null;
};

export function createConnector(layers: BoardLayers, connector: Connector): ConnectorNode {
  const line = new Graphics();
  line.label = "connector";
  line.eventMode = "none";
  line.visible = false;
  layers.connectors.addChild(line);
  const entry: ConnectorNode = { id: connector.id, connector, line, drawn: null };
  layers.connectorNodes.set(connector.id, entry);
  for (const end of [connector.from, connector.to]) {
    let ids = layers.connectorsAt.get(end);
    if (!ids) layers.connectorsAt.set(end, (ids = new Set()));
    ids.add(connector.id);
  }
  return entry;
}

export function removeConnector(layers: BoardLayers, id: string): void {
  const entry = layers.connectorNodes.get(id);
  if (!entry) return;
  layers.connectorNodes.delete(id);
  for (const end of [entry.connector.from, entry.connector.to]) {
    const ids = layers.connectorsAt.get(end);
    ids?.delete(id);
    if (ids?.size === 0) layers.connectorsAt.delete(end);
  }
  layers.connectors.removeChild(entry.line);
  entry.line.destroy();
}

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

/**
 * Draws a connector from the edge of one box to the edge of the other, with a head at the far end. It
 * shows only while its span overlaps the culled area, and an arrow whose ends did not move keeps its path.
 */
export function drawConnector(entry: ConnectorNode, from: Box | undefined, to: Box | undefined, culled: ViewRect | null): void {
  if (!from || !to || culled === null) {
    if (entry.line.visible) entry.line.visible = false;
    return;
  }
  const centreTo = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
  const centreFrom = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const start = edgePoint(from, centreTo);
  const end = edgePoint(to, centreFrom);
  const on =
    Math.min(start.x, end.x) <= culled.x + culled.width &&
    Math.max(start.x, end.x) >= culled.x &&
    Math.min(start.y, end.y) <= culled.y + culled.height &&
    Math.max(start.y, end.y) >= culled.y;
  if (entry.line.visible !== on) entry.line.visible = on;
  if (!on) return;
  const key = `${start.x},${start.y},${end.x},${end.y}`;
  if (entry.drawn === key) return;
  entry.drawn = key;
  const angle = Math.atan2(end.y - start.y, end.x - start.x);
  const head = (turn: number) => ({
    x: end.x - ARROWHEAD_LENGTH * Math.cos(angle + turn),
    y: end.y - ARROWHEAD_LENGTH * Math.sin(angle + turn),
  });
  const left = head(ARROWHEAD_SPREAD);
  const right = head(-ARROWHEAD_SPREAD);
  entry.line
    .clear()
    .moveTo(start.x, start.y)
    .lineTo(end.x, end.y)
    .moveTo(left.x, left.y)
    .lineTo(end.x, end.y)
    .lineTo(right.x, right.y)
    .stroke({ width: 2, color: CONNECTOR_COLOUR, alpha: 0.9 });
}
