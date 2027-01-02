import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import {
  contentBoxes,
  fromMinimap,
  minimapTransform,
  toMinimap,
  unionRects,
  type BoardContent,
  type MinimapTransform,
} from "./boardExtent";
import type { ViewPoint, ViewRect } from "./viewport";

/** The minimap size in CSS pixels (ADR-0247). */
export const MINIMAP_WIDTH = 200;
export const MINIMAP_HEIGHT = 140;

/** The shortest gap between two redraws of the cached board picture, so a busy board redraws 4 times a second. */
export const MINIMAP_REDRAW_MS = 250;

/** The browser key that keeps the minimap choice, "1" shown and "0" hidden. */
export const MINIMAP_KEY = "es-minimap";

/** Below this width the minimap starts hidden, so a phone keeps its room (0000267). */
export const MINIMAP_PHONE_WIDTH = 640;

/** The view box colour, the app's accent. */
const VIEW_STROKE = "#0969da";

/** Holds the board area the view shows, outside React state, so a pan renders nothing. */
export type ViewStore = {
  get(): ViewRect | null;
  set(rect: ViewRect | null): void;
  subscribe(listener: () => void): () => void;
};

export function createViewStore(): ViewStore {
  let rect: ViewRect | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => rect,
    set(next) {
      if (next === rect) return;
      if (next && rect && next.x === rect.x && next.y === rect.y && next.width === rect.width && next.height === rect.height) return;
      rect = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Whether the minimap shows at the start: the saved choice, else shown on a wide screen. */
export function readMinimapShown(): boolean {
  try {
    const saved = window.localStorage.getItem(MINIMAP_KEY);
    if (saved === "1") return true;
    if (saved === "0") return false;
  } catch {
    // A browser that refuses storage falls back to the screen width.
  }
  return window.innerWidth >= MINIMAP_PHONE_WIDTH;
}

export function writeMinimapShown(shown: boolean): void {
  try {
    window.localStorage.setItem(MINIMAP_KEY, shown ? "1" : "0");
  } catch {
    // The choice then lasts for this page only.
  }
}

type MinimapProps = {
  content: BoardContent;
  view: ViewStore;
  /** Centres the view on a board point at the current zoom. */
  onCentre: (point: ViewPoint) => void;
};

/**
 * The minimap: a cached picture of the board with the view box on top (ADR-0247). The picture
 * redraws at most 4 times a second when the board changes. A pan draws the picture and the box only.
 */
export function Minimap({ content, view, onCentre }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cache = useRef<{ canvas: HTMLCanvasElement | null; map: MinimapTransform | null; drawnAt: number }>({
    canvas: null,
    map: null,
    drawnAt: -Infinity,
  });
  const pressing = useRef(false);

  // Draws the cached picture, then the view box, on the visible canvas.
  const compose = useRef(() => {});
  compose.current = () => {
    const target = canvasRef.current?.getContext("2d");
    if (!target) return;
    const ratio = window.devicePixelRatio || 1;
    target.setTransform(ratio, 0, 0, ratio, 0, 0);
    target.clearRect(0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT);
    const { canvas, map } = cache.current;
    if (canvas) target.drawImage(canvas, 0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT);
    const rect = view.get();
    if (!map || !rect) return;
    const box = clampBox(toMinimap(rect, map));
    target.strokeStyle = VIEW_STROKE;
    target.lineWidth = 1.5;
    target.strokeRect(box.x, box.y, box.width, box.height);
  };

  // Redraws the cached picture, at most once per MINIMAP_REDRAW_MS.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const draw = () => {
      timer = undefined;
      cache.current.drawnAt = performance.now();
      const boxes = contentBoxes(content);
      const extent = unionRects(boxes) ?? view.get() ?? { x: 0, y: 0, width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT };
      const map = minimapTransform(extent, MINIMAP_WIDTH, MINIMAP_HEIGHT);
      cache.current.map = map;
      const ratio = window.devicePixelRatio || 1;
      let canvas = cache.current.canvas;
      if (!canvas) {
        canvas = document.createElement("canvas");
        canvas.dataset.minimap = "cache";
        cache.current.canvas = canvas;
      }
      canvas.width = Math.round(MINIMAP_WIDTH * ratio);
      canvas.height = Math.round(MINIMAP_HEIGHT * ratio);
      const context = canvas.getContext("2d");
      if (context) {
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, MINIMAP_WIDTH, MINIMAP_HEIGHT);
        for (const box of boxes) {
          const drawn = toMinimap(box, map);
          context.fillStyle = box.fill;
          // A box keeps at least one pixel, so a far sticky still shows.
          context.fillRect(drawn.x, drawn.y, Math.max(1, drawn.width), Math.max(1, drawn.height));
        }
      }
      compose.current();
    };
    const wait = cache.current.drawnAt + MINIMAP_REDRAW_MS - performance.now();
    if (wait <= 0) draw();
    else timer = setTimeout(draw, wait);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [content, view]);

  // A pan only draws the picture and the box again.
  useEffect(() => view.subscribe(() => compose.current()), [view]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(MINIMAP_WIDTH * ratio);
    canvas.height = Math.round(MINIMAP_HEIGHT * ratio);
    compose.current();
  }, []);

  function centreAt(event: ReactPointerEvent<HTMLCanvasElement>): void {
    const map = cache.current.map;
    if (!map) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const scaleX = bounds.width > 0 ? MINIMAP_WIDTH / bounds.width : 1;
    const scaleY = bounds.height > 0 ? MINIMAP_HEIGHT / bounds.height : 1;
    onCentre(fromMinimap({ x: (event.clientX - bounds.left) * scaleX, y: (event.clientY - bounds.top) * scaleY }, map));
  }

  return (
    <div className="minimap board-float">
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Minimap. Press a point to move the view there"
        style={{ width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          pressing.current = true;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          centreAt(event);
        }}
        onPointerMove={(event) => {
          if (pressing.current) centreAt(event);
        }}
        onPointerUp={() => {
          pressing.current = false;
        }}
        onPointerCancel={() => {
          pressing.current = false;
        }}
      />
    </div>
  );
}

/** Keeps the view box inside the minimap, so a view far off the board still shows an edge. */
function clampBox(box: ViewRect): ViewRect {
  const x = Math.min(MINIMAP_WIDTH - 2, Math.max(1, box.x));
  const y = Math.min(MINIMAP_HEIGHT - 2, Math.max(1, box.y));
  const right = Math.max(x + 2, Math.min(MINIMAP_WIDTH - 1, box.x + box.width));
  const bottom = Math.max(y + 2, Math.min(MINIMAP_HEIGHT - 1, box.y + box.height));
  return { x, y, width: right - x, height: bottom - y };
}
