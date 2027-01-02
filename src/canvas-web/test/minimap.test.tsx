// 0000241 REQ-001 and REQ-002 (ADR-0247): zoom to fit over every board kind, the fit keys, and the minimap.
import { addFrame, addItem, addSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contentBoxes, fitShortcut, fromMinimap, minimapTransform, toMinimap, unionRects } from "../src/boardExtent";
import { createViewStore, Minimap, MINIMAP_HEIGHT, MINIMAP_KEY, MINIMAP_WIDTH } from "../src/Minimap";
import { FIT_INSETS } from "../src/StickyScene";
import { createSession, renderBoard, sceneKit } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);

/** A 2D context that records the boxes it fills and strokes. */
function recordContext() {
  const fills: Array<{ x: number; y: number; width: number; height: number; fill: string }> = [];
  const strokes: Array<{ x: number; y: number; width: number; height: number }> = [];
  const context = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    setTransform: () => undefined,
    clearRect: () => undefined,
    drawImage: () => undefined,
    fillRect(x: number, y: number, width: number, height: number) {
      fills.push({ x, y, width, height, fill: String(context.fillStyle) });
    },
    strokeRect(x: number, y: number, width: number, height: number) {
      strokes.push({ x, y, width, height });
    },
  };
  // Any other call, as from the scene's shadow canvas, does nothing.
  const lenient = new Proxy(context, {
    get: (target, key) => (key in target ? target[key as keyof typeof target] : () => ({ data: new Uint8ClampedArray(4), width: 1 })),
  });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement, type: string) {
    return type === "2d" && (this.closest(".minimap") || !this.isConnected) ? lenient : null;
  } as never);
  return { fills, strokes };
}

/** The screen point that a canvas point shows at, from the layer's place and scale. */
function shownAt(x: number, y: number) {
  const layer = kit.layer();
  return { x: layer.position.x + x * layer.scale.x, y: layer.position.y + y * layer.scale.x };
}

const CLEAR_CENTRE = {
  x: FIT_INSETS.left + (800 - FIT_INSETS.left - FIT_INSETS.right) / 2,
  y: FIT_INSETS.top + (600 - FIT_INSETS.top - FIT_INSETS.bottom) / 2,
};

beforeEach(() => {
  pixi.fake?.apps.splice(0);
  window.localStorage.removeItem(MINIMAP_KEY);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.removeItem(MINIMAP_KEY);
});

describe("0000241 REQ-001 zoom to fit", () => {
  it("AC-1: Zoom to fit shows a sticky and a far shape together", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    const shape = addItem(session.doc, { type: "shape", shape: "rectangle", x: 3000, y: 2000, width: 200, height: 100 });
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Zoom to fit" }));
    const start = shownAt(0, 0);
    const end = shownAt(shape.x + shape.width, shape.y + shape.height);
    expect(start.x).toBeGreaterThanOrEqual(FIT_INSETS.left - 1);
    expect(start.y).toBeGreaterThanOrEqual(FIT_INSETS.top - 1);
    expect(end.x).toBeLessThanOrEqual(800 - FIT_INSETS.right + 1);
    expect(end.y).toBeLessThanOrEqual(600 - FIT_INSETS.bottom + 1);
  });

  it("AC-2: Shift+2 centres the selection at 100% at most, and Shift+1 fits the board", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Far", kind: "domain-event", x: 2000, y: 1200 });
    addFrame(session.doc, { name: "Area", x: -800, y: -400, width: 400, height: 300 });
    await renderBoard(session);
    const region = screen.getByRole("region", { name: "Canvas view" });
    // Select the near sticky with a press, then move the view far away.
    kit.press(kit.node(0), kit.screenOf(10, 10));
    kit.release(kit.screenOf(10, 10));
    for (let step = 0; step < 10; step += 1) fireEvent.keyDown(region, { key: "ArrowRight", shiftKey: true });
    fireEvent.keyDown(region, { key: "@", code: "Digit2", shiftKey: true });
    expect(kit.layer().scale.x).toBe(1);
    const box = contentBoxes({ stickies: [{ id: "a", text: "", kind: "domain-event", x: 0, y: 0, createdAt: "" } as never], items: [], frames: [] })[0]!;
    const centre = shownAt(box.width / 2, box.height / 2);
    expect(Math.abs(centre.x - CLEAR_CENTRE.x)).toBeLessThan(1);
    expect(Math.abs(centre.y - CLEAR_CENTRE.y)).toBeLessThan(1);

    fireEvent.keyDown(region, { key: "!", code: "Digit1", shiftKey: true });
    expect(kit.layer().scale.x).toBeLessThan(1);
    expect(shownAt(-800, -400).x).toBeGreaterThanOrEqual(FIT_INSETS.left - 1);
    expect(shownAt(-800, -400).y).toBeGreaterThanOrEqual(FIT_INSETS.top - 1);
  });

  it("AC-3: the fit keys need Shift alone, and a key from a text field leaves the view", async () => {
    expect(fitShortcut({ code: "Digit1", shiftKey: true, ctrlKey: false, metaKey: false, altKey: false })).toBe("board");
    expect(fitShortcut({ code: "Digit2", shiftKey: true, ctrlKey: false, metaKey: false, altKey: false })).toBe("selection");
    expect(fitShortcut({ code: "Digit1", shiftKey: true, ctrlKey: true, metaKey: false, altKey: false })).toBeNull();
    expect(fitShortcut({ code: "Digit1", shiftKey: false, ctrlKey: false, metaKey: false, altKey: false })).toBeNull();

    const session = createSession();
    addSticky(session.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Far", kind: "domain-event", x: 3000, y: 2000 });
    await renderBoard(session);
    const region = screen.getByRole("region", { name: "Canvas view" });
    const field = document.createElement("input");
    region.appendChild(field);
    const level = screen.getByRole("button", { name: /^Reset view, zoom level/ });
    fireEvent.keyDown(field, { key: "!", code: "Digit1", shiftKey: true });
    expect(level.textContent).toBe("100%");
    fireEvent.keyDown(region, { key: "!", code: "Digit1", shiftKey: true });
    expect(level.textContent).not.toBe("100%");
  });
});

describe("0000241 REQ-002 the minimap", () => {
  it("AC-1: the minimap draws a box for each sticky, item, and frame, and the view box", async () => {
    const { fills, strokes } = recordContext();
    const stickies = [{ id: "s", text: "A", kind: "domain-event", x: 0, y: 0, createdAt: "" } as never];
    const items = [addItem(createSession().doc, { type: "shape", shape: "circle", x: 1000, y: 600, width: 100, height: 100 })];
    const frames = [{ id: "f", name: "F", x: -200, y: -200, width: 300, height: 300, createdAt: "" } as never];
    const view = createViewStore();
    view.set({ x: 0, y: 0, width: 800, height: 600 });
    render(<Minimap content={{ stickies, items, frames }} view={view} onCentre={() => undefined} />);
    expect(screen.getByRole("img", { name: /Minimap/ })).toBeTruthy();
    expect(fills).toHaveLength(3);
    const map = minimapTransform(unionRects(contentBoxes({ stickies, items, frames }))!, MINIMAP_WIDTH, MINIMAP_HEIGHT);
    expect(fills[1]).toMatchObject({ x: toMinimap(items[0]!, map).x });
    expect(strokes.at(-1)).toMatchObject({ x: toMinimap({ x: 0, y: 0, width: 800, height: 600 }, map).x });
    // A pan draws the view box again and leaves the cached boxes.
    act(() => view.set({ x: 100, y: 0, width: 800, height: 600 }));
    expect(fills).toHaveLength(3);
    expect(strokes.at(-1)!.x).toBeCloseTo(toMinimap({ x: 100, y: 0, width: 800, height: 600 }, map).x);
  });

  it("AC-2: a press on the bottom-right corner centres the view on the matching board point", async () => {
    recordContext();
    const session = createSession();
    addSticky(session.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    addItem(session.doc, { type: "shape", shape: "rectangle", x: 3000, y: 2000, width: 200, height: 100 });
    await renderBoard(session);
    const map = screen.getByRole("img", { name: /Minimap/ });
    vi.spyOn(map, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ x: 0, y: 0, width: MINIMAP_WIDTH, height: MINIMAP_HEIGHT }));
    fireEvent.pointerDown(map, { button: 0, clientX: MINIMAP_WIDTH - 8, clientY: MINIMAP_HEIGHT - 8, pointerId: 1 });
    fireEvent.pointerUp(map, { pointerId: 1 });
    const extent = unionRects(contentBoxes({ stickies: [{ id: "s", text: "", kind: "domain-event", x: 0, y: 0, createdAt: "" } as never], items: [{ x: 3000, y: 2000, width: 200, height: 100 } as never], frames: [] }))!;
    const target = fromMinimap({ x: MINIMAP_WIDTH - 8, y: MINIMAP_HEIGHT - 8 }, minimapTransform(extent, MINIMAP_WIDTH, MINIMAP_HEIGHT));
    const shown = shownAt(target.x, target.y);
    expect(Math.abs(shown.x - 400)).toBeLessThan(1);
    expect(Math.abs(shown.y - 300)).toBeLessThan(1);
  });

  it("AC-3: on a phone the minimap starts hidden, and the toggle shows it and keeps the choice", async () => {
    const width = window.innerWidth;
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    try {
      await renderBoard(createSession());
      expect(screen.queryByRole("img", { name: /Minimap/ })).toBeNull();
      const toggle = screen.getByRole("button", { name: "Minimap" });
      expect(toggle.getAttribute("aria-pressed")).toBe("false");
      fireEvent.click(toggle);
      expect(screen.getByRole("img", { name: /Minimap/ })).toBeTruthy();
      expect(toggle.getAttribute("aria-pressed")).toBe("true");
      expect(window.localStorage.getItem(MINIMAP_KEY)).toBe("1");
    } finally {
      Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
    }
  });
});
