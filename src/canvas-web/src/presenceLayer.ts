import { moveTrack, trackDone, trackPoint, type CursorTrack } from "./cursorEase";

/**
 * Draws the other people's cursors and the outlines of the stickies they hold, over the board
 * (ADR-0209). The layer is plain DOM above the canvas, so board images, which draw from the shared
 * renderer, never show it. Assistive tech skips it: the edit menu, the sticky list, and the live
 * region say the same in text. The layer writes styles straight to its nodes, so a cursor move
 * renders nothing in React.
 */

export interface LayerView {
  x: number;
  y: number;
  scale: number;
}

/** A cursor in board units. */
export interface LayerCursor {
  clientId: number;
  name: string;
  colour: string;
  x: number;
  y: number;
}

/** A held sticky's box in board units, with its holder. */
export interface LayerOutline {
  stickyId: string;
  name: string;
  colour: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PresenceLayer {
  setView(view: LayerView): void;
  setCursors(cursors: readonly LayerCursor[]): void;
  setOutlines(outlines: readonly LayerOutline[]): void;
  destroy(): void;
}

export interface PresenceLayerOptions {
  reducedMotion: () => boolean;
  now?: () => number;
  requestFrame?: (run: () => void) => number;
  cancelFrame?: (handle: number) => void;
}

const SVG = "http://www.w3.org/2000/svg";

/** The arrow of a cursor, drawn in the person's colour with a white edge. */
function cursorArrow(colour: string): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "22");
  svg.setAttribute("viewBox", "0 0 18 22");
  svg.classList.add("live-cursor-arrow");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", "M1 1 L1 18 L5.5 13.8 L9 21 L12 19.6 L8.6 12.6 L15 12.6 Z");
  path.setAttribute("fill", colour);
  path.setAttribute("stroke", "#ffffff");
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("stroke-linejoin", "round");
  svg.appendChild(path);
  return svg;
}

/** A small padlock, so a held sticky never reads by its colour alone. */
function lockIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("width", "11");
  svg.setAttribute("height", "12");
  svg.setAttribute("viewBox", "0 0 11 12");
  svg.classList.add("live-outline-lock");
  const body = document.createElementNS(SVG, "rect");
  body.setAttribute("x", "1");
  body.setAttribute("y", "5");
  body.setAttribute("width", "9");
  body.setAttribute("height", "6.5");
  body.setAttribute("rx", "1.2");
  body.setAttribute("fill", "currentColor");
  const shackle = document.createElementNS(SVG, "path");
  shackle.setAttribute("d", "M3 5 V3.6 A2.5 2.5 0 0 1 8 3.6 V5");
  shackle.setAttribute("fill", "none");
  shackle.setAttribute("stroke", "currentColor");
  shackle.setAttribute("stroke-width", "1.5");
  svg.append(body, shackle);
  return svg;
}

interface CursorNode {
  element: HTMLDivElement;
  arrow: SVGPathElement;
  label: HTMLSpanElement;
  track: CursorTrack | null;
  colour: string;
}

export function createPresenceLayer(host: HTMLElement, options: PresenceLayerOptions): PresenceLayer {
  const now = options.now ?? (() => performance.now());
  const requestFrame = options.requestFrame ?? ((run) => requestAnimationFrame(run));
  const cancelFrame = options.cancelFrame ?? ((handle) => cancelAnimationFrame(handle));
  const root = document.createElement("div");
  root.className = "live-layer";
  root.setAttribute("aria-hidden", "true");
  root.dataset.testid = "live-layer";
  host.appendChild(root);
  const outlineRoot = document.createElement("div");
  const cursorRoot = document.createElement("div");
  root.append(outlineRoot, cursorRoot);

  let view: LayerView = { x: 0, y: 0, scale: 1 };
  const cursors = new Map<number, CursorNode>();
  const outlines = new Map<string, { element: HTMLDivElement; box: LayerOutline }>();
  let frame: number | null = null;

  function placeCursor(node: CursorNode, at: number): void {
    if (!node.track) return;
    const point = trackPoint(node.track, at);
    const left = view.x + point.x * view.scale;
    const top = view.y + point.y * view.scale;
    node.element.style.transform = `translate(${left}px, ${top}px)`;
  }

  function placeOutline(element: HTMLDivElement, box: LayerOutline): void {
    element.style.transform = `translate(${view.x + box.x * view.scale}px, ${view.y + box.y * view.scale}px)`;
    element.style.width = `${box.width * view.scale}px`;
    element.style.height = `${box.height * view.scale}px`;
  }

  function tick(): void {
    frame = null;
    const at = now();
    let moving = false;
    for (const node of cursors.values()) {
      placeCursor(node, at);
      if (node.track && !trackDone(node.track, at)) moving = true;
    }
    if (moving) frame = requestFrame(tick);
  }

  function animate(): void {
    if (frame === null) frame = requestFrame(tick);
  }

  return {
    setView(next) {
      view = next;
      const at = now();
      for (const node of cursors.values()) placeCursor(node, at);
      for (const { element, box } of outlines.values()) placeOutline(element, box);
    },
    setCursors(next) {
      const at = now();
      const keep = new Set<number>();
      for (const cursor of next) {
        keep.add(cursor.clientId);
        let node = cursors.get(cursor.clientId);
        if (!node) {
          const element = document.createElement("div");
          element.className = "live-cursor";
          const svg = cursorArrow(cursor.colour);
          const label = document.createElement("span");
          label.className = "live-cursor-name";
          element.append(svg, label);
          cursorRoot.appendChild(element);
          node = { element, arrow: svg.firstChild as SVGPathElement, label, track: null, colour: cursor.colour };
          cursors.set(cursor.clientId, node);
        }
        if (node.label.textContent !== cursor.name) node.label.textContent = cursor.name;
        if (node.colour !== cursor.colour || !node.label.style.backgroundColor) {
          node.colour = cursor.colour;
          node.arrow.setAttribute("fill", cursor.colour);
          node.label.style.backgroundColor = cursor.colour;
        }
        const target = node.track?.to;
        if (!target || target.x !== cursor.x || target.y !== cursor.y) {
          node.track = moveTrack(node.track, { x: cursor.x, y: cursor.y }, at, options.reducedMotion());
        }
        placeCursor(node, at);
      }
      for (const [id, node] of cursors) {
        if (keep.has(id)) continue;
        node.element.remove();
        cursors.delete(id);
      }
      animate();
    },
    setOutlines(next) {
      const keep = new Set<string>();
      for (const box of next) {
        keep.add(box.stickyId);
        let entry = outlines.get(box.stickyId);
        if (!entry) {
          const element = document.createElement("div");
          element.className = "live-outline";
          const tag = document.createElement("span");
          tag.className = "live-outline-tag";
          tag.append(lockIcon(), document.createElement("span"));
          element.appendChild(tag);
          outlineRoot.appendChild(element);
          entry = { element, box };
          outlines.set(box.stickyId, entry);
        }
        entry.box = box;
        entry.element.style.borderColor = box.colour;
        entry.element.dataset.holder = box.name;
        const tag = entry.element.firstChild as HTMLSpanElement;
        tag.style.backgroundColor = box.colour;
        const name = tag.lastChild as HTMLSpanElement;
        if (name.textContent !== box.name) name.textContent = box.name;
        placeOutline(entry.element, box);
      }
      for (const [id, entry] of outlines) {
        if (keep.has(id)) continue;
        entry.element.remove();
        outlines.delete(id);
      }
    },
    destroy() {
      if (frame !== null) cancelFrame(frame);
      frame = null;
      root.remove();
    },
  };
}
