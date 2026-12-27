// Replaces the code that PixiJS builds from strings, which the page policy blocks (ADR-0155).
import "pixi.js/unsafe-eval";
import { isStickyKind, type Sticky, type StickyKind } from "@event-storming/board-model";
import {
  Application,
  CanvasSource,
  Container,
  Graphics,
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
  type CSSProperties,
  type DragEvent as ReactDragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { KIND_DRAG_TYPE } from "./boardDrag";
import { createDragHandler, type DragHandler, type Point } from "./dragHandler";
import { isVisible, labelsVisible } from "./sceneCulling";
import {
  buildShadowAtlas,
  createShadowCanvas,
  shadowKey,
  writeShadows,
  type PlacedShadow,
  type ShadowAtlas,
} from "./stickyShadow";
import {
  KIND_LABEL_HEIGHT,
  OUTLINE_INSET,
  STICKY_STYLES,
  STICKY_TEXT_COLOUR,
  boundingBox,
  labelArea,
  outlinePoints,
  styleForKind,
  type StickyStyle,
} from "./stickyStyles";
import {
  DEFAULT_VIEWPORT,
  centreOn,
  fitRect,
  panBy,
  screenToWorld,
  viewCentre,
  visibleRect,
  zoomAt,
  type ViewInsets,
  type ViewPoint,
  type Viewport,
} from "./viewport";

export { labelArea };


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

const KIND_LABEL_STYLE = {
  fontFamily: "system-ui, sans-serif",
  fontSize: 12,
  fontWeight: "700",
  fill: STICKY_TEXT_COLOUR,
} as const;

/** The text of the marker on a sticky with a technology note. */
export const NOTE_MARKER_LABEL = "T";

/** The side of the square note marker, in canvas pixels. */
const NOTE_MARKER_SIZE = 16;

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
} as const;

type StickySceneProps = {
  stickies: Sticky[];
  /** Writes the end position of a drag. */
  onMove?: (id: string, position: Point) => void;
  /** Gives the page the view controls once the scene runs, and null when it stops. */
  onViewReady?: (controls: SceneNavigation | null) => void;
  /** Reports the scale at the start and after each change. */
  onScaleChange?: (scale: number) => void;
  /**
   * Creates a sticky at a canvas point: a double-click on empty board, or a kind dropped from the tool rail.
   * Without it, as for a viewer, the board ignores both.
   */
  onCreateAt?: (point: ViewPoint, kind?: StickyKind) => void;
  /** The selected sticky, which shows the accent edge and carries the overlay. */
  selectedId?: string | null;
  /** The sticky whose text is open on the board. The scene hides its drawn text meanwhile. */
  editingId?: string | null;
  /**
   * Selects a sticky on a press, or clears the selection with null on a press of empty board.
   * Without it, as for a viewer, nothing selects.
   */
  onSelect?: (id: string | null) => void;
  /** Opens a sticky's text on the board: a double-click on it, or Enter with it selected. */
  onEdit?: (id: string) => void;
  /** The edit menu, the text field, and the key hint, laid over the selected sticky. */
  overlay?: ReactNode;
  /** Takes the Canvas view region, so the page can give it focus back. */
  regionRef?: Ref<HTMLDivElement>;
};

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
  /** The canvas point at the centre of the canvas area, where chat sends from (ADR-0035). */
  viewCentre: () => { x: number; y: number };
  /** Shows every sticky in the area the chrome leaves clear, at 100% at most. With no sticky, it resets the view. */
  fit: () => void;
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

/** The name of the frame timing measure that the performance suites read. */
const RENDER_MEASURE = "canvas-render";
const RENDER_MARK = "canvas-render-start";

/** The drawn sticky, its shape, and its labels, kept so updates reuse them. */
type StickyNode = {
  id: string;
  node: Container;
  shape: Graphics;
  kindLabel: Text;
  label: Text;
  /** The "T" tag that marks a sticky with a technology note. */
  noteMarker: Container;
  /** Whether the sticky holds a note. The marker shows only with the labels. */
  hasNote: boolean;
  style: StickyStyle;
  /** The width and height of the shape box, kept for culling. */
  box: { width: number; height: number };
  /** Whether the shape shows the selected edge. */
  selected: boolean;
  /** Whether the shadow is the deeper one of a drag. */
  lifted: boolean;
};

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
  /** The element behind the canvas. Its CSS background draws the dot grid (ADR-0183). */
  surface: HTMLElement;
  /** True once the scene changed since the last frame it drew. */
  dirty: boolean;
  nodes: Map<string, StickyNode>;
  drag: DragHandler;
  /** The view of this browser. It never enters the document. */
  view: Viewport;
  /** Whether the text labels show at the current scale. */
  labelsOn: boolean;
  onScaleChange: (scale: number) => void;
  /** False when the page passes no move handler, as for a viewer. */
  canMove: () => boolean;
  /** Selects a sticky, or clears the selection with null. It does nothing for a viewer. */
  select: (id: string | null) => void;
  /** Every shadow on show, drawn from one atlas. Null where the browser has no 2D canvas. */
  shadows: SceneShadows | null;
  /** True once a sticky moved, culled, or changed kind or drag state since the shadows were written. */
  shadowsDirty: boolean;
  /** The selected sticky and the one whose text is open, as the page last gave them. */
  selectedId: string | null;
  editingId: string | null;
  /** Tells the overlay that the view or a dragged sticky moved. */
  onFrame: () => void;
};

/** The width that an outline cuts from the top-right corner of its box. */
function topRightCut(style: StickyStyle): number {
  switch (style.outline) {
    case "arrow":
    case "cut-top":
    case "hexagon":
      return OUTLINE_INSET;
    case "octagon":
      return 0;
    case "rectangle":
    case "rounded":
      return 0;
  }
}

/**
 * The rectangle of the note marker in the node's own pixels.
 * It sits in the top-right corner of the upright label area, inside the outline.
 */
export function noteMarkerRect(style: StickyStyle): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  const area = labelArea(style);
  return {
    x: area.x + area.width - NOTE_MARKER_SIZE - topRightCut(style),
    y: area.y,
    width: NOTE_MARKER_SIZE,
    height: NOTE_MARKER_SIZE,
  };
}

/** Draws the "T" tag. Its text is fixed, so a note never reaches the scene. */
function createNoteMarker(): Container {
  const marker = new Container();
  const tag = new Graphics()
    .rect(0, 0, NOTE_MARKER_SIZE, NOTE_MARKER_SIZE)
    .fill(NOTE_MARKER_FILL)
    .stroke(STICKY_OUTLINE);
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
  const atlas = buildShadowAtlas(Object.values(STICKY_STYLES), createShadowCanvas);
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
    for (const entry of scene.nodes.values()) {
      if (!entry.node.visible) continue;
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

/** Draws the outline path with the thin edge, or the accent edge when the sticky is selected. */
function drawShape(entry: StickyNode): void {
  entry.shape
    .clear()
    .poly(outlinePoints(entry.style))
    .fill(entry.style.fill)
    .stroke(entry.selected ? SELECTED_EDGE : STICKY_OUTLINE);
}

/**
 * Draws the kind outline as one path inside its bounding box and places the labels upright.
 * It runs when a sticky first draws or changes kind, never once per frame.
 */
function applyStyle(scene: Scene, entry: StickyNode, style: StickyStyle): void {
  const { shape, kindLabel, label } = entry;
  const box = boundingBox(style);
  entry.box = box;
  entry.style = style;
  drawShape(entry);
  placeShadow(scene);
  shape.pivot.set(style.width / 2, style.height / 2);
  shape.position.set(box.width / 2, box.height / 2);
  shape.angle = style.rotation;

  const area = labelArea(style);
  kindLabel.text = style.name;
  kindLabel.position.set(area.x, area.y);
  label.position.set(area.x, area.y + KIND_LABEL_HEIGHT);
  label.style.wordWrapWidth = area.width;
  const marker = noteMarkerRect(style);
  entry.noteMarker.position.set(marker.x, marker.y);
}

function drawSticky(sticky: Sticky, scene: Scene): StickyNode {
  const { stickyLayer: layer, drag } = scene;
  const entry: StickyNode = {
    id: sticky.id,
    node: new Container({
      x: sticky.x,
      y: sticky.y,
      eventMode: "static",
      cursor: "grab",
    }),
    shape: new Graphics(),
    kindLabel: new Text({ text: "", style: KIND_LABEL_STYLE }),
    label: new Text({ text: sticky.text, style: STICKY_TEXT_STYLE }),
    noteMarker: createNoteMarker(),
    hasNote: sticky.note !== undefined,
    style: styleForKind(sticky.kind),
    box: { width: 0, height: 0 },
    selected: sticky.id === scene.selectedId,
    lifted: false,
  };
  applyStyle(scene, entry, entry.style);
  entry.kindLabel.visible = scene.labelsOn;
  entry.label.visible = scene.labelsOn && sticky.id !== scene.editingId;
  entry.noteMarker.visible = scene.labelsOn && entry.hasNote;
  entry.node.addChild(entry.shape, entry.kindLabel, entry.label, entry.noteMarker);
  entry.node.on("pointerdown", (event: FederatedPointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    // A viewer cannot move stickies, so the stage pans instead.
    if (!scene.canMove()) {
      return;
    }
    // The stage pans on pointer down, so a sticky keeps the event.
    event.stopPropagation();
    scene.select(sticky.id);
    const { node } = entry;
    drag.start(sticky.id, { x: node.x, y: node.y }, layer.toLocal(event.global));
    node.cursor = "grabbing";
    entry.lifted = true;
    placeShadow(scene);
    requestRender(scene);
  });
  return entry;
}

/** Shows the selected edge on one sticky and hides the drawn text of the one under edit. */
function markStickies(scene: Scene): void {
  for (const entry of scene.nodes.values()) {
    const selected = entry.id === scene.selectedId;
    if (entry.selected !== selected) {
      entry.selected = selected;
      drawShape(entry);
    }
    entry.label.visible = scene.labelsOn && entry.id !== scene.editingId;
  }
  requestRender(scene);
}

/** Updates a drawn sticky. A sticky under drag keeps its local position. */
function updateSticky(
  scene: Scene,
  entry: StickyNode,
  sticky: Sticky,
  dragged: boolean,
  labelsOn: boolean,
): void {
  if (!dragged) {
    entry.node.position.set(sticky.x, sticky.y);
    placeShadow(scene);
  }
  const style = styleForKind(sticky.kind);
  if (entry.style !== style) {
    applyStyle(scene, entry, style);
  }
  if (entry.label.text !== sticky.text) {
    entry.label.text = sticky.text;
  }
  entry.hasNote = sticky.note !== undefined;
  entry.noteMarker.visible = labelsOn && entry.hasNote;
}

/** Adds, updates and removes nodes so the layer matches the stickies. */
function syncScene(scene: Scene, stickies: Sticky[]): void {
  const { stickyLayer: layer, nodes, drag } = scene;
  const seen = new Set<string>();
  stickies.forEach((sticky, index) => {
    seen.add(sticky.id);
    let entry = nodes.get(sticky.id);
    if (entry) {
      updateSticky(scene, entry, sticky, drag.activeId() === sticky.id, scene.labelsOn);
    } else {
      entry = drawSticky(sticky, scene);
      nodes.set(sticky.id, entry);
    }
    // Keep draw order equal to list order. A move in PixiJS walks the children, so an unmoved node stays.
    if (layer.children[index] !== entry.node) layer.addChildAt(entry.node, index);
  });
  for (const [id, { node }] of nodes) {
    if (!seen.has(id)) {
      nodes.delete(id);
      node.destroy({ children: true });
    }
  }
  cullScene(scene);
  requestRender(scene);
  scene.onFrame();
}

/** Hides each sticky outside the view and its margin. */
function cullScene(scene: Scene): void {
  const { app, nodes, view } = scene;
  const bounds = visibleRect(view, app.screen.width, app.screen.height);
  for (const entry of nodes.values()) {
    const { node, box } = entry;
    node.visible = isVisible(
      { x: node.x, y: node.y, width: box.width, height: box.height },
      bounds,
      view.scale,
    );
  }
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
    const { id, kindLabel, label, noteMarker, hasNote } = entry;
    kindLabel.visible = on;
    label.visible = on && id !== scene.editingId;
    noteMarker.visible = on && hasNote;
  }
  placeShadow(scene);
}

/**
 * Moves the dot grid with the view, and hides it where the dots would crowd. The grid is a CSS
 * background behind a transparent canvas, so it repaints only when the view moves. A PixiJS
 * sprite would draw it again on every frame, which costs a software renderer most of its time.
 */
function placeGrid(scene: Scene): void {
  const { surface, view } = scene;
  const size = GRID_SPACING * view.scale;
  surface.style.setProperty("--grid-size", `${size}px`);
  surface.style.setProperty("--grid-x", `${view.x}px`);
  surface.style.setProperty("--grid-y", `${view.y}px`);
  surface.dataset.grid = view.scale >= GRID_MIN_SCALE ? "on" : "off";
}

/** The canvas box of every drawn sticky together, or null with no sticky. */
function stickyBounds(nodes: Map<string, StickyNode>): { x: number; y: number; width: number; height: number } | null {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const { node, box } of nodes.values()) {
    left = Math.min(left, node.x);
    top = Math.min(top, node.y);
    right = Math.max(right, node.x + box.width);
    bottom = Math.max(bottom, node.y + box.height);
  }
  return left === Infinity ? null : { x: left, y: top, width: right - left, height: bottom - top };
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

/** Applies a new view to the layer, then culls and updates the labels. */
function setView(scene: Scene, next: Viewport): void {
  const scaleChanged = next.scale !== scene.view.scale;
  scene.view = next;
  scene.layer.position.set(next.x, next.y);
  scene.layer.scale.set(next.scale);
  requestRender(scene);
  placeGrid(scene);
  updateLabels(scene);
  cullScene(scene);
  scene.onFrame();
  if (scaleChanged) {
    scene.onScaleChange(next.scale);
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
    viewCentre() {
      const { width, height } = scene.app.screen;
      return viewCentre(scene.view, width, height);
    },
    fit() {
      const bounds = stickyBounds(scene.nodes);
      const { width, height } = scene.app.screen;
      setView(scene, bounds ? fitRect(scene.view, bounds, width, height, FIT_INSETS) : HOME_VIEWPORT);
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

/** Pans on a pointer drag. A sticky stops a left press of its own. */
function listenForPan(scene: Scene): () => void {
  const { app } = scene;
  let last: Point | null = null;
  const start = (event: FederatedPointerEvent) => {
    // A left press on empty board clears the selection. A sticky stops its own press first.
    if (event.button === 0) scene.select(null);
    if (isPanButton(event.button)) {
      last = { x: event.global.x, y: event.global.y };
    }
  };
  const move = (event: FederatedPointerEvent) => {
    if (!last) {
      return;
    }
    const { x, y } = event.global;
    if (Number.isFinite(x) && Number.isFinite(y)) {
      setView(scene, panBy(scene.view, x - last.x, y - last.y));
      last = { x, y };
    }
  };
  const end = () => {
    last = null;
  };
  app.stage.on("pointerdown", start);
  app.stage.on("pointermove", move);
  app.stage.on("pointerup", end);
  app.stage.on("pointerupoutside", end);

  const canvas = app.canvas;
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
      setView(scene, zoomAt(scene.view, point, factor));
    } else {
      setView(scene, panBy(scene.view, -deltaX, -deltaY));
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
    app.stage.off("pointerdown", start);
    app.stage.off("pointermove", move);
    app.stage.off("pointerup", end);
    app.stage.off("pointerupoutside", end);
    canvas.removeEventListener("wheel", onWheel);
    canvas.removeEventListener("contextmenu", onContextMenu);
    canvas.removeEventListener("mousedown", onMouseDown);
  };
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
    const position = drag.move(layer.toLocal(event.global));
    const entry = position ? nodes.get(position.id) : undefined;
    if (position && entry) {
      entry.node.position.set(position.x, position.y);
      placeShadow(scene);
    }
    if (position) {
      requestRender(scene);
      scene.onFrame();
    }
  });
  const endDrag = (event: FederatedPointerEvent) => {
    const id = drag.activeId();
    if (id === null) {
      return;
    }
    const entry = nodes.get(id);
    if (entry) {
      entry.node.cursor = "grab";
      entry.lifted = false;
      placeShadow(scene);
      requestRender(scene);
    }
    drag.end(layer.toLocal(event.global));
  };
  app.stage.on("pointerup", endDrag);
  app.stage.on("pointerupoutside", endDrag);
}

/** Draws the stickies with PixiJS. Renders nothing if WebGL is unavailable. */
export function StickyScene({
  stickies,
  onMove,
  onViewReady,
  onScaleChange,
  onCreateAt,
  selectedId = null,
  editingId = null,
  onSelect,
  onEdit,
  overlay,
  regionRef,
}: StickySceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [controls, setControls] = useState<SceneNavigation | null>(null);
  // Counts the view and drag steps, so the overlay renders again and follows its sticky.
  const [, setFrame] = useState(0);
  const onMoveRef = useRef(onMove);
  const onViewReadyRef = useRef(onViewReady);
  const onScaleChangeRef = useRef(onScaleChange);
  const onCreateAtRef = useRef(onCreateAt);
  const onSelectRef = useRef(onSelect);
  const onEditRef = useRef(onEdit);

  useEffect(() => {
    onMoveRef.current = onMove;
    onViewReadyRef.current = onViewReady;
    onScaleChangeRef.current = onScaleChange;
    onCreateAtRef.current = onCreateAt;
    onSelectRef.current = onSelect;
    onEditRef.current = onEdit;
  }, [onMove, onViewReady, onScaleChange, onCreateAt, onSelect, onEdit]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    let disposed = false;
    let initialised = false;
    let stopPan: (() => void) | null = null;
    let stopDoubleClick: (() => void) | null = null;
    const perf = new URLSearchParams(window.location.search).get("perf") === "1";
    const pixi = new Application();

    pixi
      // The canvas stays transparent, so the CSS grid and board colour behind it show through.
      .init({ resizeTo: container, backgroundAlpha: 0, antialias: true })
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
        layer.addChild(shadowLayer, stickyLayer);
        pixi.stage.addChild(layer);
        const drag = createDragHandler((id, position) =>
          onMoveRef.current?.(id, position),
        );
        const started: Scene = {
          app: pixi,
          layer,
          shadowLayer,
          stickyLayer,
          surface: container,
          dirty: true,
          nodes: new Map(),
          drag,
          view: HOME_VIEWPORT,
          labelsOn: true,
          onScaleChange: (scale) => onScaleChangeRef.current?.(scale),
          canMove: () => onMoveRef.current !== undefined,
          select: (id) => onSelectRef.current?.(id),
          shadows: startShadows(shadowLayer, pixi.renderer),
          shadowsDirty: true,
          selectedId: null,
          editingId: null,
          // Only a selection shows an overlay, so an idle board renders nothing in React on a pan.
          onFrame: () => {
            if (started.selectedId !== null) setFrame((count) => count + 1);
          },
        };
        listenForDrag(started);
        stopPan = listenForPan(started);
        // The app draws on every tick by default. The scene draws only after a change instead.
        pixi.ticker.remove(pixi.render, pixi);
        pixi.ticker.add(() => {
          if (!started.dirty) return;
          started.dirty = false;
          writeSceneShadows(started);
          pixi.render();
        });
        pixi.renderer.on("resize", () => {
          cullScene(started);
          requestRender(started);
        });
        layer.position.set(HOME_VIEWPORT.x, HOME_VIEWPORT.y);
        placeGrid(started);
        // A double-click on empty board creates a sticky there, and one on a sticky opens its text (ADR-0184).
        const onDoubleClick = (event: MouseEvent) => {
          const point = canvasPointAt(started, event.clientX, event.clientY);
          if (!point) return;
          const hit = stickyAt(started.nodes, point);
          if (hit !== null) {
            onEditRef.current?.(hit);
            return;
          }
          onCreateAtRef.current?.(point);
        };
        pixi.canvas.addEventListener("dblclick", onDoubleClick);
        stopDoubleClick = () => pixi.canvas.removeEventListener("dblclick", onDoubleClick);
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
    if (!scene) return;
    scene.selectedId = selectedId;
    scene.editingId = editingId;
    markStickies(scene);
  }, [scene, stickies, selectedId, editingId]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    // Keys from the overlay's own controls bubble through the region, so only the region's own keys count.
    if (event.target !== event.currentTarget) return;
    // Enter opens the selected sticky's text, and Escape clears the selection (ADR-0184).
    if (selectedId !== null && onEdit && event.key === "Enter") {
      event.preventDefault();
      onEdit(selectedId);
      return;
    }
    if (selectedId !== null && onSelect && event.key === "Escape") {
      event.preventDefault();
      onSelect(null);
      return;
    }
    if (controls && applyViewKey(controls, event)) {
      event.preventDefault();
    }
  }

  // A kind from the tool rail may drop here. Any other drag keeps the browser default.
  function handleDragOver(event: ReactDragEvent<HTMLDivElement>): void {
    if (!onCreateAt || !event.dataTransfer.types.includes(KIND_DRAG_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }

  function handleDrop(event: ReactDragEvent<HTMLDivElement>): void {
    const kind = event.dataTransfer.getData(KIND_DRAG_TYPE);
    if (!onCreateAt || !scene || !isStickyKind(kind)) return;
    event.preventDefault();
    const point = canvasPointAt(scene, event.clientX, event.clientY);
    if (point) onCreateAt(point, kind);
  }

  const frame = scene && overlay ? overlayFrame(scene, stickies, selectedId) : null;

  // The region takes focus and keys. The canvas inside stays hidden from assistive tech.
  // The overlay follows the region, so Tab from the region reaches the edit menu next.
  return (
    <>
      <div
        ref={regionRef}
        role="region"
        aria-label="Canvas view"
        className="canvas-view"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
      >
        <div ref={containerRef} className="sticky-scene" aria-hidden="true" />
      </div>
      {frame && (
        <div className="sticky-overlay" style={frame}>
          {overlay}
        </div>
      )}
    </>
  );
}

/**
 * Places the overlay over the selected sticky, in screen pixels relative to the board.
 * A sticky under drag gives its drawn position, which the document only takes at the drop.
 * The custom properties let the text field scale with the view.
 */
function overlayFrame(scene: Scene, stickies: Sticky[], selectedId: string | null): CSSProperties | null {
  if (selectedId === null) return null;
  const sticky = stickies.find((known) => known.id === selectedId);
  if (!sticky) return null;
  const entry = scene.nodes.get(selectedId);
  const dragged = scene.drag.activeId() === selectedId && entry;
  const position = dragged ? { x: entry.node.x, y: entry.node.y } : { x: sticky.x, y: sticky.y };
  const style = styleForKind(sticky.kind);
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
