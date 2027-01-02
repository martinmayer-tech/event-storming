// Replaces the code that PixiJS builds from strings, which the page policy blocks (ADR-0155).
import "pixi.js/unsafe-eval";
import {
  connectorStyle,
  hasTag,
  isStickyKind,
  itemAt,
  routeDistance,
  type Connector,
  type Frame,
  type Item,
  type Lane,
  type Sticky,
  type StickyKind,
  hasRichMarks,
  plainText,
} from "@event-storming/board-model";
import {
  Application,
  CanvasSource,
  Container,
  Graphics,
  GraphicsContext,
  Mesh,
  MeshGeometry,
  Rectangle,
  RendererType,
  Sprite,
  Text,
  Texture,
  type FederatedPointerEvent,
} from "pixi.js";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { KIND_DRAG_TYPE } from "./boardDrag";
import { createItemLayer, type BoardImages, type ItemLayer } from "./itemLayer";
import { fitShortcut, unionRects } from "./boardExtent";
import { SNAP_DISTANCE, SNAP_GRID, boundsOf, snapOffset, type Guide, type SnapBox } from "./snapping";
import { listenForItemTools, type ItemController, type ItemToolState } from "./itemTools";
import { ItemEditor } from "./ItemEditor";
import {
  FRAME_TITLE_HEIGHT,
  createBoardLayers,
  connectorReach,
  createConnector,
  edgePoint,
  type ConnectorNode,
  createFrame,
  createLane,
  createPivot,
  cullFrame,
  drawConnector,
  drawFrame,
  drawLane,
  drawPivot,
  insideFrame,
  placeLaneTab,
  LANE_TAB_LEFT,
  laneTabLeft,
  removeConnector,
  removeFrame,
  removeLane,
  removePivot,
  type BoardLayers,
  type FrameNode,
  type StructurePresses,
} from "./boardLayers";
import { badgeKey, drawBadges, type StickyDecoration } from "./stickyBadges";
import { createDragHandler, type DragHandler, type DragPosition, type Point } from "./dragHandler";
import { applyTouchStep, createTouchGesture, type TouchGesture } from "./touchGesture";
import { isTouchOnly, sharesPointer, visibleCentre } from "./touchCursor";
import { cullArea, labelsVisible, needsCull, overlaps } from "./sceneCulling";
import { NO_SELECTION, idsInRect, rectBetween, selectionDiff } from "./selection";
import {
  buildShadowAtlas,
  createShadowCanvas,
  shadowKey,
  writeShadows,
  type PlacedShadow,
  type ShadowAtlas,
} from "./stickyShadow";
import {
  NOTE_MARKER_SIZE,
  SHADOW_STYLES,
  STICKY_TEXT_COLOUR,
  boundingBox,
  isPivotal,
  noteMarkerRect,
  textFrame,
  outlinePoints,
  styleForSticky,
  type StickyStyle,
} from "./stickyStyles";
import { fitText, lineHeightOf, type TextMeasure } from "./stickyText";
import { RICH_TAG_STYLES, taggedText } from "./richTextStyle";
import { createPresenceLayer, type LayerCursor, type PresenceLayer } from "./presenceLayer";
import { createVoiceIconLayer, type VoiceIconLayer } from "./voiceIconLayer";
import type { VoiceBoard } from "./voiceBoard";
import "./voice-icons.css";
import "./live.css";
import type { RemoteHold } from "./livePeers";
import { sceneMeasures } from "./boardImageExport";
import {
  DEFAULT_VIEWPORT,
  MAX_SCALE,
  MIN_SCALE,
  centreOn,
  fitRect,
  panBy,
  revealRect,
  screenToWorld,
  viewCentre,
  visibleRect,
  zoomAt,
  type ViewInsets,
  type ViewPoint,
  type ViewRect,
  type Viewport,
} from "./viewport";

export { labelArea } from "./stickyStyles";

/** The spacing of the board grid, in canvas pixels. `styles.css` holds its colours. */
const GRID_SPACING = 24;

/** Below this scale the grid dots crowd together, so the grid hides. */
const GRID_MIN_SCALE = 0.4;

/** The screen pixels that the floating chrome covers, which a fit keeps clear (ADR-0183). */
export const FIT_INSETS: ViewInsets = { top: 80, right: 32, bottom: 80, left: 112 };

/**
 * The view a board opens at and goes back to on reset: 100%, with the canvas origin just clear of the
 * top bar and the tool rail, so the first stickies never start under the chrome (ADR-0183).
 */
export const HOME_VIEWPORT: Viewport = { x: FIT_INSETS.left, y: FIT_INSETS.top, scale: 1 };

/** Outlines pale fills, such as the aggregate, against the light scene. */
const STICKY_OUTLINE = { width: 1, color: STICKY_TEXT_COLOUR, alpha: 0.35 };

/** The accent colour of the selected sticky's edge (ADR-0184). */
export const SELECTED_EDGE_COLOUR = "#2F5BD3";

/** The selected sticky's edge: 3 px inside its own outline, so the sticky keeps its size. */
const SELECTED_EDGE = { width: 3, color: SELECTED_EDGE_COLOUR, alpha: 1, alignment: 1 };

/** A drag shorter than this, in screen pixels, is a press: it draws no marquee and selects nothing (ADR-0189). */
export const MARQUEE_MIN_DRAG = 4;

/** The marquee fill's opacity over the board. Its edge is the selected accent at full strength. */
const MARQUEE_FILL_ALPHA = 0.08;

const KIND_LABEL_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 12,
  fontWeight: "700",
  fill: STICKY_TEXT_COLOUR,
} as const;

/** The text of the marker on a sticky with a technology note. */
export const NOTE_MARKER_LABEL = "T";

const NOTE_MARKER_FILL = "#ffffff";

const NOTE_MARKER_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 11,
  fontWeight: "700",
  fill: STICKY_TEXT_COLOUR,
} as const;

const STICKY_TEXT_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 14,
  fill: STICKY_TEXT_COLOUR,
  wordWrap: true,
  // A word wider than the room breaks, so no line runs past the edge (ADR-0199).
  breakWords: true,
  lineHeight: lineHeightOf(14),
} as const;

/** The width measures of the fit rule, one for plain text and one for a bold label (ADR-0199). The image export shares them (ADR-0203). */
function measureFor(bold: boolean): TextMeasure {
  const measures = sceneMeasures();
  return bold ? measures.bold : measures.plain;
}

/** The text size of a bare label, which reads as a heading on the board (ADR-0190). */
const LABEL_FONT_SIZE = 22;
const STICKY_FONT_SIZE = STICKY_TEXT_STYLE.fontSize;

/** The smallest lane height and frame side a resize leaves, as board-model requires. */
const MIN_STRUCTURE_SIZE = 40;

type StickySceneProps = {
  stickies: readonly Sticky[];
  /** Writes the end position of a drag. */
  onMove?: (id: string, position: Point) => void;
  /** Writes the end positions of a drag of many selected stickies, as one step (ADR-0189). */
  onMoveGroup?: (moves: DragPosition[]) => void;
  /** Gives the page the view controls once the scene runs, and null when it stops. */
  onViewReady?: (controls: SceneNavigation | null) => void;
  /** Reports the scale at the start and after each change. */
  onScaleChange?: (scale: number) => void;
  /**
   * Creates a sticky at a canvas point: a double-click on empty board, or a kind dropped from the tool rail.
   * Without it, as for a viewer, the board ignores both.
   */
  onCreateAt?: (point: ViewPoint, kind?: StickyKind) => void;
  /** Uploads files dropped on the board and places them at the drop point (ADR-0252). Without it a file drop does nothing. */
  onDropFiles?: (files: File[], point: ViewPoint) => void;
  /** The stored board images the item layer draws (ADR-0252). */
  boardImages?: BoardImages;
  /**
   * The selected stickies, which show the accent edge (ADR-0189). One selected sticky alone carries the
   * overlay.
   */
  selectedIds?: ReadonlySet<string>;
  /** The sticky whose text is open on the board. The scene hides its drawn text meanwhile. */
  editingId?: string | null;
  /**
   * Selects a sticky on a press, or clears the selection with null on a press of empty board.
   * Without it, as for a viewer, nothing selects.
   */
  onSelect?: (id: string | null) => void;
  /** Adds a sticky to the selection or takes it out: Shift with a press (ADR-0189). */
  onToggleSelect?: (id: string) => void;
  /** Adds the stickies a marquee touched to the selection (ADR-0189). */
  onSelectArea?: (ids: string[]) => void;
  /** Selects every sticky: Ctrl+A or Cmd+A on the Canvas view (ADR-0189). */
  onSelectAll?: () => void;
  /** Opens a sticky's text on the board: a double-click on it, or Enter with it selected. */
  onEdit?: (id: string) => void;
  /** Deletes the selection: the Delete or Backspace key on the Canvas view (ADR-0186, ADR-0189). */
  onDelete?: () => void;
  /** The edit menu, the text field, and the key hint, laid over the selected sticky. */
  overlay?: ReactNode;
  /** Takes the Canvas view region, so the page can give it focus back. */
  regionRef?: Ref<HTMLDivElement>;
  /** The swimlanes, top to bottom (ADR-0190). */
  lanes?: readonly Lane[];
  /** The frames, by creation time (ADR-0190). */
  frames?: readonly Frame[];
  /** The arrows between stickies (ADR-0190). */
  connectors?: readonly Connector[];
  /** Writes the new top of a lane after a drag of its tab. */
  onMoveLane?: (id: string, y: number) => void;
  /** Writes the new height of a lane after a drag of its handle. */
  onResizeLane?: (id: string, height: number) => void;
  /** Writes the new size of a frame after a drag of its handle. */
  onResizeFrame?: (id: string, size: { width: number; height: number }) => void;
  /** The workshop data each sticky's badges show, by sticky id (ADR-0191). */
  decorations?: ReadonlyMap<string, StickyDecoration>;
  /** Whether stickies show their author's name (ADR-0191, ADR-0197). */
  showAuthors?: boolean;
  /** The display name of each author subject. A missing name shows nothing, or "Agent" for an agent (ADR-0197). */
  authorNames?: ReadonlyMap<string, string>;
  /** Hears each finished view change, as follow-me needs for the narrator (ADR-0191). */
  onViewChange?: (view: Viewport) => void;
  /** The other people's cursors, which the scene draws without a React render (ADR-0209). */
  cursorSource?: CursorSource;
  /** The page's voice icons: the scene hands it the layer, and the layer reports the own icon's moves (ADR-0218). */
  voice?: Pick<VoiceBoard, "attach" | "onOwnMove" | "showOwn">;
  /** The stickies that other people hold, by lower-case id. The scene outlines them and refuses a drag of one. */
  holds?: ReadonlyMap<string, RemoteHold>;
  /** Hears the pointer over the board in board units, and null once it leaves (ADR-0209). */
  onPointer?: (point: Point | null) => void;
  /** Hears the stickies a drag holds when it starts, and null when it ends. */
  onDragChange?: (ids: string[] | null) => void;
  /** Hears a press on a sticky that another person holds, which starts no drag. */
  onHeldPress?: (id: string) => void;
  /** The board items, bottom to top (ADR-0240). */
  items?: readonly Item[];
  /** A tag the Find panel filters by. Every sticky and item without it dims (ADR-0250). */
  filterTag?: string | null;
  /** The draw tools and item presses (ADR-0242). Without it the items only draw, as for a viewer. */
  itemTools?: ItemController;
};

/** A feed of the other people's cursors, in board units (ADR-0209). */
export interface CursorSource {
  subscribe(listener: (cursors: readonly LayerCursor[]) => void): () => void;
}

/** The view controls that the scene gives to the page. */
export type SceneControls = {
  /** Moves the view by screen pixels, as a drag of empty canvas does. */
  panBy: (dx: number, dy: number) => void;
  /** Zooms by `factor` about the centre of the canvas area. */
  zoomBy: (factor: number) => void;
  /** Sets the view to HOME_VIEWPORT, at 100%. */
  reset: () => void;
};

/** The zoom controls plus the move to one sticky, which the pain points panel uses. */
export type SceneNavigation = SceneControls & {
  /** Centres the view on the centre of a drawn sticky at the current zoom. */
  centreOnSticky: (id: string) => void;
  /** Centres the view on a canvas point at the current zoom, as for a lane or a frame (ADR-0190). */
  centreOnPoint: (point: ViewPoint) => void;
  /** The canvas point at the centre of the canvas area, where chat sends from (ADR-0035). */
  viewCentre: () => { x: number; y: number };
  /** Shows every sticky, item, and frame in the area the chrome leaves clear, at 100% at most. On an empty board, it resets the view (ADR-0247). */
  fit: () => void;
  /** Shows the given stickies, items, and frames in the clear area, at 100% at most. Unknown ids count for nothing. */
  fitIds?: (ids: Iterable<string>) => void;
  /** Pans the least that brings a canvas rectangle into the area the chrome leaves clear (ADR-0186). */
  reveal: (rect: ViewRect) => void;
  /** Shows a whole canvas rectangle in the area the chrome leaves clear, at 100% at most (ADR-0195). */
  fitTo?: (rect: ViewRect) => void;
  /** Centres the view on a canvas point at a scale, as follow-me does for the narrator's view (ADR-0191). */
  showView?: (centre: ViewPoint, scale: number) => void;
  /** The canvas point at the centre and the scale, which follow-me sends. */
  currentView?: () => { x: number; y: number; scale: number };
  /** The canvas rectangle the board shows, which the image export's Current view draws (ADR-0203). */
  visibleArea?: () => ViewRect;
};

/**
 * The factor of the "+" key, equal to the "Zoom in" button step in CanvasPage.
 * Nine test files mock this module, so the page keeps its own copy.
 */
const ZOOM_KEY_STEP = 1.25;

/** The screen pixels that one arrow key pans the Canvas view. */
export const VIEW_PAN_STEP = 50;

/** The screen pixels that Shift with an arrow key pans the Canvas view. */
export const VIEW_PAN_STEP_LARGE = 200;

/**
 * Gives the pan of an arrow key on the Canvas view, or null for any other key.
 * ArrowRight shows the area to the right, so the view offset falls.
 */
export function viewKeyPan(
  key: string,
  shift: boolean,
): { dx: number; dy: number } | null {
  const step = shift ? VIEW_PAN_STEP_LARGE : VIEW_PAN_STEP;
  switch (key) {
    case "ArrowRight":
      return { dx: -step, dy: 0 };
    case "ArrowLeft":
      return { dx: step, dy: 0 };
    case "ArrowDown":
      return { dx: 0, dy: -step };
    case "ArrowUp":
      return { dx: 0, dy: step };
    default:
      return null;
  }
}

/**
 * Applies a key on the Canvas view to the controls.
 * Returns true when it handled the key, so the caller stops the page scroll.
 */
function applyViewKey(controls: SceneControls, event: ReactKeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) {
    return false;
  }
  const pan = viewKeyPan(event.key, event.shiftKey);
  if (pan) {
    controls.panBy(pan.dx, pan.dy);
    return true;
  }
  switch (event.key) {
    case "+":
    case "=":
      controls.zoomBy(ZOOM_KEY_STEP);
      return true;
    case "-":
      controls.zoomBy(1 / ZOOM_KEY_STEP);
      return true;
    case "0":
      controls.reset();
      return true;
    default:
      return false;
  }
}

/** The wheel zoom rate for each unit of deltaY. */
const WHEEL_ZOOM_RATE = 0.01;

/** The largest wheel delta used for zoom, so the factor stays finite. */
const MAX_WHEEL_DELTA = 500;

/** The render measure count at which the measures are cleared. */
const MAX_RENDER_MEASURES = 5000;

/** The opacity of a sticky or an item that a tag filter leaves out (ADR-0250). */
export const FILTER_DIM_ALPHA = 0.2;

/** The name of the frame timing measure that the performance suites read. */
const RENDER_MEASURE = "canvas-render";
const RENDER_MARK = "canvas-render-start";

/**
 * A sticky of the scene. Its container always exists, so the list order and the hit test hold, but
 * its shape, labels, and note marker exist only once it first shows on screen (ADR-0186).
 */
type StickyNode = {
  id: string;
  node: Container;
  /** The sticky as the scene last drew it. The same object means nothing changed. */
  sticky: Sticky;
  shape: Graphics | null;
  /** The kind name and the text. They exist once the sticky shows at a scale with labels. */
  labels: { kindLabel: Text; label: Text; source: string } | null;
  /** The "T" tag that marks a sticky with a technology note. It exists once a shown note needs it. */
  noteMarker: Container | null;
  /** The workshop badges of a sticky on screen, or null when it shows none (ADR-0191). */
  badges: Container | null;
  /** The badge key the badges last drew, so an unchanged sticky skips the redraw. */
  badgeKey: string;
  style: StickyStyle;
  /** The width and height of the shape box, kept for culling. */
  box: { width: number; height: number };
  /** Whether the shape shows the selected edge. */
  selected: boolean;
  /** Whether the shadow is the deeper one of a drag. */
  lifted: boolean;
};

/** A drag of a lane or a frame handle: where the pointer started and what it changes (ADR-0190). */
type StructureDrag = { kind: "lane-move" | "lane-resize" | "frame-resize"; id: string; pointer: Point; moved: boolean };

/** A marquee drag on empty board: where it started on screen and on the canvas (ADR-0189). */
type Marquee = { screen: Point; from: Point; to: Point };

/** A started PixiJS app with the layer, the nodes drawn on it, and the drag. */
type Scene = {
  app: Application;
  layer: Container;
  /**
   * The container under every sticky that holds the one shadow mesh (ADR-0184).
   * A shadow then never falls on another sticky.
   */
  shadowLayer: Container;
  /** The sticky nodes, in list order, above the shadows. */
  stickyLayer: Container;
  /** The pivotal lines, lanes, frames, and connectors around the stickies (ADR-0190). */
  board: BoardLayers;
  /** The layer behind the canvas whose CSS background draws the dot grid. A transform moves it (ADR-0186). */
  grid: HTMLElement;
  /** The element that holds the canvas. Overlay positions measure from it. */
  surface: HTMLElement;
  /** True once the scene changed since the last frame it drew. */
  dirty: boolean;
  nodes: Map<string, StickyNode>;
  /** The stickies on show after the last cull. Only these draw a shadow. */
  shown: Set<StickyNode>;
  /** The canvas area the last cull covered, or null before the first. */
  culled: ViewRect | null;
  drag: DragHandler;
  /** The view of this browser. It never enters the document. */
  view: Viewport;
  /** True when a pointer or wheel moved the view and the cull, grid, and labels wait for the next frame. */
  viewPending: boolean;
  /** The scale the grid size and the page last saw. */
  shownScale: number;
  /** Whether the text labels show at the current scale. */
  labelsOn: boolean;
  onScaleChange: (scale: number) => void;
  /** False when the page passes no move handler, as for a viewer. */
  canMove: () => boolean;
  /** Selects a sticky, or clears the selection with null. It does nothing for a viewer. */
  select: (id: string | null) => void;
  /** Adds a sticky to the selection or takes it out. */
  toggle: (id: string) => void;
  /** Adds the stickies a marquee touched to the selection. */
  selectArea: (ids: string[]) => void;
  /** False for a viewer, whose left drag on empty board pans and never draws a marquee. */
  canSelect: () => boolean;
  /** The rectangle of a marquee drag, drawn above the stickies and hidden at rest. */
  marqueeShape: Graphics;
  /** The running marquee, or null. */
  marquee: Marquee | null;
  /** The touch pointers on the board. From the second finger until every finger lifts, they pan and zoom (ADR-0236). */
  touch: TouchGesture;
  /** The grabbed sticky of a group drag, which a press with no move selects alone. */
  groupPress: string | null;
  /** A running drag of a lane tab, a lane handle, or a frame handle (ADR-0190), or null. */
  structureDrag: StructureDrag | null;
  /** The screen distance from the view's left edge to each lane tab, right of the tool rail (ADR-0199). */
  tabLeft: number;
  /** The presses that start a structure drag or a frame drag. */
  presses: StructurePresses;
  /** Writes the end of a structure drag. */
  structure: {
    moveLane: (id: string, y: number) => void;
    resizeLane: (id: string, height: number) => void;
    resizeFrame: (id: string, size: { width: number; height: number }) => void;
  };
  /** True once the running drag moved. */
  dragMoved: boolean;
  /** Every shadow on show, drawn from one atlas. Null where the browser has no 2D canvas. */
  shadows: SceneShadows | null;
  /** True once a sticky moved, culled, or changed kind or drag state since the shadows were written. */
  shadowsDirty: boolean;
  /** The selected stickies and the one whose text is open, as the page last gave them. */
  selectedIds: ReadonlySet<string>;
  /** The one selected sticky that carries the overlay, or null for none or many. */
  selectedId: string | null;
  editingId: string | null;
  /** True when the overlay must follow a move at the next frame. */
  frameDue: boolean;
  /** Tells the overlay that the view or a dragged sticky moved. */
  onFrame: () => void;
  /** The workshop data each sticky's badges show (ADR-0191). */
  decorations: ReadonlyMap<string, StickyDecoration>;
  /** Whether stickies show their author's name. */
  showAuthors: boolean;
  /** The display name of each author subject, for the names on the stickies (ADR-0197). */
  authorNames: ReadonlyMap<string, string>;
  /** Hears each finished view change, for follow-me (ADR-0191). */
  onViewChange: (view: Viewport) => void;
  /** The cursors and outlines of other people over the board, or null where the page has no DOM layer. */
  live: PresenceLayer | null;
  /** The voice icons above the stickies (ADR-0218), or null before the scene starts them. */
  voice: VoiceIconLayer | null;
  /** The stickies that other people hold, by lower-case id (ADR-0209). */
  holds: ReadonlyMap<string, RemoteHold>;
  /** The sticky ids the running drag holds, with the place each started. */
  dragOrigins: Map<string, Point> | null;
  onDragChange: (ids: string[] | null) => void;
  onHeldPress: (id: string) => void;
  /** The board items above the stickies (ADR-0240). */
  items: ItemLayer;
  /** True while an item's text editor is open, so it follows the view once a frame. */
  itemEditing: boolean;
  /** The snap guides of a running drag, above the items (ADR-0245). */
  guides: Graphics;
  /** The connector in progress of the connector tool (ADR-0243). */
  liveLine: Graphics;
  /** Grows each time a box moves, so an elbow near it routes again (ADR-0244). */
  routeStamp: number;
  /** Whether grid snapping is on. */
  snapGrid: () => boolean;
  /** The items bottom to top, as the page last gave them. */
  itemList: readonly Item[];
};

// The note marker geometry lives with the sticky styles in board-model (ADR-0203).
export { noteMarkerRect };

/**
 * The shared path of each kind's shape, plain or with the selected edge, and of the note tag.
 * Every sticky of a kind draws the same geometry, so PixiJS builds it once per kind (ADR-0186).
 */
const shapeContexts = new Map<string, GraphicsContext>();

function shapeContext(style: StickyStyle, selected: boolean): GraphicsContext {
  const key = `${style.name}|${selected ? "selected" : "plain"}`;
  let context = shapeContexts.get(key);
  if (!context) {
    // A bare label draws no card: its box shows only as the selected edge (ADR-0190).
    const fill = style.bare ? { color: style.fill, alpha: 0 } : style.fill;
    // A style with its own edge colour draws it at full alpha, as the aggregate's teal (ADR-0205).
    const outline = style.edge ? { width: 1, color: style.edge, alpha: 1 } : STICKY_OUTLINE;
    const plain = style.bare ? { ...STICKY_OUTLINE, alpha: 0 } : outline;
    context = new GraphicsContext()
      .poly(outlinePoints(style))
      .fill(fill)
      .stroke(selected ? SELECTED_EDGE : plain);
    shapeContexts.set(key, context);
  }
  return context;
}

function noteTagContext(): GraphicsContext {
  let context = shapeContexts.get("note-tag");
  if (!context) {
    context = new GraphicsContext()
      .rect(0, 0, NOTE_MARKER_SIZE, NOTE_MARKER_SIZE)
      .fill(NOTE_MARKER_FILL)
      .stroke(STICKY_OUTLINE);
    shapeContexts.set("note-tag", context);
  }
  return context;
}

/** Draws the "T" tag. Its text is fixed, so a note never reaches the scene. */
function createNoteMarker(): Container {
  const marker = new Container();
  const tag = new Graphics(noteTagContext());
  const letter = new Text({ text: NOTE_MARKER_LABEL, style: NOTE_MARKER_STYLE });
  letter.anchor.set(0.5);
  letter.position.set(NOTE_MARKER_SIZE / 2, NOTE_MARKER_SIZE / 2);
  marker.addChild(tag, letter);
  return marker;
}

/**
 * How the shadows draw. With WebGL or WebGPU, every shadow on show is one mesh of the atlas, so a pan
 * or a cull changes its points and never the objects the render group draws. The canvas renderer
 * draws no mesh, so there each shadow is a sprite of its part of the atlas.
 */
type SceneShadows =
  | { kind: "mesh"; atlas: ShadowAtlas; mesh: Mesh; geometry: MeshGeometry; last: PlacedShadow[] }
  | {
      kind: "sprites";
      atlas: ShadowAtlas;
      layer: Container;
      frames: Map<string, Texture>;
      sprites: Map<string, Sprite>;
    };

/**
 * Paints the atlas of every kind's shadow once and sets up what draws it.
 * Every sticky shares the atlas texture, and the board draws no filter and no blur (ADR-0184).
 */
function startShadows(layer: Container, renderer: { type: number }): SceneShadows | null {
  const atlas = buildShadowAtlas(SHADOW_STYLES, createShadowCanvas);
  if (!atlas) return null;
  const source = new CanvasSource({ resource: atlas.canvas as unknown as HTMLCanvasElement });
  const texture = new Texture({ source });
  if (renderer.type === RendererType.CANVAS) {
    const frames = new Map<string, Texture>();
    for (const [key, slot] of atlas.slots) {
      const frame = new Rectangle(slot.left, slot.top, slot.layout.width, slot.layout.height);
      frames.set(key, new Texture({ source, frame }));
    }
    return { kind: "sprites", atlas, layer, frames, sprites: new Map() };
  }
  const geometry = new MeshGeometry(writeShadows(atlas, []));
  // The mesh grows past the batch limit, so it draws on its own with its points on the GPU.
  geometry.batchMode = "no-batch";
  const mesh = new Mesh({ geometry, texture });
  mesh.visible = false;
  layer.addChild(mesh);
  return { kind: "mesh", atlas, mesh, geometry, last: [] };
}

/**
 * Writes the shadow of every sticky on show, before a frame draws.
 * Below the label scale a shadow spans a pixel or two, so the shadows hide with the labels.
 */
function writeSceneShadows(scene: Scene): void {
  const { shadows } = scene;
  if (!scene.shadowsDirty || !shadows) return;
  scene.shadowsDirty = false;
  const placed: Array<PlacedShadow & { id: string }> = [];
  if (scene.labelsOn) {
    for (const entry of scene.shown) {
      if (entry.style.bare) continue;
      placed.push({ id: entry.id, key: shadowKey(entry.style, entry.lifted), x: entry.node.x, y: entry.node.y });
    }
  }
  if (shadows.kind === "sprites") {
    writeShadowSprites(scene, shadows, placed);
    return;
  }
  const { mesh, geometry, atlas } = shadows;
  // A pan moves the layer, not the stickies, so most frames find the same shadows and upload nothing.
  if (samePlaces(shadows.last, placed)) return;
  shadows.last = placed;
  const shown = placed.length > 0;
  if (shown) {
    const next = writeShadows(atlas, placed);
    geometry.positions = next.positions;
    geometry.uvs = next.uvs;
    geometry.indices = next.indices;
  }
  // A change of visibility rebuilds the render group, so it changes only when the count crosses zero.
  if (mesh.visible !== shown) mesh.visible = shown;
}

/** Whether two lists place the same shadows at the same points. */
function samePlaces(before: readonly PlacedShadow[], after: readonly PlacedShadow[]): boolean {
  if (before.length !== after.length) return false;
  return before.every((place, index) => {
    const next = after[index];
    return next !== undefined && place.key === next.key && place.x === next.x && place.y === next.y;
  });
}

/** Shows a sprite for each shadow on show, for the canvas renderer, and hides or drops the rest. */
function writeShadowSprites(
  scene: Scene,
  shadows: Extract<SceneShadows, { kind: "sprites" }>,
  placed: ReadonlyArray<PlacedShadow & { id: string }>,
): void {
  const { atlas, frames, sprites, layer } = shadows;
  const shown = new Set<string>();
  for (const { id, key, x, y } of placed) {
    const slot = atlas.slots.get(key);
    const frame = frames.get(key);
    if (!slot || !frame) continue;
    let sprite = sprites.get(id);
    if (!sprite) {
      sprite = new Sprite(frame);
      sprites.set(id, sprite);
      layer.addChild(sprite);
    }
    sprite.texture = frame;
    sprite.position.set(x + slot.layout.x, y + slot.layout.y);
    sprite.visible = true;
    shown.add(id);
  }
  for (const [id, sprite] of sprites) {
    if (!scene.nodes.has(id)) {
      sprites.delete(id);
      sprite.destroy();
    } else if (!shown.has(id)) {
      sprite.visible = false;
    }
  }
}

/** Marks the shadows for a rewrite before the next frame. */
function placeShadow(scene: Scene): void {
  scene.shadowsDirty = true;
}

/** Gives the shape the outline path with the thin edge, or the accent edge when the sticky is selected. */
function drawShape(entry: StickyNode): void {
  if (entry.shape) entry.shape.context = shapeContext(entry.style, entry.selected);
}

/**
 * Places a label at a point of the shape's own frame. A turned shape turns the point and the label
 * with it, so a diagonal sticky's text runs along its sides (ADR-0199).
 */
function placeInShape(target: Container, x: number, y: number, style: StickyStyle, box: { width: number; height: number }): void {
  if (style.rotation === 0) {
    target.position.set(x, y);
    if (target.angle !== 0) target.angle = 0;
    return;
  }
  const radians = (style.rotation * Math.PI) / 180;
  const dx = x - style.width / 2;
  const dy = y - style.height / 2;
  target.position.set(box.width / 2 + dx * Math.cos(radians) - dy * Math.sin(radians), box.height / 2 + dx * Math.sin(radians) + dy * Math.cos(radians));
  target.angle = style.rotation;
}

/** Draws the sticky's text fitted to its frame: wrapped, shrunk, and clipped with an ellipsis (ADR-0199). */
function fitLabel(entry: StickyNode): void {
  const { labels, style, sticky } = entry;
  if (!labels) return;
  const frame = textFrame(style);
  const base = style.bare ? LABEL_FONT_SIZE : STICKY_FONT_SIZE;
  // The fit reads the plain words. Marked text draws its styles only while it fits at the full size (ADR-0251).
  const plain = hasRichMarks(sticky.text) ? plainText(sticky.text) : sticky.text;
  const fitted = fitText(plain, frame, base, measureFor(style.bare === true));
  labels.source = `${style.name}|${sticky.text}`;
  const tagged = plain !== sticky.text && fitted.fontSize === base ? taggedText(sticky.text) : null;
  // Without tag styles, PixiJS draws every character as typed.
  const shown = tagged && tagged.rich ? tagged.value : fitted.text;
  labels.label.style.tagStyles = tagged && tagged.rich ? RICH_TAG_STYLES : undefined;
  if (labels.label.text !== shown) labels.label.text = shown;
  labels.label.style.fontSize = fitted.fontSize;
  labels.label.style.lineHeight = lineHeightOf(fitted.fontSize);
}

/** Places the shape and the labels for the sticky's kind. It runs on first show and on a kind change. */
function placeParts(entry: StickyNode): void {
  const { style, box, shape, labels, noteMarker } = entry;
  if (shape) {
    drawShape(entry);
    shape.pivot.set(style.width / 2, style.height / 2);
    shape.position.set(box.width / 2, box.height / 2);
    shape.angle = style.rotation;
  }
  const frame = textFrame(style);
  if (labels) {
    labels.kindLabel.text = style.name;
    placeInShape(labels.kindLabel, frame.x, frame.y, style, box);
    // A bare label has no kind line, so its text starts at the top in a larger size.
    placeInShape(labels.label, frame.x, frame.textTop, style, box);
    labels.label.style.fontWeight = style.bare ? "700" : "400";
    labels.label.style.wordWrapWidth = frame.width;
    fitLabel(entry);
  }
  if (noteMarker) {
    if (style.rotation === 0) {
      const marker = noteMarkerRect(style);
      noteMarker.position.set(marker.x, marker.y);
    } else {
      // A turned sticky turns its tag too, into the top corner of its kind line.
      placeInShape(noteMarker, frame.x + frame.width - NOTE_MARKER_SIZE, frame.y, style, box);
    }
  }
}

/** Sets the kind of a sticky: its box, its hit area, and where its parts sit. */
function applyStyle(scene: Scene, entry: StickyNode, style: StickyStyle): void {
  entry.style = style;
  entry.box = boundingBox(style);
  entry.node.hitArea = new Rectangle(0, 0, entry.box.width, entry.box.height);
  placeParts(entry);
  placeShadow(scene);
}

/**
 * Makes the parts that a shown sticky needs and has not got: the shape on first show, and the labels
 * and note marker once the scale shows labels. A sticky that never shows makes none of them.
 */
function ensureParts(scene: Scene, entry: StickyNode): void {
  const { node, sticky } = entry;
  let added = false;
  if (!entry.shape) {
    entry.shape = new Graphics(shapeContext(entry.style, entry.selected));
    node.addChildAt(entry.shape, 0);
    added = true;
  }
  if (scene.labelsOn && !entry.labels) {
    entry.labels = {
      kindLabel: new Text({ text: entry.style.name, style: KIND_LABEL_STYLE }),
      label: new Text({ text: sticky.text, style: STICKY_TEXT_STYLE }),
      source: "",
    };
    node.addChild(entry.labels.kindLabel, entry.labels.label);
    added = true;
  }
  if (scene.labelsOn && sticky.note !== undefined && !entry.noteMarker) {
    entry.noteMarker = createNoteMarker();
    node.addChild(entry.noteMarker);
    added = true;
  }
  if (added) placeParts(entry);
  showLabels(scene, entry);
  syncBadges(scene, entry);
}

/**
 * Draws the workshop badges of a sticky on screen again when its badge key changed (ADR-0191). A sticky
 * off screen keeps its old key, so it draws once it shows.
 */
function syncBadges(scene: Scene, entry: StickyNode): void {
  const decoration = scene.decorations.get(entry.id);
  const authorName = shownAuthorName(scene, entry.sticky);
  const key = badgeKey(entry.sticky, decoration, authorName);
  if (key === entry.badgeKey) return;
  entry.badgeKey = key;
  if (key === "") {
    entry.badges?.destroy({ children: true });
    entry.badges = null;
  } else {
    if (!entry.badges) {
      entry.badges = new Container();
      entry.badges.label = "badges";
      entry.node.addChild(entry.badges);
    } else {
      for (const child of entry.badges.removeChildren()) child.destroy({ children: true });
    }
    drawBadges(entry.badges, entry.sticky, entry.style, entry.box, decoration, authorName);
    showAuthorName(scene, entry);
  }
  requestRender(scene);
}

/** The prefix of an agent author subject (ADR-0194). */
const AGENT_AUTHOR = "agent:";

/**
 * The name a sticky shows for its author, or null (ADR-0197). A person's name comes from the people
 * list. An agent shows its token name when the page knows it, and "Agent" when it does not.
 */
function shownAuthorName(scene: Scene, sticky: Sticky): string | null {
  if (!scene.showAuthors || sticky.author === undefined) return null;
  const named = scene.authorNames.get(sticky.author);
  if (named !== undefined && named.trim() !== "") return named;
  return sticky.author.startsWith(AGENT_AUTHOR) ? "Agent" : null;
}

/** Hides the author's name below the label scale, where nobody can read it. A zoom never draws it anew. */
function showAuthorName(scene: Scene, entry: StickyNode): void {
  const name = entry.badges?.children.find((child) => child.label === "author-name");
  if (name) name.visible = scene.labelsOn;
}

/** Draws the badges of each sticky on screen again after the workshop data changed. */
function syncAllBadges(scene: Scene): void {
  for (const entry of scene.shown) syncBadges(scene, entry);
}

/** Shows the labels at a scale with labels, hides the text under edit, and shows the marker of a note. */
function showLabels(scene: Scene, entry: StickyNode): void {
  const on = scene.labelsOn;
  if (entry.labels) {
    entry.labels.kindLabel.visible = on && !entry.style.bare;
    entry.labels.label.visible = on && entry.id !== scene.editingId;
  }
  if (entry.noteMarker) entry.noteMarker.visible = on && entry.sticky.note !== undefined;
  showAuthorName(scene, entry);
}

/** Shows or hides one sticky by the culled area, and makes its parts on first show. */
function cullEntry(scene: Scene, entry: StickyNode): void {
  const { node, box } = entry;
  const on = scene.culled !== null && overlaps({ x: node.x, y: node.y, width: box.width, height: box.height }, scene.culled);
  if (on) ensureParts(scene, entry);
  // A change of visibility rebuilds the render group, so the scene sets it only when it changes.
  if (node.visible !== on) node.visible = on;
  const before = scene.shown.has(entry);
  if (on && !before) scene.shown.add(entry);
  else if (!on && before) scene.shown.delete(entry);
  placeShadow(scene);
}

function drawSticky(sticky: Sticky, scene: Scene): StickyNode {
  const { stickyLayer: layer, drag } = scene;
  const node = new Container({ x: sticky.x, y: sticky.y, eventMode: "static", cursor: "grab" });
  // The box is the hit area, so a press tests one rectangle and never the parts inside (ADR-0186).
  node.interactiveChildren = false;
  node.visible = false;
  const entry: StickyNode = {
    id: sticky.id,
    node,
    sticky,
    shape: null,
    labels: null,
    noteMarker: null,
    badges: null,
    badgeKey: "",
    style: styleForSticky(sticky),
    box: { width: 0, height: 0 },
    selected: scene.selectedIds.has(sticky.id),
    lifted: false,
  };
  applyStyle(scene, entry, entry.style);
  node.on("pointerdown", (event: FederatedPointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    // A finger during a two-finger gesture pans and zooms with the others, and presses no sticky (ADR-0236).
    if (scene.touch.active()) {
      event.stopPropagation();
      return;
    }
    // A viewer cannot move stickies, so the stage pans instead.
    if (!scene.canMove()) {
      return;
    }
    // The stage pans on pointer down, so a sticky keeps the event.
    event.stopPropagation();
    // Shift with a press adds the sticky to the selection or takes it out, and starts no drag (ADR-0189).
    if (event.shiftKey) {
      scene.toggle(entry.id);
      return;
    }
    // A press on one sticky of a group drags the whole group. Any other press selects the sticky alone.
    const group = scene.selectedIds.size > 1 && scene.selectedIds.has(entry.id);
    if (!group) scene.select(entry.id);
    const others = group ? groupMembers(scene, entry.id) : [];
    // Another person holds the sticky, or one of the group: the press selects and starts no drag (ADR-0209).
    const held = [entry.id, ...others.map((member) => member.id)].find((id) => isHeld(scene, id));
    if (held !== undefined) {
      scene.onHeldPress(held);
      return;
    }
    drag.start(entry.id, { x: node.x, y: node.y }, layer.toLocal(event.global), others);
    beginHold(scene, entry.id, { x: node.x, y: node.y }, others);
    scene.groupPress = group ? entry.id : null;
    scene.dragMoved = false;
    node.cursor = "grabbing";
    liftDragged(scene, true);
    requestRender(scene);
  });
  return entry;
}

const NO_LANES: readonly Lane[] = [];
const NO_HOLDS: ReadonlyMap<string, RemoteHold> = new Map();

/** True when the person asks for reduced motion, read at each move so a change applies at once. */
function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
const NO_DECORATIONS: ReadonlyMap<string, StickyDecoration> = new Map();
const NO_NAMES: ReadonlyMap<string, string> = new Map();
const NO_CONNECTORS: readonly Connector[] = [];
const NO_FRAMES: readonly Frame[] = [];
const NO_ITEMS: readonly Item[] = [];
const noSubscribe = () => () => undefined;
const noItemState = (): ItemToolState | null => null;

/**
 * The other members of a drag, at their drawn positions: the selected stickies and frames, and every
 * sticky and frame inside a dragged frame (ADR-0189, ADR-0190). Each frame reads its contents now, so
 * no stored list can go stale.
 */
function groupMembers(scene: Scene, grabbed: string, ids: Iterable<string> = scene.selectedIds): Array<{ id: string; origin: Point }> {
  const members = new Map<string, Point>();
  const frames: FrameNode[] = [];
  const add = (id: string) => {
    if (members.has(id)) return;
    const sticky = scene.nodes.get(id);
    if (sticky) {
      members.set(id, { x: sticky.node.x, y: sticky.node.y });
      return;
    }
    const frame = scene.board.frameNodes.get(id);
    if (frame) {
      members.set(id, { x: frame.node.x, y: frame.node.y });
      frames.push(frame);
    }
  };
  for (const id of ids) add(id);
  add(grabbed);
  for (let index = 0; index < frames.length; index += 1) {
    const frame = frames[index]!;
    const area = { x: frame.node.x, y: frame.node.y, ...frame.size };
    for (const entry of scene.nodes.values()) {
      if (insideFrame(area, { x: entry.node.x, y: entry.node.y, ...entry.box })) add(entry.id);
    }
    for (const other of scene.board.frameNodes.values()) {
      if (other !== frame && insideFrame(area, { x: other.node.x, y: other.node.y, ...other.size })) add(other.id);
    }
  }
  members.delete(grabbed);
  return Array.from(members, ([id, origin]) => ({ id, origin }));
}

/** Gives every sticky of the running drag the deeper shadow, or the resting one. */
function liftDragged(scene: Scene, lifted: boolean): void {
  const active = scene.drag.activeId();
  if (active === null) return;
  const ids = scene.groupPress === null ? [active] : [active, ...scene.selectedIds];
  for (const id of ids) {
    const entry = scene.nodes.get(id);
    if (entry && scene.drag.isDragged(id)) entry.lifted = lifted;
  }
  placeShadow(scene);
}

/**
 * Moves the selected edge and the hidden text from the stickies that had them to the ones that have them now.
 * Only the stickies that joined or left the selection change, so a selection costs the same on any canvas
 * size, and the scene never redraws every sticky for it (ADR-0189).
 */
function markStickies(scene: Scene, selectedIds: ReadonlySet<string>, editingId: string | null): void {
  if (selectedIds === scene.selectedIds && editingId === scene.editingId) return;
  const touched: Set<string | null> = selectionDiff(scene.selectedIds, selectedIds);
  touched.add(scene.editingId);
  touched.add(editingId);
  scene.selectedIds = selectedIds;
  scene.selectedId = selectedIds.size === 1 ? (selectedIds.values().next().value ?? null) : null;
  scene.editingId = editingId;
  for (const id of touched) {
    const frame = id === null ? undefined : scene.board.frameNodes.get(id);
    if (frame) {
      frame.selected = selectedIds.has(frame.id);
      drawFrame(frame, SELECTED_EDGE_COLOUR);
      continue;
    }
    const entry = id === null ? undefined : scene.nodes.get(id);
    if (!entry) continue;
    const selected = selectedIds.has(entry.id);
    if (entry.selected !== selected) {
      entry.selected = selected;
      drawShape(entry);
    }
    showLabels(scene, entry);
  }
  requestRender(scene);
}

/** Updates a drawn sticky to a new version of it. A sticky under drag keeps its local position. */
function updateSticky(scene: Scene, entry: StickyNode, sticky: Sticky, dragged: boolean): void {
  const before = entry.sticky;
  entry.sticky = sticky;
  if (!dragged && (before.x !== sticky.x || before.y !== sticky.y)) {
    entry.node.position.set(sticky.x, sticky.y);
  }
  const style = styleForSticky(sticky);
  if (entry.style !== style) applyStyle(scene, entry, style);
  if (entry.labels && entry.labels.source !== `${style.name}|${sticky.text}`) fitLabel(entry);
  if (entry.node.visible) ensureParts(scene, entry);
  else showLabels(scene, entry);
  cullEntry(scene, entry);
}

/**
 * Adds, updates and removes nodes so the layer matches the stickies. A sticky whose object is the one
 * the scene drew last is unchanged (ADR-0186), so a remote edit of one sticky updates that node alone.
 */
function syncScene(scene: Scene, stickies: readonly Sticky[]): void {
  const { stickyLayer: layer, nodes, drag } = scene;
  if (!scene.culled) cullScene(scene, true);
  let changed = false;
  let pivotal = 0;
  stickies.forEach((sticky, index) => {
    let entry = nodes.get(sticky.id);
    if (isPivotal(sticky)) pivotal += 1;
    if (!entry) {
      entry = drawSticky(sticky, scene);
      nodes.set(sticky.id, entry);
      cullEntry(scene, entry);
      syncPivot(scene, entry);
      redrawConnectorsAt(scene, sticky.id);
      changed = true;
    } else if (entry.sticky !== sticky) {
      updateSticky(scene, entry, sticky, drag.isDragged(sticky.id));
      syncPivot(scene, entry);
      redrawConnectorsAt(scene, sticky.id);
      changed = true;
    }
    // Keep draw order equal to list order. A move in PixiJS walks the children, so an unmoved node stays.
    if (layer.children[index] !== entry.node) layer.addChildAt(entry.node, index);
  });
  if (nodes.size > stickies.length) {
    const seen = new Set(stickies.map((sticky) => sticky.id));
    for (const [id, entry] of nodes) {
      if (seen.has(id)) continue;
      nodes.delete(id);
      scene.shown.delete(entry);
      removePivot(scene.board, id);
      entry.node.destroy({ children: true });
      redrawConnectorsAt(scene, id);
      placeShadow(scene);
      changed = true;
    }
  }
  // A pivotal event that left the list, or stopped being pivotal elsewhere, takes its line with it.
  if (scene.board.pivotNodes.size > pivotal) {
    for (const id of [...scene.board.pivotNodes.keys()]) {
      const entry = nodes.get(id);
      if (!entry || !isPivotal(entry.sticky)) removePivot(scene.board, id);
    }
  }
  if (!changed) return;
  requestRender(scene);
  scene.onFrame();
}

/** The drawn box of a sticky, or undefined when the scene holds no such sticky. */
function boxOf(scene: Scene, id: string): { x: number; y: number; width: number; height: number } | undefined {
  const entry = scene.nodes.get(id);
  if (entry) return { x: entry.node.x, y: entry.node.y, ...entry.box };
  // A connector end may name an item (ADR-0243).
  return scene.items.boxOf(id);
}

/** The boxes an elbow goes around: every sticky, and every item but strokes (ADR-0244). */
function obstacleBoxes(scene: Scene): SnapBox[] {
  const boxes: SnapBox[] = [];
  for (const entry of scene.nodes.values()) boxes.push(stickyBox(entry));
  for (const item of scene.itemList) {
    if (item.type === "stroke") continue;
    const box = scene.items.boxOf(item.id);
    if (box) boxes.push(box);
  }
  return boxes;
}

/** Draws one connector between its ends as they show now. */
function drawConnectorNode(scene: Scene, entry: ConnectorNode, stamp?: number): void {
  drawConnector(entry, boxOf(scene, entry.connector.from), boxOf(scene, entry.connector.to), scene.culled, () => obstacleBoxes(scene), stamp ?? entry.stamp);
}

/**
 * Routes again each elbow whose reach meets a box that moved (ADR-0244). The other connectors keep
 * their drawing.
 */
function rerouteNear(scene: Scene, moved: SnapBox): void {
  let stamp: number | null = null;
  for (const entry of scene.board.connectorNodes.values()) {
    if (connectorStyle(entry.connector) !== "elbow") continue;
    const from = boxOf(scene, entry.connector.from);
    const to = boxOf(scene, entry.connector.to);
    if (!from || !to || !overlaps(connectorReach(from, to), moved)) continue;
    stamp ??= ++scene.routeStamp;
    drawConnectorNode(scene, entry, stamp);
  }
}

/** Draws the arrows at one sticky again after it moved or changed size. */
function redrawConnectorsAt(scene: Scene, stickyId: string): void {
  const ids = scene.board.connectorsAt.get(stickyId);
  if (!ids) return;
  for (const id of ids) {
    const entry = scene.board.connectorNodes.get(id);
    if (entry) drawConnectorNode(scene, entry);
  }
}

/** The box of a frame in a drag, with its title bar left out. */
function frameBoxOf(scene: Scene, id: string): SnapBox | undefined {
  const frame = scene.board.frameNodes.get(id);
  return frame ? { x: frame.node.x, y: frame.node.y, ...frame.size } : undefined;
}

/** The colour of a snap guide (ADR-0245). */
const GUIDE_COLOUR = "#e0338a";

/** Draws the snap guides one screen pixel wide, or hides them for none. */
function drawGuides(scene: Scene, guides: readonly Guide[]): void {
  const shape = scene.guides.clear();
  if (guides.length === 0) {
    if (shape.visible) {
      shape.visible = false;
      requestRender(scene);
    }
    return;
  }
  for (const guide of guides) {
    if (guide.axis === "x") shape.moveTo(guide.at, guide.from).lineTo(guide.at, guide.to);
    else shape.moveTo(guide.from, guide.at).lineTo(guide.to, guide.at);
  }
  shape.stroke({ width: 1 / scene.view.scale, color: GUIDE_COLOUR, alpha: 1 });
  shape.visible = true;
  requestRender(scene);
}

function hideGuides(scene: Scene): void {
  drawGuides(scene, []);
}

/**
 * Snaps a moving box to the stickies and items that show, other than the moving ones, and draws the
 * guides (ADR-0245). `free` skips the snap.
 */
function snapMoving(scene: Scene, moving: ReadonlySet<string>, box: SnapBox, offset: { dx: number; dy: number }, free: boolean) {
  if (free) {
    hideGuides(scene);
    return { ...offset, guides: [] };
  }
  const area = scene.culled;
  const targets: SnapBox[] = [];
  for (const entry of scene.shown) if (!moving.has(entry.id)) targets.push(stickyBox(entry));
  for (const item of scene.itemList) {
    if (item.type === "stroke" || moving.has(item.id)) continue;
    const itemBox = scene.items.boxOf(item.id);
    if (itemBox && (area === null || overlaps(itemBox, area))) targets.push(itemBox);
  }
  const result = snapOffset(box, offset, targets, SNAP_DISTANCE / scene.view.scale, scene.snapGrid() ? SNAP_GRID : null);
  drawGuides(scene, result.guides);
  return result;
}

/** The item or sticky under a canvas point, top first: an item above a sticky (ADR-0243). */
function endAt(scene: Scene, point: Point): string | null {
  const item = itemAt(scene.itemList, point, 4 / scene.view.scale);
  if (item && item.type !== "stroke") return item.id;
  return stickyAt(scene.nodes, point);
}

/** The connector whose route passes within the tolerance of a canvas point, nearest first. */
function connectorAt(scene: Scene, point: Point, tolerance: number): string | null {
  let best: { id: string; distance: number } | null = null;
  for (const entry of scene.board.connectorNodes.values()) {
    if (!entry.line.visible || !entry.route) continue;
    const distance = routeDistance(entry.route, point);
    if (distance <= tolerance && (best === null || distance < best.distance)) best = { id: entry.id, distance };
  }
  return best?.id ?? null;
}

/** Draws the connector in progress from the edge of its start toward the pointer, or hides it. */
function drawLiveConnector(scene: Scene, from: string | null, to?: Point): void {
  const line = scene.liveLine.clear();
  const box = from === null ? undefined : boxOf(scene, from);
  if (!box || !to) {
    line.visible = false;
    requestRender(scene);
    return;
  }
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const start = edgePoint(box, to);
  line
    .moveTo(start.x === centre.x && start.y === centre.y ? centre.x : start.x, start.y)
    .lineTo(to.x, to.y)
    .stroke({ width: 2 / scene.view.scale, color: SELECTED_EDGE_COLOUR, alpha: 1 })
    .circle(to.x, to.y, 4 / scene.view.scale)
    .fill({ color: SELECTED_EDGE_COLOUR });
  line.visible = true;
  requestRender(scene);
}

/** Marks the selected connector, or none (ADR-0243). */
function markConnector(scene: Scene, id: string | null): void {
  for (const entry of scene.board.connectorNodes.values()) {
    const on = entry.id === id;
    if (entry.selected === on) continue;
    entry.selected = on;
    entry.input = null;
    drawConnectorNode(scene, entry);
  }
  requestRender(scene);
}

/** Follows an item that shows at a new place: its own connectors, and the elbows near it (ADR-0243, ADR-0244). */
function onItemMoved(scene: Scene, id: string, box: SnapBox | null): void {
  redrawConnectorsAt(scene, id);
  if (box) rerouteNear(scene, box);
  requestRender(scene);
}

/** Adds and removes connector nodes so the connectors layer matches the connectors (ADR-0190). */
function syncConnectors(scene: Scene, connectors: readonly Connector[]): void {
  const { board } = scene;
  if (!scene.culled) cullScene(scene, true);
  for (const connector of connectors) {
    const held = board.connectorNodes.get(connector.id);
    if (held) {
      // A new style, heads, or label draws again (ADR-0243).
      const before = held.connector;
      if (before.style !== connector.style || before.arrow !== connector.arrow || before.label !== connector.label) {
        held.connector = connector;
        held.input = null;
        held.drawn = null;
        drawConnectorNode(scene, held);
      }
      continue;
    }
    const entry = createConnector(board, connector);
    drawConnectorNode(scene, entry);
  }
  if (board.connectorNodes.size > connectors.length) {
    const seen = new Set(connectors.map((connector) => connector.id));
    for (const id of [...board.connectorNodes.keys()]) if (!seen.has(id)) removeConnector(board, id);
  }
  requestRender(scene);
}

/** Reads the tool rail's right edge from the canvas's left edge, and moves the lane tabs when it changed. */
function measureRail(scene: Scene): void {
  const doc = scene.surface.ownerDocument;
  const rail = (scene.surface.closest(".board") ?? doc).querySelector<HTMLElement>(".tool-rail");
  const right = rail ? rail.getBoundingClientRect().right - scene.surface.getBoundingClientRect().left : null;
  const left = laneTabLeft(right);
  if (left === scene.tabLeft) return;
  scene.tabLeft = left;
  placeLaneTabs(scene);
  requestRender(scene);
}

/** Measures the rail now and again when it or the window changes size, so no rail covers a lane title. */
function watchRail(scene: Scene): () => void {
  measureRail(scene);
  const measure = () => measureRail(scene);
  window.addEventListener("resize", measure);
  const rail = (scene.surface.closest(".board") ?? scene.surface.ownerDocument).querySelector<HTMLElement>(".tool-rail");
  const observer = rail && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
  if (rail) observer?.observe(rail);
  return () => {
    window.removeEventListener("resize", measure);
    observer?.disconnect();
  };
}

/** Pins every lane tab to the left of the view after the view moved. */
function placeLaneTabs(scene: Scene): void {
  if (scene.board.laneNodes.size === 0) return;
  const visible = visibleRect(scene.view, scene.app.screen.width, scene.app.screen.height);
  for (const lane of scene.board.laneNodes.values()) placeLaneTab(lane, visible, scene.view.scale, scene.tabLeft);
}

/** Adds, updates, and removes lane nodes so the lanes layer matches the lanes (ADR-0190). */
function syncLanes(scene: Scene, lanes: readonly Lane[]): void {
  const { board } = scene;
  if (!scene.culled) cullScene(scene, true);
  const visible = visibleRect(scene.view, scene.app.screen.width, scene.app.screen.height);
  lanes.forEach((lane, index) => {
    let entry = board.laneNodes.get(lane.id);
    let changed = true;
    if (!entry) {
      entry = createLane(board, lane, scene.presses);
    } else if (entry.lane !== lane) {
      entry.lane = lane;
      if (entry.name.text !== lane.name) entry.name.text = lane.name;
      if (scene.structureDrag?.id !== lane.id) {
        entry.node.position.set(0, lane.y);
        entry.height = lane.height;
      }
    } else {
      changed = false;
    }
    if (board.lanes.children[index] !== entry.node) board.lanes.addChildAt(entry.node, index);
    if (!changed) return;
    drawLane(entry, scene.culled, scene.view.scale);
    placeLaneTab(entry, visible, scene.view.scale, scene.tabLeft);
  });
  if (board.laneNodes.size > lanes.length) {
    const seen = new Set(lanes.map((lane) => lane.id));
    for (const id of [...board.laneNodes.keys()]) if (!seen.has(id)) removeLane(board, id);
  }
  requestRender(scene);
}

/** Adds, updates, and removes frame nodes so the frames layer matches the frames (ADR-0190). */
function syncFrames(scene: Scene, frames: readonly Frame[]): void {
  const { board, drag } = scene;
  if (!scene.culled) cullScene(scene, true);
  frames.forEach((frame, index) => {
    let entry = board.frameNodes.get(frame.id);
    if (!entry) {
      entry = createFrame(board, frame, scene.presses, scene.selectedIds.has(frame.id));
      drawFrame(entry, SELECTED_EDGE_COLOUR);
    } else if (entry.frame !== frame) {
      entry.frame = frame;
      if (entry.name.text !== frame.name) entry.name.text = frame.name;
      if (!drag.isDragged(frame.id)) entry.node.position.set(frame.x, frame.y);
      if (scene.structureDrag?.id !== frame.id) entry.size = { width: frame.width, height: frame.height };
      drawFrame(entry, SELECTED_EDGE_COLOUR);
    }
    if (board.frames.children[index] !== entry.node) board.frames.addChildAt(entry.node, index);
    cullFrame(entry, scene.culled);
  });
  if (board.frameNodes.size > frames.length) {
    const seen = new Set(frames.map((frame) => frame.id));
    for (const id of [...board.frameNodes.keys()]) if (!seen.has(id)) removeFrame(board, id);
  }
  requestRender(scene);
}

/** The presses of the lane tabs and handles and the frame titles and handles (ADR-0190). */
function structurePresses(scene: () => Scene | null): StructurePresses {
  const begin = (kind: StructureDrag["kind"], id: string, event: FederatedPointerEvent) => {
    const current = scene();
    if (!current || !current.canMove()) return;
    event.stopPropagation();
    if (current.touch.active()) return;
    current.structureDrag = { kind, id, pointer: current.layer.toLocal(event.global), moved: false };
  };
  return {
    laneTab: (id, event) => begin("lane-move", id, event),
    laneHandle: (id, event) => begin("lane-resize", id, event),
    frameHandle: (id, event) => begin("frame-resize", id, event),
    frameTitle(id, event) {
      const current = scene();
      const entry = current?.board.frameNodes.get(id);
      if (!current || !entry || !current.canMove()) return;
      event.stopPropagation();
      if (current.touch.active()) return;
      if (event.shiftKey) {
        current.toggle(id);
        return;
      }
      // A press on a frame of a group drags the group. Any other press selects the frame alone and drags
      // it with what lies inside it.
      const group = current.selectedIds.size > 1 && current.selectedIds.has(id);
      if (!group) current.select(id);
      const others = groupMembers(current, id, group ? current.selectedIds : [id]);
      const held = others.map((member) => member.id).find((member) => isHeld(current, member));
      if (held !== undefined) {
        current.onHeldPress(held);
        return;
      }
      current.drag.start(id, { x: entry.node.x, y: entry.node.y }, current.layer.toLocal(event.global), others);
      beginHold(current, id, { x: entry.node.x, y: entry.node.y }, others);
      current.groupPress = group ? id : null;
      current.dragMoved = false;
      liftDragged(current, true);
      requestRender(current);
    },
  };
}

/** Follows the pointer in a structure drag. Returns false when none runs. */
function moveStructure(scene: Scene, pointer: Point): boolean {
  const running = scene.structureDrag;
  if (!running) return false;
  const dx = pointer.x - running.pointer.x;
  const dy = pointer.y - running.pointer.y;
  running.moved = running.moved || dx !== 0 || dy !== 0;
  if (running.kind === "frame-resize") {
    const entry = scene.board.frameNodes.get(running.id);
    if (entry) {
      entry.size = {
        width: Math.max(MIN_STRUCTURE_SIZE, entry.frame.width + dx),
        height: Math.max(MIN_STRUCTURE_SIZE, entry.frame.height + dy),
      };
      drawFrame(entry, SELECTED_EDGE_COLOUR);
    }
  } else {
    const entry = scene.board.laneNodes.get(running.id);
    if (entry && running.kind === "lane-move") entry.node.position.set(0, entry.lane.y + dy);
    if (entry && running.kind === "lane-resize") entry.height = Math.max(MIN_STRUCTURE_SIZE, entry.lane.height + dy);
    if (entry) {
      drawLane(entry, scene.culled, scene.view.scale);
      placeLaneTabs(scene);
    }
  }
  requestRender(scene);
  return true;
}

/** Ends a structure drag and writes its result once. Returns false when none runs. */
function endStructure(scene: Scene): boolean {
  const running = scene.structureDrag;
  if (!running) return false;
  scene.structureDrag = null;
  if (!running.moved) return true;
  if (running.kind === "frame-resize") {
    const entry = scene.board.frameNodes.get(running.id);
    if (entry) scene.structure.resizeFrame(running.id, { ...entry.size });
    return true;
  }
  const entry = scene.board.laneNodes.get(running.id);
  if (!entry) return true;
  if (running.kind === "lane-move") scene.structure.moveLane(running.id, entry.node.y);
  else scene.structure.resizeLane(running.id, entry.height);
  return true;
}

/** The drawn box of a sticky, through whose centre its boundary line runs. */
function stickyBox(entry: StickyNode): { x: number; y: number; width: number; height: number } {
  return { x: entry.node.x, y: entry.node.y, width: entry.box.width, height: entry.box.height };
}

/** Adds, updates, or removes the boundary line of one sticky after it changed (ADR-0190, ADR-0199). */
function syncPivot(scene: Scene, entry: StickyNode): void {
  const { board } = scene;
  if (!isPivotal(entry.sticky)) {
    removePivot(board, entry.id);
    return;
  }
  let pivot = board.pivotNodes.get(entry.id);
  if (!pivot) pivot = createPivot(board, entry.id);
  drawPivot(pivot, stickyBox(entry), scene.culled, scene.view.scale);
}

/** Draws every boundary line again across a new culled area. There are few, so the walk stays short. */
function redrawPivots(scene: Scene): void {
  for (const pivot of scene.board.pivotNodes.values()) {
    const entry = scene.nodes.get(pivot.id);
    if (entry) drawPivot(pivot, stickyBox(entry), scene.culled, scene.view.scale);
  }
}

/**
 * Shows each sticky inside the culled area and hides the rest. The area reaches CULL_REACH screen
 * pixels past the view, so a pan culls again only once it leaves that reach (ADR-0186).
 */
function cullScene(scene: Scene, force = false): void {
  const { app, nodes, view } = scene;
  const bounds = visibleRect(view, app.screen.width, app.screen.height);
  if (!force && !needsCull(scene.culled, bounds, view.scale)) return;
  scene.culled = cullArea(bounds, view.scale);
  for (const entry of nodes.values()) cullEntry(scene, entry);
  scene.items.cull(scene.culled);
  redrawPivots(scene);
  for (const lane of scene.board.laneNodes.values()) drawLane(lane, scene.culled, view.scale);
  for (const frame of scene.board.frameNodes.values()) cullFrame(frame, scene.culled);
  for (const entry of scene.board.connectorNodes.values()) drawConnectorNode(scene, entry);
  placeShadow(scene);
}

/** Shows or hides the labels and shadows of every sticky when the scale crosses the limit (ADR-0184). */
function updateLabels(scene: Scene): void {
  const on = labelsVisible(scene.view.scale);
  if (on === scene.labelsOn) {
    return;
  }
  scene.labelsOn = on;
  for (const entry of scene.nodes.values()) {
    if (on && entry.node.visible) ensureParts(scene, entry);
    else showLabels(scene, entry);
  }
  placeShadow(scene);
}

/**
 * Moves the dot grid with the view, and hides it where the dots would crowd (ADR-0186). The grid is a
 * CSS background on its own layer behind the transparent canvas. A pan moves that layer by a transform,
 * which the compositor applies with no repaint. Only a zoom changes the dot spacing and repaints it.
 */
function placeGrid(scene: Scene): void {
  const { grid, view } = scene;
  const size = GRID_SPACING * view.scale;
  const wrap = (offset: number) => ((offset % size) + size) % size;
  if (grid.style.getPropertyValue("--grid-size") !== `${size}px`) {
    grid.style.setProperty("--grid-size", `${size}px`);
  }
  grid.style.transform = `translate3d(${wrap(view.x)}px, ${wrap(view.y)}px, 0)`;
  const state = view.scale >= GRID_MIN_SCALE ? "on" : "off";
  if (grid.dataset.grid !== state) grid.dataset.grid = state;
}

/** The drawn box of a sticky, item, or frame of the scene, or undefined for an unknown id. */
function sceneBox(scene: Scene, id: string): ViewRect | undefined {
  const entry = scene.nodes.get(id);
  if (entry) return { x: entry.node.x, y: entry.node.y, width: entry.box.width, height: entry.box.height };
  const frame = scene.board.frameNodes.get(id);
  if (frame) return { x: frame.node.x, y: frame.node.y, width: frame.size.width, height: frame.size.height };
  return scene.items.boxOf(id);
}

/** Every drawn box of the board: the stickies, items, and frames. Lanes reach across the board, so they stay out (ADR-0247). */
function* boardBoxes(scene: Scene): Generator<ViewRect> {
  for (const id of scene.nodes.keys()) yield sceneBox(scene, id)!;
  for (const id of scene.board.frameNodes.keys()) yield sceneBox(scene, id)!;
  for (const item of scene.itemList) {
    const box = scene.items.boxOf(item.id);
    if (box) yield box;
  }
}

/** Gives the id of the topmost drawn sticky whose box holds a canvas point, or null. */
function stickyAt(nodes: Map<string, StickyNode>, point: ViewPoint): string | null {
  let found: string | null = null;
  for (const { id, node, box } of nodes.values()) {
    if (point.x >= node.x && point.x <= node.x + box.width && point.y >= node.y && point.y <= node.y + box.height) {
      found = id;
    }
  }
  return found;
}

/**
 * Asks for a frame on the next tick. The scene draws only after a change, so an idle board costs
 * nothing. A full-window canvas drawn on every frame kept a software renderer busy (ADR-0183).
 */
function requestRender(scene: Scene): void {
  scene.dirty = true;
}

/**
 * Moves the layer to a new view. With `defer`, as for a pointer or a wheel, the cull, the grid, the
 * labels, and the zoom readout wait for the next frame, so many events in one frame do that work once.
 */
function setView(scene: Scene, next: Viewport, defer = false): void {
  scene.view = next;
  scene.layer.position.set(next.x, next.y);
  scene.layer.scale.set(next.scale);
  scene.live?.setView(next);
  scene.voice?.setView(next, { width: scene.app.screen.width, height: scene.app.screen.height });
  requestRender(scene);
  if (defer) {
    scene.viewPending = true;
    return;
  }
  finishView(scene);
}

/** Applies the work of a view change: the grid, the labels, the cull, the overlay, and the zoom readout. */
function finishView(scene: Scene): void {
  scene.viewPending = false;
  placeGrid(scene);
  updateLabels(scene);
  cullScene(scene);
  // A zoom inside the culled area keeps the area, so the lines redraw here at their new screen width.
  redrawPivots(scene);
  placeLaneTabs(scene);
  scene.items.setScale(scene.view.scale);
  scene.onFrame();
  scene.onViewChange(scene.view);
  if (scene.view.scale !== scene.shownScale) {
    scene.shownScale = scene.view.scale;
    scene.onScaleChange(scene.view.scale);
  }
}

/** The view controls for the page buttons. */
function createControls(scene: Scene): SceneNavigation {
  return {
    panBy(dx, dy) {
      setView(scene, panBy(scene.view, dx, dy));
    },
    zoomBy(factor) {
      const centre = { x: scene.app.screen.width / 2, y: scene.app.screen.height / 2 };
      setView(scene, zoomAt(scene.view, centre, factor));
    },
    reset() {
      setView(scene, HOME_VIEWPORT);
    },
    centreOnSticky(id) {
      const entry = scene.nodes.get(id);
      if (!entry) {
        return;
      }
      const centre = {
        x: entry.node.x + entry.box.width / 2,
        y: entry.node.y + entry.box.height / 2,
      };
      const { width, height } = scene.app.screen;
      setView(scene, centreOn(scene.view, centre, width, height));
    },
    centreOnPoint(point) {
      const { width, height } = scene.app.screen;
      setView(scene, centreOn(scene.view, point, width, height));
    },
    viewCentre() {
      const { width, height } = scene.app.screen;
      return viewCentre(scene.view, width, height);
    },
    fit() {
      const bounds = unionRects(boardBoxes(scene));
      const { width, height } = scene.app.screen;
      setView(scene, bounds ? fitRect(scene.view, bounds, width, height, FIT_INSETS) : HOME_VIEWPORT);
    },
    fitIds(ids) {
      const boxes: ViewRect[] = [];
      for (const id of ids) {
        const box = sceneBox(scene, id);
        if (box) boxes.push(box);
      }
      const bounds = unionRects(boxes);
      if (!bounds) return;
      const { width, height } = scene.app.screen;
      setView(scene, fitRect(scene.view, bounds, width, height, FIT_INSETS));
    },
    fitTo(rect) {
      const { width, height } = scene.app.screen;
      setView(scene, fitRect(scene.view, rect, width, height, FIT_INSETS));
    },
    reveal(rect) {
      const { width, height } = scene.app.screen;
      const next = revealRect(scene.view, rect, width, height, FIT_INSETS);
      if (next !== scene.view) setView(scene, next);
    },
    showView(centre, scale) {
      const { width, height } = scene.app.screen;
      const bounded = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
      setView(scene, centreOn({ ...scene.view, scale: bounded }, centre, width, height));
    },
    currentView() {
      const { width, height } = scene.app.screen;
      return { ...viewCentre(scene.view, width, height), scale: scene.view.scale };
    },
    visibleArea() {
      return visibleRect(scene.view, scene.app.screen.width, scene.app.screen.height);
    },
  };
}

/** The canvas point under a client position on the scene's canvas element. */
function canvasPointAt(scene: Scene, clientX: number, clientY: number): ViewPoint | null {
  if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
  const bounds = scene.app.canvas.getBoundingClientRect();
  return screenToWorld(scene.view, { x: clientX - bounds.left, y: clientY - bounds.top });
}

/**
 * Tells whether a pointer button pans the view: left, middle, or right.
 * A sticky keeps the left button, so only the middle and right buttons pan over a sticky.
 */
export function isPanButton(button: number): boolean {
  return button === 0 || button === 1 || button === 2;
}

/** Draws the marquee rectangle on the canvas, with an edge of one screen pixel at any zoom. */
function drawMarquee(scene: Scene, marquee: Marquee): void {
  const rect = rectBetween(marquee.from, marquee.to);
  scene.marqueeShape
    .clear()
    .rect(rect.x, rect.y, rect.width, rect.height)
    .fill({ color: SELECTED_EDGE_COLOUR, alpha: MARQUEE_FILL_ALPHA })
    .stroke({ width: 1 / scene.view.scale, color: SELECTED_EDGE_COLOUR, alpha: 1 });
  scene.marqueeShape.visible = true;
  requestRender(scene);
}

/** Ends a marquee: a drag past the press size adds every sticky its rectangle touches (ADR-0189). */
function endMarquee(scene: Scene, event: FederatedPointerEvent): void {
  const marquee = scene.marquee;
  if (!marquee) return;
  scene.marquee = null;
  scene.marqueeShape.visible = false;
  scene.marqueeShape.clear();
  requestRender(scene);
  const { x, y } = event.global;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (Math.hypot(x - marquee.screen.x, y - marquee.screen.y) < MARQUEE_MIN_DRAG) return;
  const to = screenToWorld(scene.view, { x, y });
  const boxes = Array.from(scene.nodes.values(), ({ id, node, box }) => ({ id, x: node.x, y: node.y, ...box }));
  const area = rectBetween(marquee.from, to);
  const ids = idsInRect(boxes, area);
  // A frame joins only when the marquee holds it whole, title bar included (ADR-0190).
  for (const frame of scene.board.frameNodes.values()) {
    const box = { x: frame.node.x, y: frame.node.y - FRAME_TITLE_HEIGHT, width: frame.size.width, height: frame.size.height + FRAME_TITLE_HEIGHT };
    if (insideFrame(area, box)) ids.push(frame.id);
  }
  if (ids.length > 0) scene.selectArea(ids);
}

/**
 * Ends what a first finger started when a second one lands (ADR-0236). A marquee hides and selects
 * nothing. A drag puts its stickies and frames back, writes nothing, and ends its hold. A lane or frame
 * resize or move goes back.
 */
function cancelPointerWork(scene: Scene): void {
  if (scene.marquee) {
    scene.marquee = null;
    scene.marqueeShape.visible = false;
    scene.marqueeShape.clear();
  }
  const structure = scene.structureDrag;
  if (structure) {
    // A move back to the press point draws the lane or frame at its stored place and size.
    moveStructure(scene, structure.pointer);
    scene.structureDrag = null;
  }
  const grabbed = scene.drag.activeId();
  if (grabbed !== null) {
    liftDragged(scene, false);
    scene.drag.cancel();
    const origins = scene.dragOrigins;
    if (origins) placeDragged(scene, [...origins].map(([id, origin]) => ({ id, ...origin })));
    const entry = scene.nodes.get(grabbed);
    if (entry) entry.node.cursor = "grab";
    scene.groupPress = null;
    endHold(scene);
  }
  requestRender(scene);
}

/** Puts back the selection that the first finger of a two-finger gesture changed (ADR-0236). */
function restoreSelection(scene: Scene, before: ReadonlySet<string>): void {
  if (!scene.canSelect()) return;
  const [only] = before;
  if (before.size === 1 && only !== undefined) {
    scene.select(only);
    return;
  }
  scene.select(null);
  if (before.size > 1) scene.selectArea([...before]);
}

/**
 * Pans and zooms with two fingers (ADR-0236). The listeners sit on the window in the capture phase, so
 * they see each finger before PixiJS does, and before a sticky stops its press. Mouse and pen pointers
 * pass by untouched.
 */
function listenForTouch(scene: Scene, onStart: () => void): () => void {
  const canvas = scene.app.canvas;
  const { touch } = scene;
  let before: ReadonlySet<string> = NO_SELECTION;
  const pointOf = (event: PointerEvent): Point => {
    const bounds = canvas.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  };
  const onDown = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || event.target !== canvas) return;
    if (touch.count() === 0) before = scene.selectedIds;
    if (!touch.down(event.pointerId, pointOf(event))) return;
    onStart();
    cancelPointerWork(scene);
    restoreSelection(scene, before);
    // No sticky takes a hover or a press during the gesture, so PixiJS tests no sticky on each move.
    scene.stickyLayer.interactiveChildren = false;
  };
  const onMove = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    const step = touch.move(event.pointerId, pointOf(event));
    if (step) setView(scene, applyTouchStep(scene.view, step), true);
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerType !== "touch" || !touch.has(event.pointerId)) return;
    touch.up(event.pointerId);
    if (!touch.active()) scene.stickyLayer.interactiveChildren = true;
  };
  const options = { capture: true } as const;
  window.addEventListener("pointerdown", onDown, options);
  window.addEventListener("pointermove", onMove, options);
  window.addEventListener("pointerup", onUp, options);
  window.addEventListener("pointercancel", onUp, options);
  return () => {
    window.removeEventListener("pointerdown", onDown, options);
    window.removeEventListener("pointermove", onMove, options);
    window.removeEventListener("pointerup", onUp, options);
    window.removeEventListener("pointercancel", onUp, options);
  };
}

/**
 * Pans on a pointer drag, and draws a marquee on a left drag of empty board for a person who edits
 * (ADR-0189). A sticky stops a left press of its own. Two fingers pan and zoom instead (ADR-0236).
 */
function listenForPan(scene: Scene): () => void {
  const { app } = scene;
  let last: Point | null = null;
  const start = (event: FederatedPointerEvent) => {
    if (scene.touch.active()) return;
    if (event.button === 0 && scene.canSelect()) {
      // A left press on empty board clears the selection, unless Shift keeps it for the marquee to add to.
      if (!event.shiftKey) scene.select(null);
      const { x, y } = event.global;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const from = screenToWorld(scene.view, { x, y });
      scene.marquee = { screen: { x, y }, from, to: from };
      // No sticky takes a hover or a press during the marquee, so PixiJS tests no sticky on each move.
      scene.stickyLayer.interactiveChildren = false;
      return;
    }
    if (isPanButton(event.button)) {
      last = { x: event.global.x, y: event.global.y };
      // No sticky takes a hover or a press during a pan, so PixiJS tests no sticky on each move.
      scene.stickyLayer.interactiveChildren = false;
    }
  };
  const move = (event: FederatedPointerEvent) => {
    if (scene.touch.active()) return;
    const marquee = scene.marquee;
    if (marquee) {
      const { x, y } = event.global;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      marquee.to = screenToWorld(scene.view, { x, y });
      drawMarquee(scene, marquee);
      return;
    }
    if (!last) {
      return;
    }
    const { x, y } = event.global;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      setView(scene, panBy(scene.view, x - last.x, y - last.y), true);
      last = { x, y };
    }
  };
  const end = (event: FederatedPointerEvent) => {
    endMarquee(scene, event);
    last = null;
    scene.stickyLayer.interactiveChildren = true;
  };
  app.stage.on("pointerdown", start);
  app.stage.on("pointermove", move);
  app.stage.on("pointerup", end);
  app.stage.on("pointerupoutside", end);

  const canvas = app.canvas;
  const stopTouch = listenForTouch(scene, () => {
    last = null;
  });
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    const { deltaX, deltaY, clientX, clientY } = event;
    if (![deltaX, deltaY, clientX, clientY].every(Number.isFinite)) {
      return;
    }
    if (event.ctrlKey || event.metaKey) {
      const bounds = canvas.getBoundingClientRect();
      const point = { x: clientX - bounds.left, y: clientY - bounds.top };
      const clamped = Math.min(MAX_WHEEL_DELTA, Math.max(-MAX_WHEEL_DELTA, deltaY));
      const factor = Math.exp(-clamped * WHEEL_ZOOM_RATE);
      if (!Number.isFinite(factor)) return;
      setView(scene, zoomAt(scene.view, point, factor), true);
    } else {
      setView(scene, panBy(scene.view, -deltaX, -deltaY), true);
    }
  };
  canvas.addEventListener("wheel", onWheel, { passive: false });
  // The right button pans, so the browser menu stays closed on the canvas.
  const onContextMenu = (event: MouseEvent) => {
    event.preventDefault();
  };
  // The middle button pans, so the browser starts no autoscroll.
  const onMouseDown = (event: MouseEvent) => {
    if (event.button === 1) {
      event.preventDefault();
    }
  };
  canvas.addEventListener("contextmenu", onContextMenu);
  canvas.addEventListener("mousedown", onMouseDown);
  return () => {
    stopTouch();
    app.stage.off("pointerdown", start);
    app.stage.off("pointermove", move);
    app.stage.off("pointerup", end);
    app.stage.off("pointerupoutside", end);
    canvas.removeEventListener("wheel", onWheel);
    canvas.removeEventListener("contextmenu", onContextMenu);
    canvas.removeEventListener("mousedown", onMouseDown);
  };
}

/**
 * Whether the board draws with antialiasing. A software renderer, such as SwiftShader or llvmpipe,
 * pays for multisampling on the CPU, so there the board draws without it (ADR-0186).
 */
function wantsAntialias(): boolean {
  try {
    const probe = document.createElement("canvas").getContext("webgl");
    if (!probe || typeof probe.getParameter !== "function") return true;
    const info = probe.getExtension("WEBGL_debug_renderer_info");
    const name = String(probe.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
    probe.getExtension("WEBGL_lose_context")?.loseContext();
    return !/swiftshader|llvmpipe|softpipe|software/i.test(name);
  } catch {
    return true;
  }
}

/** Records each render as a "canvas-render" measure. Used with ?perf=1 only. */
function measureRenders(app: Application): void {
  app.renderer.runners.prerender.add({
    prerender: () => performance.mark(RENDER_MARK),
  });
  app.renderer.runners.postrender.add({
    postrender: () => {
      if (performance.getEntriesByName(RENDER_MEASURE).length >= MAX_RENDER_MEASURES) {
        performance.clearMeasures(RENDER_MEASURE);
      }
      performance.measure(RENDER_MEASURE, RENDER_MARK);
      performance.clearMarks(RENDER_MARK);
    },
  });
}

/**
 * Moves the dragged node with the pointer and ends the drag on pointer up.
 * The stage covers the whole screen, so a drag keeps going past its node.
 */
function listenForDrag(scene: Scene): void {
  const { app, layer, nodes, drag } = scene;
  app.stage.eventMode = "static";
  app.stage.hitArea = app.screen;
  app.stage.on("pointermove", (event: FederatedPointerEvent) => {
    if (scene.touch.active()) return;
    if (moveStructure(scene, layer.toLocal(event.global))) return;
    // A group drag moves only the selected stickies, so its cost follows the selection, not the board.
    placeDragged(scene, drag.positions(layer.toLocal(event.global), event.altKey));
  });
  const endDrag = (event: FederatedPointerEvent) => {
    if (endStructure(scene)) {
      requestRender(scene);
      return;
    }
    const id = drag.activeId();
    if (id === null) {
      return;
    }
    const entry = nodes.get(id);
    if (entry) entry.node.cursor = "grab";
    liftDragged(scene, false);
    requestRender(scene);
    const pressed = scene.groupPress;
    scene.groupPress = null;
    const origins = scene.dragOrigins;
    endHold(scene);
    // Another person took a dragged sticky while it moved: the earlier edit wins, so this drop writes nothing.
    if (origins && [...origins.keys()].some((dragged) => isHeld(scene, dragged))) {
      drag.cancel();
      placeDragged(scene, [...origins].map(([dragged, origin]) => ({ id: dragged, ...origin })));
      scene.onHeldPress([...origins.keys()].find((dragged) => isHeld(scene, dragged)) ?? id);
      return;
    }
    // A press with no move on one sticky of a group selects that sticky alone (ADR-0189).
    if (pressed !== null && !scene.dragMoved) {
      drag.cancel();
      scene.select(pressed);
      return;
    }
    hideGuides(scene);
    drag.end(layer.toLocal(event.global), event.altKey);
  };
  app.stage.on("pointerup", endDrag);
  app.stage.on("pointerupoutside", endDrag);
}

/** True when another person holds the sticky (ADR-0209). */
function isHeld(scene: Scene, id: string): boolean {
  return scene.holds.size > 0 && scene.holds.has(id.toLowerCase());
}

/** Records the stickies a drag holds and tells the page, so the others see the drag (ADR-0209). */
function beginHold(scene: Scene, id: string, origin: Point, others: readonly { id: string; origin: Point }[]): void {
  const origins = new Map<string, Point>([[id, origin]]);
  for (const member of others) origins.set(member.id, member.origin);
  scene.dragOrigins = origins;
  const stickies = [...origins.keys()].filter((member) => scene.nodes.has(member));
  if (stickies.length > 0) scene.onDragChange(stickies);
}

function endHold(scene: Scene): void {
  if (!scene.dragOrigins) return;
  scene.dragOrigins = null;
  scene.onDragChange(null);
}

/** Puts the dragged stickies and frames at their positions, with their lines and arrows. */
function placeDragged(scene: Scene, positions: readonly DragPosition[]): void {
  const { nodes } = scene;
  for (const position of positions) {
    const frame = scene.board.frameNodes.get(position.id);
    if (frame) {
      if (frame.node.x !== position.x || frame.node.y !== position.y) scene.dragMoved = true;
      frame.node.position.set(position.x, position.y);
      cullFrame(frame, scene.culled);
      continue;
    }
    const entry = nodes.get(position.id);
    if (!entry) continue;
    if (entry.node.x !== position.x || entry.node.y !== position.y) scene.dragMoved = true;
    entry.node.position.set(position.x, position.y);
    const pivot = scene.board.pivotNodes.get(position.id);
    if (pivot) {
      drawPivot(pivot, stickyBox(entry), scene.culled, scene.view.scale);
    }
    redrawConnectorsAt(scene, position.id);
    rerouteNear(scene, stickyBox(entry));
  }
  if (positions.length > 0) {
    placeShadow(scene);
    requestRender(scene);
    scene.onFrame();
  }
}

/** Draws the stickies with PixiJS. Renders nothing if WebGL is unavailable. */
export function StickyScene({
  stickies,
  onMove,
  onMoveGroup,
  onViewReady,
  onScaleChange,
  onCreateAt,
  onDropFiles,
  boardImages,
  selectedIds = NO_SELECTION,
  editingId = null,
  onSelect,
  onToggleSelect,
  onSelectArea,
  onSelectAll,
  onEdit,
  onDelete,
  overlay,
  regionRef,
  lanes = NO_LANES,
  frames = NO_FRAMES,
  connectors = NO_CONNECTORS,
  onMoveLane,
  onResizeLane,
  onResizeFrame,
  decorations = NO_DECORATIONS,
  showAuthors = false,
  authorNames = NO_NAMES,
  onViewChange,
  cursorSource,
  holds = NO_HOLDS,
  onPointer,
  onDragChange,
  onHeldPress,
  voice,
  items = NO_ITEMS,
  itemTools,
  filterTag = null,
}: StickySceneProps) {
  // One selected sticky carries the overlay and takes Enter. A group carries the selection bar instead.
  const selectedId = selectedIds.size === 1 ? (selectedIds.values().next().value ?? null) : null;
  const containerRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const voiceHostRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [controls, setControls] = useState<SceneNavigation | null>(null);
  // Counts the view and drag steps, so the overlay renders again and follows its sticky.
  const [, setFrame] = useState(0);
  const onMoveRef = useRef(onMove);
  const itemToolsRef = useRef(itemTools);
  const boardImagesRef = useRef(boardImages);
  boardImagesRef.current = boardImages;
  itemToolsRef.current = itemTools;
  const onMoveGroupRef = useRef(onMoveGroup);
  const onToggleSelectRef = useRef(onToggleSelect);
  const onSelectAreaRef = useRef(onSelectArea);
  const onViewReadyRef = useRef(onViewReady);
  const onScaleChangeRef = useRef(onScaleChange);
  const onCreateAtRef = useRef(onCreateAt);
  const onSelectRef = useRef(onSelect);
  const onEditRef = useRef(onEdit);
  const onViewChangeRef = useRef(onViewChange);
  onViewChangeRef.current = onViewChange;
  const voiceRef = useRef(voice);
  voiceRef.current = voice;
  const liveRef = useRef({ onPointer, onDragChange, onHeldPress });
  liveRef.current = { onPointer, onDragChange, onHeldPress };
  const structureRef = useRef({ onMoveLane, onResizeLane, onResizeFrame });
  structureRef.current = { onMoveLane, onResizeLane, onResizeFrame };

  useEffect(() => {
    onMoveRef.current = onMove;
    onMoveGroupRef.current = onMoveGroup;
    onToggleSelectRef.current = onToggleSelect;
    onSelectAreaRef.current = onSelectArea;
    onViewReadyRef.current = onViewReady;
    onScaleChangeRef.current = onScaleChange;
    onCreateAtRef.current = onCreateAt;
    onSelectRef.current = onSelect;
    onEditRef.current = onEdit;
  }, [onMove, onMoveGroup, onToggleSelect, onSelectArea, onViewReady, onScaleChange, onCreateAt, onSelect, onEdit]);

  useEffect(() => {
    const container = containerRef.current;
    const grid = gridRef.current;
    if (!container || !grid) {
      return;
    }
    let disposed = false;
    let initialised = false;
    let stopPan: (() => void) | null = null;
    let stopDoubleClick: (() => void) | null = null;
    // Set on a touch-only device: shares the centre of the visible board as the cursor (ADR-0238).
    let shareCentre: (() => void) | null = null;
    let stopRail: (() => void) | null = null;
    const perf = new URLSearchParams(window.location.search).get("perf") === "1";
    const pixi = new Application();

    pixi
      // The canvas stays transparent, so the CSS grid and board colour behind it show through.
      .init({ resizeTo: container, backgroundAlpha: 0, antialias: wantsAntialias() })
      .then(() => {
        initialised = true;
        if (disposed) {
          pixi.destroy(true, { children: true });
          return;
        }
        container.appendChild(pixi.canvas);
        // A render group applies the pan and zoom on the GPU.
        // Each frame of a pan then moves no sticky vertex on the CPU.
        const layer = new Container({ isRenderGroup: true });
        const shadowLayer = new Container();
        const stickyLayer = new Container();
        // The marquee draws above every sticky and hides at rest (ADR-0189).
        const marqueeShape = new Graphics();
        marqueeShape.visible = false;
        // The board structure sits under the shadows, and the arrows between the shadows and the stickies.
        // The layer sorts by zIndex, so the list order stays as before for every other reader (ADR-0190).
        const board = createBoardLayers();
        board.back.zIndex = -2;
        board.connectors.zIndex = -1;
        layer.sortableChildren = true;
        // The board items draw above the stickies, and the marquee above them all (ADR-0240).
        const itemLayer = createItemLayer({
          invalidate: () => current && requestRender(current),
          // The page may hand over its image cache after the scene starts, so each call reads the latest one.
          images: {
            get: (fileId) => boardImagesRef.current?.get(fileId) ?? null,
            load: (fileId) => boardImagesRef.current?.load(fileId),
            onLoad: (listener) => boardImagesRef.current?.onLoad(listener) ?? (() => undefined),
          },
          selectedColour: SELECTED_EDGE_COLOUR,
          moved: (id, box) => current && onItemMoved(current, id, box),
        });
        itemLayer.container.zIndex = 1;
        marqueeShape.zIndex = 2;
        // The snap guides and the connector in progress draw above the items (ADR-0243, ADR-0245).
        const guides = new Graphics();
        guides.label = "snap-guides";
        guides.eventMode = "none";
        guides.zIndex = 3;
        const liveLine = new Graphics();
        liveLine.label = "connector-live";
        liveLine.eventMode = "none";
        liveLine.zIndex = 3;
        layer.addChild(shadowLayer, stickyLayer, marqueeShape, board.back, board.connectors, itemLayer.container, guides, liveLine);
        pixi.stage.addChild(layer);
        const drag = createDragHandler(
          (id, position) => onMoveRef.current?.(id, position),
          (moves) => onMoveGroupRef.current?.(moves),
        );
        let current: Scene | null = null;
        const started: Scene = {
          app: pixi,
          layer,
          shadowLayer,
          stickyLayer,
          board,
          grid,
          surface: container,
          dirty: true,
          nodes: new Map(),
          shown: new Set(),
          culled: null,
          drag,
          view: HOME_VIEWPORT,
          viewPending: false,
          shownScale: HOME_VIEWPORT.scale,
          labelsOn: true,
          onScaleChange: (scale) => onScaleChangeRef.current?.(scale),
          canMove: () => onMoveRef.current !== undefined,
          select: (id) => onSelectRef.current?.(id),
          toggle: (id) => onToggleSelectRef.current?.(id),
          selectArea: (ids) => onSelectAreaRef.current?.(ids),
          canSelect: () => onSelectRef.current !== undefined && onSelectAreaRef.current !== undefined,
          marqueeShape,
          marquee: null,
          touch: createTouchGesture(),
          groupPress: null,
          structureDrag: null,
          tabLeft: LANE_TAB_LEFT,
          structure: {
            moveLane: (id, y) => structureRef.current.onMoveLane?.(id, y),
            resizeLane: (id, height) => structureRef.current.onResizeLane?.(id, height),
            resizeFrame: (id, size) => structureRef.current.onResizeFrame?.(id, size),
          },
          presses: structurePresses(() => current),
          dragMoved: false,
          shadows: startShadows(shadowLayer, pixi.renderer),
          shadowsDirty: true,
          selectedIds: NO_SELECTION,
          selectedId: null,
          editingId: null,
          frameDue: false,
          // Only a selection shows an overlay, so an idle board renders nothing in React on a pan.
          // The overlay follows once a frame, however many moves the frame took (ADR-0186).
          onFrame: () => {
            if (started.selectedId !== null || started.itemEditing) started.frameDue = true;
          },
          decorations: NO_DECORATIONS,
          showAuthors: false,
          authorNames: NO_NAMES,
          onViewChange: (view) => {
            onViewChangeRef.current?.(view);
            shareCentre?.();
          },
          // The layer sits over the canvas and under the overlay. It takes no press (ADR-0209).
          live: createPresenceLayer(container, { reducedMotion: prefersReducedMotion }),
          voice: null,
          holds: NO_HOLDS,
          dragOrigins: null,
          onDragChange: (ids) => liveRef.current.onDragChange?.(ids),
          onHeldPress: (id) => liveRef.current.onHeldPress?.(id),
          items: itemLayer,
          itemEditing: false,
          guides,
          liveLine,
          routeStamp: 0,
          snapGrid: () => itemToolsRef.current?.getState().snapGrid ?? false,
          itemList: [],
        };
        current = started;
        // A sticky drag snaps to the stickies and items that show (ADR-0245).
        drag.setSnap((ids, offset, free) => {
          const origins = started.dragOrigins;
          const moving = boundsOf(
            ids.flatMap((id) => {
              const box = boxOf(started, id) ?? frameBoxOf(started, id);
              const origin = origins?.get(id);
              return box ? [origin ? { ...box, x: origin.x, y: origin.y } : box] : [];
            }),
          );
          if (!moving) return offset;
          const result = snapMoving(started, new Set(ids), moving, { dx: offset.x, dy: offset.y }, free);
          return { x: result.dx, y: result.dy };
        });
        // The voice icons draw above the stickies. A press on one stops there (ADR-0218).
        started.voice = createVoiceIconLayer({
          world: layer,
          stage: pixi.stage,
          host: voiceHostRef.current ?? container,
          reducedMotion: prefersReducedMotion,
          invalidate: () => requestRender(started),
          onOwnMove: (spot, done) => voiceRef.current?.onOwnMove(spot, done),
          onShowOwn: () => voiceRef.current?.showOwn(),
        });
        listenForDrag(started);
        stopPan = listenForPan(started);
        stopRail = watchRail(started);
        // The app draws on every tick by default. The scene draws only after a change instead.
        pixi.ticker.remove(pixi.render, pixi);
        pixi.ticker.add(() => {
          if (started.viewPending) finishView(started);
          // Easing icons and lit cones draw on each frame. A silent board at rest draws nothing.
          if (started.voice?.tick()) requestRender(started);
          if (started.frameDue) {
            started.frameDue = false;
            setFrame((count) => count + 1);
          }
          if (!started.dirty) return;
          started.dirty = false;
          writeSceneShadows(started);
          pixi.render();
        });
        pixi.renderer.on("resize", () => {
          cullScene(started, true);
          requestRender(started);
        });
        layer.position.set(HOME_VIEWPORT.x, HOME_VIEWPORT.y);
        placeGrid(started);
        // A double-click on empty board creates a sticky there, and one on a sticky opens its text (ADR-0184).
        const onDoubleClick = (event: MouseEvent) => {
          const point = canvasPointAt(started, event.clientX, event.clientY);
          if (!point) return;
          // A double-click on a voice icon makes no sticky and opens none.
          if (started.voice?.hits(point)) return;
          const hit = stickyAt(started.nodes, point);
          if (hit !== null) {
            onEditRef.current?.(hit);
            return;
          }
          onCreateAtRef.current?.(point);
        };
        pixi.canvas.addEventListener("dblclick", onDoubleClick);
        // The pointer in board units goes to the others as a cursor, and stops once it leaves (ADR-0209).
        // The overlay of a sticky lies over the canvas, so a pointer on it still counts as on the board.
        // A pointer on a panel, the rail, or a bar counts as gone.
        const area = container.closest(".board") ?? pixi.canvas;
        // A touch never moves or clears the cursor, as a finger moves the pointer only while it is down.
        // A touch-only device shares the centre of the board it shows instead (ADR-0238).
        const onPointerMove = (event: Event) => {
          const { clientX, clientY, target, pointerType } = event as PointerEvent;
          if (!sharesPointer(pointerType)) return;
          const onBoard = target === pixi.canvas || (target instanceof Element && target.closest(".sticky-overlay") !== null);
          const point = onBoard ? canvasPointAt(started, clientX, clientY) : null;
          liveRef.current.onPointer?.(point);
        };
        const onPointerLeave = (event: Event) => {
          if (sharesPointer((event as PointerEvent).pointerType)) liveRef.current.onPointer?.(null);
        };
        area.addEventListener("pointermove", onPointerMove);
        area.addEventListener("pointerleave", onPointerLeave);
        const visual = typeof window.visualViewport === "object" ? window.visualViewport : null;
        if (isTouchOnly(typeof window.matchMedia === "function" ? (query) => window.matchMedia(query) : undefined)) {
          shareCentre = () => {
            const shown = visual ? { offsetLeft: visual.offsetLeft, offsetTop: visual.offsetTop, width: visual.width, height: visual.height } : null;
            liveRef.current.onPointer?.(screenToWorld(started.view, visibleCentre(pixi.canvas.getBoundingClientRect(), shown)));
          };
          visual?.addEventListener("resize", shareCentre);
          visual?.addEventListener("scroll", shareCentre);
          shareCentre();
        }
        started.live?.setView(started.view);
        started.voice.setView(started.view, { width: pixi.screen.width, height: pixi.screen.height });
        stopDoubleClick = () => {
          pixi.canvas.removeEventListener("dblclick", onDoubleClick);
          area.removeEventListener("pointermove", onPointerMove);
          area.removeEventListener("pointerleave", onPointerLeave);
          if (shareCentre) {
            visual?.removeEventListener("resize", shareCentre);
            visual?.removeEventListener("scroll", shareCentre);
            shareCentre = null;
          }
          started.live?.destroy();
          started.voice?.destroy();
          started.voice = null;
        };
        if (perf) {
          measureRenders(pixi);
        }
        const startedControls = createControls(started);
        setScene(started);
        setControls(startedControls);
        onScaleChangeRef.current?.(DEFAULT_VIEWPORT.scale);
        onViewReadyRef.current?.(startedControls);
      })
      .catch((error: unknown) => {
        console.warn("PixiJS could not start; the sticky list remains.", error);
      });

    return () => {
      disposed = true;
      stopPan?.();
      stopRail?.();
      stopDoubleClick?.();
      setScene(null);
      setControls(null);
      onViewReadyRef.current?.(null);
      if (initialised) {
        // Destroys the stage, the layer and every sticky node with it.
        pixi.destroy(true, { children: true });
      }
    };
  }, []);

  useEffect(() => {
    if (scene) {
      syncScene(scene, stickies);
    }
  }, [scene, stickies]);

  useEffect(() => {
    if (scene) syncLanes(scene, lanes);
  }, [scene, lanes]);

  useEffect(() => {
    if (!scene) return;
    if (scene.decorations === decorations && scene.showAuthors === showAuthors && scene.authorNames === authorNames) return;
    scene.decorations = decorations;
    scene.showAuthors = showAuthors;
    scene.authorNames = authorNames;
    syncAllBadges(scene);
  }, [scene, decorations, showAuthors, authorNames]);

  useEffect(() => {
    if (scene) syncFrames(scene, frames);
  }, [scene, frames]);

  useEffect(() => {
    if (scene) syncConnectors(scene, connectors);
  }, [scene, connectors]);

  // The items draw again only where their objects changed (ADR-0240).
  useEffect(() => {
    if (!scene) return;
    if (!scene.culled) cullScene(scene, true);
    scene.itemList = items;
    scene.items.sync(items);
  }, [scene, items]);

  // A tag filter dims every sticky and item without the tag, and keeps them in place (ADR-0250).
  useEffect(() => {
    if (!scene) return;
    for (const entry of scene.nodes.values()) {
      const alpha = filterTag === null || hasTag(entry.sticky, filterTag) ? 1 : FILTER_DIM_ALPHA;
      if (entry.node.alpha !== alpha) entry.node.alpha = alpha;
    }
    scene.items.setFilter(filterTag);
    requestRender(scene);
  }, [scene, filterTag, stickies, items]);

  const itemState = useSyncExternalStore(itemTools?.subscribe ?? noSubscribe, itemTools?.getState ?? noItemState);
  const itemSelection = itemState?.selected ?? NO_SELECTION;
  const itemEditing = itemState?.editing ?? null;

  // The item tools listen after the touch listener, which the scene registered as it started (ADR-0236, ADR-0242).
  useEffect(() => {
    if (!scene || !itemTools) return;
    itemTools.attach({
      scale: () => scene.view.scale,
      touchActive: () => scene.touch.active(),
      view: scene.items,
      endAt: (point) => endAt(scene, point),
      stickyAt: (point) => stickyAt(scene.nodes, point) !== null,
      connectorAt: (point, tolerance) => connectorAt(scene, point, tolerance),
      liveConnector: (from, to) => drawLiveConnector(scene, from, to),
      snapMove: (ids, offset, free) => {
        const moving = boundsOf(scene.itemList.filter((item) => ids.includes(item.id)));
        if (!moving) return offset;
        const { dx, dy } = snapMoving(scene, new Set(ids), moving, offset, free);
        return { dx, dy };
      },
      endSnap: () => hideGuides(scene),
    });
    const stop = listenForItemTools(scene.app.canvas, itemTools, (clientX, clientY) => canvasPointAt(scene, clientX, clientY));
    return () => {
      stop();
      itemTools.attach(null);
    };
  }, [scene, itemTools]);

  useEffect(() => {
    if (scene) scene.items.setSelection(itemSelection);
  }, [scene, itemSelection]);

  const selectedConnector = itemState?.connector ?? null;
  useEffect(() => {
    if (scene) markConnector(scene, selectedConnector);
  }, [scene, selectedConnector, connectors]);

  useEffect(() => {
    if (scene) scene.itemEditing = itemEditing !== null;
  }, [scene, itemEditing]);

  useEffect(() => {
    if (!scene) return;
    markStickies(scene, selectedIds, editingId);
  }, [scene, stickies, selectedIds, editingId]);

  // The voice icons take their data from the page's voice board (ADR-0218).
  useEffect(() => {
    if (!voice) return;
    voice.attach(scene?.voice ?? null);
    return () => voice.attach(null);
  }, [scene, voice]);

  // The other people's cursors reach the layer straight from their feed (ADR-0209).
  useEffect(() => {
    const live = scene?.live;
    if (!live || !cursorSource) return;
    const stop = cursorSource.subscribe((cursors) => live.setCursors(cursors));
    return () => {
      stop();
      live.setCursors([]);
    };
  }, [scene, cursorSource]);

  // Each held sticky shows an outline in its holder's colour, with their name and a lock (ADR-0209).
  useEffect(() => {
    if (!scene) return;
    scene.holds = holds;
    const outlines = [];
    if (holds.size > 0) {
      for (const sticky of stickies) {
        const hold = holds.get(sticky.id.toLowerCase());
        const entry = hold && scene.nodes.get(sticky.id);
        if (!hold || !entry) continue;
        outlines.push({ stickyId: sticky.id, name: hold.name, colour: hold.colour, ...stickyBox(entry) });
      }
    }
    scene.live?.setOutlines(outlines);
  }, [scene, stickies, holds]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    // Keys from the overlay's own controls bubble through the region, so only the region's own keys count.
    if (event.target !== event.currentTarget) return;
    // Ctrl+A or Cmd+A selects every sticky (ADR-0189).
    if (onSelectAll && (event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "a") {
      event.preventDefault();
      onSelectAll();
      return;
    }
    // Enter opens the selected sticky's text, and Escape clears the selection (ADR-0184).
    if (selectedId !== null && onEdit && event.key === "Enter") {
      event.preventDefault();
      onEdit(selectedId);
      return;
    }
    if (selectedIds.size > 0 && onSelect && event.key === "Escape") {
      event.preventDefault();
      onSelect(null);
      return;
    }
    // Delete, or Backspace on a Mac keyboard, deletes the selection, which Ctrl+Z brings back (ADR-0186, ADR-0189).
    if (selectedIds.size > 0 && onDelete && (event.key === "Delete" || event.key === "Backspace")) {
      event.preventDefault();
      onDelete();
      return;
    }
    // Shift+1 fits the board and Shift+2 the selection (ADR-0247).
    const fit = controls ? fitShortcut(event) : null;
    if (fit && controls) {
      event.preventDefault();
      if (fit === "board") controls.fit();
      else controls.fitIds?.([...selectedIds, ...(itemState?.selected ?? [])]);
      return;
    }
    if (controls && applyViewKey(controls, event)) {
      event.preventDefault();
    }
  }

  // A kind from the tool rail may drop here. Any other drag keeps the browser default.
  function handleDragOver(event: ReactDragEvent<HTMLDivElement>): void {
    if (onDropFiles && event.dataTransfer.types.includes("Files")) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      return;
    }
    if (!onCreateAt || !event.dataTransfer.types.includes(KIND_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>): void {
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length > 0 && onDropFiles && scene) {
      // Files land where they drop (ADR-0255).
      event.preventDefault();
      const point = canvasPointAt(scene, event.clientX, event.clientY);
      if (point) onDropFiles(files, point);
      return;
    }
    const kind = event.dataTransfer.getData(KIND_DRAG_TYPE);
    if (!onCreateAt || !scene || !isStickyKind(kind)) return;
    event.preventDefault();
    const point = canvasPointAt(scene, event.clientX, event.clientY);
    if (point) onCreateAt(point, kind);
  }

  const frame = scene && overlay ? overlayFrame(scene, stickies, selectedId) : null;
  const editingItem = scene && itemEditing !== null ? items.find((item) => item.id === itemEditing) : undefined;
  const drawing = itemState !== null && itemState.tool !== "select";

  // The region takes focus and keys. The canvas inside stays hidden from assistive tech.
  // The overlay follows the region, so Tab from the region reaches the edit menu next.
  return (
    <>
      <div
        ref={regionRef}
        role="region"
        aria-label="Canvas view"
        className={drawing ? "canvas-view canvas-drawing" : "canvas-view"}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div ref={containerRef} className="sticky-scene" aria-hidden="true">
          <div ref={gridRef} className="board-grid" />
        </div>
        {/* The own voice icon's button and the edge marker, which assistive tech must reach (ADR-0218). */}
        <div ref={voiceHostRef} className="voice-icon-host" />
      </div>
      {frame && (
        <div className="sticky-overlay" style={frame}>
          {overlay}
        </div>
      )}
      {scene && itemTools && editingItem && (
        <ItemEditor
          key={`${editingItem.id}:${itemState?.cell ? `${itemState.cell.row},${itemState.cell.col}` : "text"}`}
          controller={itemTools}
          item={editingItem}
          view={scene.view}
          origin={canvasOrigin(scene)}
          cell={itemState?.cell ?? null}
        />
      )}
    </>
  );
}

/** The canvas element's top-left corner inside the board, in screen pixels. */
function canvasOrigin(scene: Scene): ViewPoint {
  const bounds = scene.app.canvas.getBoundingClientRect();
  const parent = scene.surface.closest(".board")?.getBoundingClientRect() ?? bounds;
  return { x: bounds.left - parent.left, y: bounds.top - parent.top };
}

/**
 * Places the overlay over the selected sticky, in screen pixels relative to the board.
 * A sticky under drag gives its drawn position, which the document only takes at the drop.
 * The custom properties let the text field scale with the view.
 */
function overlayFrame(scene: Scene, stickies: readonly Sticky[], selectedId: string | null): CSSProperties | null {
  if (selectedId === null) return null;
  const sticky = stickies.find((known) => known.id === selectedId);
  if (!sticky) return null;
  const entry = scene.nodes.get(selectedId);
  const dragged = scene.drag.isDragged(selectedId) && entry;
  const position = dragged ? { x: entry.node.x, y: entry.node.y } : { x: sticky.x, y: sticky.y };
  const style = styleForSticky(sticky);
  const box = boundingBox(style);
  const { view } = scene;
  const bounds = scene.app.canvas.getBoundingClientRect();
  const parent = scene.surface.closest(".board")?.getBoundingClientRect() ?? bounds;
  return {
    left: bounds.left - parent.left + view.x + position.x * view.scale,
    top: bounds.top - parent.top + view.y + position.y * view.scale,
    width: box.width * view.scale,
    height: box.height * view.scale,
    ["--sticky-scale" as string]: String(view.scale),
    ["--sticky-width" as string]: `${box.width}px`,
    ["--sticky-height" as string]: `${box.height}px`,
  };
}

export default StickyScene;
