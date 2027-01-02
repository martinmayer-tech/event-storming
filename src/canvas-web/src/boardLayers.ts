/**
 * The board structure the scene draws around the stickies (ADR-0190): pivotal marks, lanes, frames, and
 * connectors. Each part draws only while it lies in the culled area, and draws again only when its own
 * data, its ends, or the culled area change, so an idle board costs nothing (ADR-0186).
 */
import {
  ROUTE_CORRIDOR,
  connectorArrow,
  connectorRoute,
  connectorStyle,
  headWings,
  type Connector,
  type ConnectorRoute,
  type Frame,
  type Lane,
} from "@event-storming/board-model";
import { Container, Graphics, Rectangle, Text, type FederatedPointerEvent } from "pixi.js";
import {
  ARROWHEAD_LENGTH,
  ARROWHEAD_SPREAD,
  CONNECTOR_ALPHA,
  CONNECTOR_COLOUR,
  CONNECTOR_WIDTH,
  FRAME_EDGE,
  FRAME_EDGE_ALPHA,
  FRAME_FILL,
  FRAME_FILL_ALPHA,
  FRAME_TITLE_ALPHA,
  FRAME_TITLE_HEIGHT,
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
  STRUCTURE_FONT_SIZE,
  edgePoint,
  type Box,
} from "@event-storming/board-model/image";
import { STICKY_TEXT_COLOUR } from "./stickyStyles";

// The scene and the image renderer share these values (ADR-0203). The tests read them from here.
export {
  ARROWHEAD_LENGTH,
  CONNECTOR_COLOUR,
  FRAME_FILL,
  FRAME_TITLE_HEIGHT,
  LANE_FILL,
  PIVOTAL_DASH,
  PIVOTAL_DASH_GAP,
  PIVOTAL_LINE_COLOUR,
  PIVOTAL_LINE_WIDTH,
  edgePoint,
  type Box,
};
import type { ViewRect } from "./viewport";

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
  pivot.line.stroke({ width: PIVOTAL_LINE_WIDTH / scale, color: PIVOTAL_LINE_COLOUR, alpha: PIVOTAL_LINE_ALPHA });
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

/** The side of a frame's resize handle, in canvas pixels. */
export const FRAME_HANDLE_SIZE = 16;
/** The lane handle size, in screen pixels at any zoom. */
const LANE_HANDLE_WIDTH = 40;
const LANE_HANDLE_HEIGHT = 10;

const STRUCTURE_NAME_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: STRUCTURE_FONT_SIZE,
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
  const tabBar = new Graphics().rect(0, 0, LANE_TAB_WIDTH, LANE_TAB_HEIGHT).fill({ color: "#ffffff", alpha: LANE_TAB_ALPHA }).stroke({ width: 1, color: LANE_FILL, alpha: LANE_EDGE_ALPHA });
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
    .stroke(entry.selected ? { width: 3, color: accent, alpha: 1 } : { width: 2, color: FRAME_EDGE, alpha: FRAME_EDGE_ALPHA });
  // The title bar runs the full width, so a crowded frame still leaves room to grab it.
  const titleWidth = width;
  entry.titleBar
    .clear()
    .rect(0, 0, titleWidth, FRAME_TITLE_HEIGHT)
    .fill({ color: entry.selected ? accent : FRAME_EDGE, alpha: entry.selected ? 0.18 : FRAME_TITLE_ALPHA });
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

/** A drawn connector: one Graphics with the line, its heads, and its label pill, the label text, and what it last drew. */
export type ConnectorNode = {
  id: string;
  connector: Connector;
  line: Graphics;
  /** The label text, made when the connector first draws a label (ADR-0243). */
  text: Text | null;
  /** What the line last drew, or null until it draws on screen. */
  drawn: string | null;
  /** The route the line last drew, for the hit test. */
  route: ConnectorRoute | null;
  /** The ends, look, and obstacle stamp the route last came from, so a pan routes nothing again. */
  input: string | null;
  /** The route stamp the elbow last routed with (ADR-0244). */
  stamp: number;
  selected: boolean;
};

/** The look of a connector label, as the board image draws it (ADR-0243). */
const CONNECTOR_LABEL_FONT_SIZE = 13;
const CONNECTOR_LABEL_PAD = 6;
/** The colour of a selected connector. */
export const CONNECTOR_SELECTED_COLOUR = "#1f6feb";

export function createConnector(layers: BoardLayers, connector: Connector): ConnectorNode {
  const line = new Graphics();
  line.label = "connector";
  line.eventMode = "none";
  line.visible = false;
  layers.connectors.addChild(line);
  const entry: ConnectorNode = { id: connector.id, connector, line, text: null, drawn: null, route: null, input: null, stamp: 0, selected: false };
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
  if (entry.text) {
    layers.connectors.removeChild(entry.text);
    entry.text.destroy();
  }
}

/** The box around a connector's two ends, grown by the corridor, where a moving box changes an elbow route. */
export function connectorReach(from: Box, to: Box): Box {
  const left = Math.min(from.x, to.x) - ROUTE_CORRIDOR;
  const top = Math.min(from.y, to.y) - ROUTE_CORRIDOR;
  return {
    x: left,
    y: top,
    width: Math.max(from.x + from.width, to.x + to.width) + ROUTE_CORRIDOR - left,
    height: Math.max(from.y + from.height, to.y + to.height) + ROUTE_CORRIDOR - top,
  };
}

/**
 * Draws a connector's route, heads, and label (ADR-0243, ADR-0244). It shows only while its route's box
 * meets the culled area, and a connector whose route and look did not change keeps its drawing. An elbow
 * reads `obstacles`, the other boxes of the board, only when it draws.
 */
export function drawConnector(
  entry: ConnectorNode,
  from: Box | undefined,
  to: Box | undefined,
  culled: ViewRect | null,
  obstacles: () => readonly Box[] = () => [],
  stamp = entry.stamp,
): void {
  entry.stamp = stamp;
  const hide = () => {
    if (entry.line.visible) entry.line.visible = false;
    if (entry.text?.visible) entry.text.visible = false;
  };
  if (!from || !to || culled === null) {
    hide();
    return;
  }
  const { connector } = entry;
  const elbow = connectorStyle(connector) === "elbow";
  const reach = elbow ? connectorReach(from, to) : null;
  const span = reach ?? {
    x: Math.min(from.x, to.x),
    y: Math.min(from.y, to.y),
    width: Math.max(from.x + from.width, to.x + to.width) - Math.min(from.x, to.x),
    height: Math.max(from.y + from.height, to.y + to.height) - Math.min(from.y, to.y),
  };
  const on =
    span.x <= culled.x + culled.width && span.x + span.width >= culled.x && span.y <= culled.y + culled.height && span.y + span.height >= culled.y;
  if (!on) {
    hide();
    return;
  }
  if (!entry.line.visible) entry.line.visible = true;
  if (entry.text && connector.label && !entry.text.visible) entry.text.visible = true;
  const input = `${from.x},${from.y},${from.width},${from.height}|${to.x},${to.y},${to.width},${to.height}|${connectorStyle(connector)}|${connectorArrow(connector)}|${connector.label ?? ""}|${entry.selected}|${elbow ? stamp : 0}`;
  if (entry.input === input && entry.route) return;
  entry.input = input;
  const route = connectorRoute(from, to, connector, elbow ? obstacles() : []);
  const key = `${route.curve}|${route.points.map((p) => `${p.x},${p.y}`).join(";")}|${connectorArrow(connector)}|${connector.label ?? ""}|${entry.selected}`;
  entry.route = route;
  if (entry.text && connector.label && !entry.text.visible) entry.text.visible = true;
  if (entry.drawn === key) return;
  entry.drawn = key;
  const colour = entry.selected ? CONNECTOR_SELECTED_COLOUR : CONNECTOR_COLOUR;
  const width = entry.selected ? CONNECTOR_WIDTH + 1.5 : CONNECTOR_WIDTH;
  const line = entry.line.clear();
  const [first, ...rest] = route.points;
  line.moveTo(first!.x, first!.y);
  if (route.curve) {
    const [c1, c2, end] = rest;
    line.bezierCurveTo(c1!.x, c1!.y, c2!.x, c2!.y, end!.x, end!.y);
  } else {
    for (const point of rest) line.lineTo(point.x, point.y);
  }
  for (const head of route.heads) {
    const [left, right] = headWings(head, ARROWHEAD_LENGTH, ARROWHEAD_SPREAD);
    line.moveTo(left.x, left.y).lineTo(head.at.x, head.at.y).lineTo(right.x, right.y);
  }
  line.stroke({ width, color: colour, alpha: CONNECTOR_ALPHA });
  if (!connector.label) {
    if (entry.text) entry.text.visible = false;
    return;
  }
  if (!entry.text) {
    entry.text = new Text({
      text: "",
      style: { fontFamily: "system-ui, sans-serif", fontSize: CONNECTOR_LABEL_FONT_SIZE, fill: CONNECTOR_COLOUR },
      resolution: 2,
    });
    entry.text.label = "connector-label";
    entry.text.anchor.set(0.5);
    entry.text.eventMode = "none";
    entry.line.parent?.addChild(entry.text);
  }
  if (entry.text.text !== connector.label) entry.text.text = connector.label;
  entry.text.position.set(route.label.x, route.label.y);
  entry.text.visible = true;
  const pillWidth = entry.text.width + CONNECTOR_LABEL_PAD * 2;
  const pillHeight = CONNECTOR_LABEL_FONT_SIZE + CONNECTOR_LABEL_PAD;
  line
    .roundRect(route.label.x - pillWidth / 2, route.label.y - pillHeight / 2, pillWidth, pillHeight, pillHeight / 2)
    .fill({ color: "#ffffff" })
    .stroke({ width: 1, color: colour, alpha: 0.35 });
}
