// 0000170 smooth board (ADR-0186): the patched sticky list, parts made on first show, the lazy cull,
// the Delete key, and the pan that brings a new sticky into view.
import { addSticky, deleteSticky, listStickies, stickiesOf, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import { CULL_MARGIN, CULL_REACH, cullArea, needsCull, overlaps } from "../src/sceneCulling";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { FIT_INSETS, HOME_VIEWPORT } from "../src/StickyScene";
import { changedIds, createStickyStore } from "../src/stickyStore";
import { revealRect } from "../src/viewport";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

type FakeNode = {
  children: FakeNode[];
  x: number;
  y: number;
  visible: boolean;
  hitArea?: { width: number; height: number } | null;
  interactiveChildren?: boolean;
  context?: unknown;
  position: { x: number; y: number };
  emit(name: string, event: unknown): void;
};

function createSession(access: CanvasAccess = { state: "granted", readOnly: false }): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access,
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

async function renderBoard(session: CanvasSession) {
  const view = render(<CanvasPage canvasId="smooth" session={session} />);
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

function app() {
  const started = pixi.fake?.apps.at(-1);
  if (!started) throw new Error("The scene did not start");
  return started as unknown as { stage: FakeNode; frame(): void; canvas: HTMLCanvasElement };
}

function layer(): FakeNode {
  return app().stage.children[0]!;
}

function node(index: number): FakeNode {
  const found = layer().children[1]?.children[index];
  if (!found) throw new Error(`No node at ${index}`);
  return found;
}

function region(): HTMLElement {
  return screen.getByRole("region", { name: "Canvas view" });
}

function press(target: FakeNode): void {
  act(() => {
    target.emit("pointerdown", { button: 0, global: { x: 0, y: 0 }, stopPropagation: () => undefined });
  });
  act(() => {
    app().stage.emit("pointerup", { global: { x: 0, y: 0 } });
  });
}

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("REQ-002 the patched sticky list", () => {
  it("AC-1: an edit of one sticky gives it a new object, and every other sticky keeps its own", () => {
    const doc = new Y.Doc();
    const a = addSticky(doc, { text: "A", x: 0, y: 0 });
    addSticky(doc, { text: "B", x: 0, y: 0 });
    const store = createStickyStore(doc);
    const stop = store.subscribe(() => undefined);
    const before = store.list();
    updateSticky(doc, a.id, { text: "A2" });
    const after = store.list();
    expect(after).not.toBe(before);
    expect(after[0]).not.toBe(before[0]);
    expect(after[0]?.text).toBe("A2");
    expect(after[1]).toBe(before[1]);
    expect(after).toEqual(listStickies(doc));
    stop();
  });

  it("AC-1: an add or a delete keeps list order and the objects of the rest", () => {
    const doc = new Y.Doc();
    const a = addSticky(doc, { text: "A", x: 0, y: 0 });
    const store = createStickyStore(doc);
    const stop = store.subscribe(() => undefined);
    const first = store.list()[0];
    const b = addSticky(doc, { text: "B", x: 0, y: 0 });
    expect(store.list().map((sticky) => sticky.id)).toEqual([a.id, b.id]);
    expect(store.list()[0]).toBe(first);
    deleteSticky(doc, a.id);
    expect(store.list().map((sticky) => sticky.id)).toEqual([b.id]);
    stop();
    // Changes with no listener reach the list at the next subscribe.
    addSticky(doc, { text: "C", x: 0, y: 0 });
    store.subscribe(() => undefined);
    expect(store.list()).toEqual(listStickies(doc));
  });

  it("AC-1: the deep events name each changed sticky, and say when one came or went", () => {
    const doc = new Y.Doc();
    const root = stickiesOf(doc);
    const a = addSticky(doc, { text: "A", x: 0, y: 0 });
    const seen: Array<ReturnType<typeof changedIds>> = [];
    root.observeDeep((events) => seen.push(changedIds(events, root)));
    updateSticky(doc, a.id, { x: 5 });
    const b = addSticky(doc, { text: "B", x: 0, y: 0 });
    expect(seen[0]).toEqual({ ids: new Set([a.id]), membership: false });
    expect(seen[1]).toEqual({ ids: new Set([b.id]), membership: true });
  });
});

describe("REQ-003 parts on first show and the lazy cull", () => {
  it("AC-1: a sticky off screen gets no shape and no labels until a pan shows it", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Far", kind: "domain-event", x: 5000, y: 0 });
    await renderBoard(session);
    expect(node(0).children).toHaveLength(3);
    expect(node(1).children).toHaveLength(0);
    expect(node(1).visible).toBe(false);
    // Each press of ArrowRight pans 200 px with Shift. Far enough, the far sticky shows and gets its parts.
    for (let step = 0; step < 25; step += 1) fireEvent.keyDown(region(), { key: "ArrowRight", shiftKey: true });
    expect(node(1).visible).toBe(true);
    expect(node(1).children).toHaveLength(3);
  });

  it("AC-1: below the label scale a newly shown sticky gets its shape and no labels", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Far", kind: "actor", x: 3000, y: 2000 });
    await renderBoard(session);
    expect(node(0).children).toHaveLength(0);
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    for (let press = 0; press < 8; press += 1) fireEvent.click(zoomOut);
    expect(node(0).visible).toBe(true);
    expect(node(0).children).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Fit all stickies" }));
    expect(node(0).children).toHaveLength(3);
  });

  it("AC-2: stickies of one kind share one path, and each tests one box for a press", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "A", kind: "command", x: 0, y: 0 });
    addSticky(session.doc, { text: "B", kind: "command", x: 300, y: 0 });
    await renderBoard(session);
    expect(node(0).children[0]?.context).toBe(node(1).children[0]?.context);
    expect(node(0).interactiveChildren).toBe(false);
    expect(node(0).hitArea).toMatchObject({ width: expect.any(Number), height: expect.any(Number) });
    press(node(0));
    expect(node(0).children[0]?.context).not.toBe(node(1).children[0]?.context);
  });

  it("AC-3: the cull runs again only once the view leaves its reach, or after a large zoom in", () => {
    const bounds = { x: 0, y: 0, width: 800, height: 600 };
    const culled = cullArea(bounds, 1);
    expect(culled).toEqual({ x: -CULL_REACH, y: -CULL_REACH, width: 800 + 2 * CULL_REACH, height: 600 + 2 * CULL_REACH });
    expect(needsCull(null, bounds, 1)).toBe(true);
    expect(needsCull(culled, { ...bounds, x: CULL_REACH - CULL_MARGIN }, 1)).toBe(false);
    expect(needsCull(culled, { ...bounds, x: CULL_REACH - CULL_MARGIN + 1 }, 1)).toBe(true);
    const far = cullArea({ x: 0, y: 0, width: 8000, height: 6000 }, 0.1);
    expect(needsCull(far, { x: 3000, y: 3000, width: 400, height: 300 }, 2)).toBe(true);
    expect(overlaps({ x: 0, y: 0, width: 10, height: 10 }, { x: 10, y: 10, width: 5, height: 5 })).toBe(true);
    expect(overlaps({ x: 0, y: 0, width: 10, height: 10 }, { x: 11, y: 0, width: 5, height: 5 })).toBe(false);
  });

  it("AC-4: the dot grid layer moves by a transform within one cell", async () => {
    await renderBoard(createSession());
    const grid = document.querySelector<HTMLElement>(".board-grid")!;
    for (let step = 0; step < 7; step += 1) fireEvent.keyDown(region(), { key: "ArrowLeft" });
    const offset = (HOME_VIEWPORT.x + 7 * 50) % 24;
    expect(grid.style.transform).toBe(`translate3d(${offset}px, ${HOME_VIEWPORT.y % 24}px, 0px)`);
  });
});

describe("REQ-004 the Delete key and new stickies in view", () => {
  it("AC-1: Delete on the Canvas view deletes the selected sticky, and Ctrl+Z brings it back", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    press(node(0));
    fireEvent.keyDown(region(), { key: "Delete" });
    expect(listStickies(session.doc)).toHaveLength(0);
    expect(screen.queryByRole("group", { name: /^Edit menu/ })).toBeNull();
    expect(document.activeElement).toBe(region());
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    expect(listStickies(session.doc).map((sticky) => sticky.text)).toEqual(["Order placed"]);
  });

  it("AC-1: Backspace deletes too, a key in the text field deletes nothing, and a viewer's key deletes nothing", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "A", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "B", kind: "domain-event", x: 300, y: 0 });
    await renderBoard(session);
    press(node(0));
    fireEvent.keyDown(region(), { key: "Enter" });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Domain event text" }), { key: "Delete" });
    expect(listStickies(session.doc)).toHaveLength(2);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Domain event text" }), { key: "Escape" });
    fireEvent.keyDown(region(), { key: "Backspace" });
    expect(listStickies(session.doc).map((sticky) => sticky.text)).toEqual(["B"]);
    cleanup();

    const viewer = createSession({ state: "granted", readOnly: true });
    addSticky(viewer.doc, { text: "A", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(viewer);
    fireEvent.keyDown(region(), { key: "Delete" });
    expect(listStickies(viewer.doc)).toHaveLength(1);
  });

  it("AC-2: a new sticky placed off screen pans into the clear area, and one in view leaves the view", async () => {
    const session = createSession();
    // The fake screen is 800 by 600. A sticky near the right edge puts its Tab neighbour off screen.
    addSticky(session.doc, { text: "Edge", kind: "command", x: 440, y: 0 });
    await renderBoard(session);
    expect(layer().position).toMatchObject({ x: HOME_VIEWPORT.x, y: HOME_VIEWPORT.y });
    press(node(0));
    fireEvent.keyDown(region(), { key: "Enter" });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Command text" }), { key: "Tab" });
    const added = listStickies(session.doc)[1]!;
    const shown = added.x + layer().position.x;
    expect(layer().position.x).toBeLessThan(HOME_VIEWPORT.x);
    expect(shown).toBeGreaterThanOrEqual(FIT_INSETS.left);
    expect(layer().position.y).toBe(HOME_VIEWPORT.y);
    const panned = { ...layer().position };
    // A rail press adds a sticky in the middle of the view, which needs no pan.
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Command text" }), { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Add Domain event" }));
    expect(layer().position).toMatchObject(panned);
  });

  it("AC-2: the pan is the least that brings the box into the clear area", () => {
    const view = { x: 0, y: 0, scale: 1 };
    const insets = { top: 80, right: 32, bottom: 80, left: 112 };
    expect(revealRect(view, { x: 200, y: 200, width: 100, height: 100 }, 800, 600, insets)).toBe(view);
    expect(revealRect(view, { x: 900, y: 200, width: 100, height: 100 }, 800, 600, insets)).toEqual({ x: -232, y: 0, scale: 1 });
    expect(revealRect(view, { x: 0, y: -50, width: 100, height: 100 }, 800, 600, insets)).toEqual({ x: 112, y: 130, scale: 1 });
    expect(revealRect({ x: 0, y: 0, scale: 2 }, { x: 400, y: 0, width: 100, height: 100 }, 800, 600, insets)).toEqual({
      x: -232,
      y: 80,
      scale: 2,
    });
    // A box wider than the area lines up with its left edge.
    expect(revealRect(view, { x: 500, y: 200, width: 1000, height: 100 }, 800, 600, insets).x).toBe(-388);
  });
});
