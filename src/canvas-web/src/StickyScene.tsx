// Replaces the code that PixiJS builds from strings, which the page policy blocks (ADR-0155).
import "pixi.js/unsafe-eval";
import type { Sticky } from "@event-storming/board-model";
import {
  Application,
  Container,
  Graphics,
  Text,
  type FederatedPointerEvent,
} from "pixi.js";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createDragHandler, type DragHandler, type Point } from "./dragHandler";
import { isVisible, labelsVisible } from "./sceneCulling";
import {
  OCTAGON_CUT,
  OUTLINE_INSET,
  STICKY_TEXT_COLOUR,
  outlinePoints,
  styleForKind,
  type StickyStyle,
} from "./stickyStyles";
import {
  DEFAULT_VIEWPORT,
  centreOn,
  panBy,
  viewCentre,
  visibleRect,
  zoomAt,
  type Viewport,
} from "./viewport";

const STICKY_PADDING = 8;
const KIND_LABEL_HEIGHT = 18;
/** Outlines pale fills, such as the aggregate, against the light scene. */
const STICKY_OUTLINE = { width: 1, color: STICKY_TEXT_COLOUR, alpha: 0.35 };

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
};

/** The view controls that the scene gives to the page. */
export type SceneControls = {
  /** Moves the view by screen pixels, as a drag of empty canvas does. */
  panBy: (dx: number, dy: number) => void;
  /** Zooms by `factor` about the centre of the canvas area. */
  zoomBy: (factor: number) => void;
  /** Sets the view to DEFAULT_VIEWPORT. */
  reset: () => void;
};

/** The zoom controls plus the move to one sticky, which the pain points panel uses. */
export type SceneNavigation = SceneControls & {
  /** Centres the view on the centre of a drawn sticky at the current zoom. */
  centreOnSticky: (id: string) => void;
  /** The canvas point at the centre of the canvas area, where chat sends from (ADR-0035). */
  viewCentre: () => { x: number; y: number };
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
};

/** A started PixiJS app with the layer, the nodes drawn on it, and the drag. */
type Scene = {
  app: Application;
  layer: Container;
  nodes: Map<string, StickyNode>;
  drag: DragHandler;
  /** The view of this browser. It never enters the document. */
  view: Viewport;
  /** Whether the text labels show at the current scale. */
  labelsOn: boolean;
  onScaleChange: (scale: number) => void;
  /** False when the page passes no move handler, as for a viewer. */
  canMove: () => boolean;
};

/** The bounding box of a shape turned about its centre. */
function boundingBox(style: StickyStyle): { width: number; height: number } {
  const radians = (style.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(radians));
  const sin = Math.abs(Math.sin(radians));
  return {
    width: style.width * cos + style.height * sin,
    height: style.width * sin + style.height * cos,
  };
}

/**
 * The upright area for the labels. An upright shape uses its whole box.
 * A square turned 45 degrees holds an upright square half its box wide.
 * An octagon moves the labels in by half its corner cut, so they clear the corners.
 */
export function labelArea(style: StickyStyle): { x: number; y: number; width: number } {
  const box = boundingBox(style);
  const inset = style.rotation === 0 ? 0 : box.width / 4;
  const side = style.outline === "octagon" ? OCTAGON_CUT / 2 : 0;
  return {
    x: inset + side + STICKY_PADDING,
    y: inset + side + STICKY_PADDING,
    width: box.width - inset * 2 - side * 2 - STICKY_PADDING * 2,
  };
}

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
 * Draws the kind outline as one path inside its bounding box and places the labels upright.
 * It runs when a sticky first draws or changes kind, never once per frame.
 */
function applyStyle(entry: StickyNode, style: StickyStyle): void {
  const { shape, kindLabel, label } = entry;
  const box = boundingBox(style);
  entry.box = box;
  shape
    .clear()
    .poly(outlinePoints(style))
    .fill(style.fill)
    .stroke(STICKY_OUTLINE);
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
  entry.style = style;
}

function drawSticky(sticky: Sticky, scene: Scene): StickyNode {
  const { layer, drag } = scene;
  const entry: StickyNode = {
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
  };
  applyStyle(entry, entry.style);
  entry.kindLabel.visible = scene.labelsOn;
  entry.label.visible = scene.labelsOn;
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
    const { node } = entry;
    drag.start(sticky.id, { x: node.x, y: node.y }, layer.toLocal(event.global));
    node.cursor = "grabbing";
  });
  return entry;
}

/** Updates a drawn sticky. A sticky under drag keeps its local position. */
function updateSticky(
  entry: StickyNode,
  sticky: Sticky,
  dragged: boolean,
  labelsOn: boolean,
): void {
  if (!dragged) {
    entry.node.position.set(sticky.x, sticky.y);
  }
  const style = styleForKind(sticky.kind);
  if (entry.style !== style) {
    applyStyle(entry, style);
  }
  if (entry.label.text !== sticky.text) {
    entry.label.text = sticky.text;
  }
  entry.hasNote = sticky.note !== undefined;
  entry.noteMarker.visible = labelsOn && entry.hasNote;
}

/** Adds, updates and removes nodes so the layer matches the stickies. */
function syncScene(scene: Scene, stickies: Sticky[]): void {
  const { layer, nodes, drag } = scene;
  const seen = new Set<string>();
  stickies.forEach((sticky, index) => {
    seen.add(sticky.id);
    let entry = nodes.get(sticky.id);
    if (entry) {
      updateSticky(entry, sticky, drag.activeId() === sticky.id, scene.labelsOn);
    } else {
      entry = drawSticky(sticky, scene);
      nodes.set(sticky.id, entry);
    }
    // Keep draw order equal to list order.
    layer.addChildAt(entry.node, index);
  });
  for (const [id, { node }] of nodes) {
    if (!seen.has(id)) {
      nodes.delete(id);
      node.destroy({ children: true });
    }
  }
  cullScene(scene);
}

/** Hides each sticky outside the view and its margin. */
function cullScene({ app, nodes, view }: Scene): void {
  const bounds = visibleRect(view, app.screen.width, app.screen.height);
  for (const { node, box } of nodes.values()) {
    node.visible = isVisible(
      { x: node.x, y: node.y, width: box.width, height: box.height },
      bounds,
      view.scale,
    );
  }
}

/** Shows or hides the labels of every sticky when the scale crosses the limit. */
function updateLabels(scene: Scene): void {
  const on = labelsVisible(scene.view.scale);
  if (on === scene.labelsOn) {
    return;
  }
  scene.labelsOn = on;
  for (const { kindLabel, label, noteMarker, hasNote } of scene.nodes.values()) {
    kindLabel.visible = on;
    label.visible = on;
    noteMarker.visible = on && hasNote;
  }
}

/** Applies a new view to the layer, then culls and updates the labels. */
function setView(scene: Scene, next: Viewport): void {
  const scaleChanged = next.scale !== scene.view.scale;
  scene.view = next;
  scene.layer.position.set(next.x, next.y);
  scene.layer.scale.set(next.scale);
  updateLabels(scene);
  cullScene(scene);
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
      setView(scene, DEFAULT_VIEWPORT);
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
  };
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
    if (position) {
      nodes.get(position.id)?.node.position.set(position.x, position.y);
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
}: StickySceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [controls, setControls] = useState<SceneNavigation | null>(null);
  const onMoveRef = useRef(onMove);
  const onViewReadyRef = useRef(onViewReady);
  const onScaleChangeRef = useRef(onScaleChange);

  useEffect(() => {
    onMoveRef.current = onMove;
    onViewReadyRef.current = onViewReady;
    onScaleChangeRef.current = onScaleChange;
  }, [onMove, onViewReady, onScaleChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    let disposed = false;
    let initialised = false;
    let stopPan: (() => void) | null = null;
    const perf = new URLSearchParams(window.location.search).get("perf") === "1";
    const pixi = new Application();

    pixi
      .init({ resizeTo: container, background: "#f7f7f2", antialias: true })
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
        pixi.stage.addChild(layer);
        const drag = createDragHandler((id, position) =>
          onMoveRef.current?.(id, position),
        );
        const started: Scene = {
          app: pixi,
          layer,
          nodes: new Map(),
          drag,
          view: DEFAULT_VIEWPORT,
          labelsOn: true,
          onScaleChange: (scale) => onScaleChangeRef.current?.(scale),
          canMove: () => onMoveRef.current !== undefined,
        };
        listenForDrag(started);
        stopPan = listenForPan(started);
        pixi.renderer.on("resize", () => cullScene(started));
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

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (controls && applyViewKey(controls, event)) {
      event.preventDefault();
    }
  }

  // The region takes focus and keys. The canvas inside stays hidden from assistive tech.
  return (
    <div
      role="region"
      aria-label="Canvas view"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div ref={containerRef} className="sticky-scene" aria-hidden="true" />
    </div>
  );
}

export default StickyScene;
