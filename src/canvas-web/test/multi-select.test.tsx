// 0000172 multi-select (ADR-0189): the marquee, Shift with a press, group actions with undo, keys, and the panel.
import { addSticky, listStickies, type Sticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import { idsInRect, selectionDiff } from "../src/selection";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { HOME_VIEWPORT, SELECTED_EDGE_COLOUR } from "../src/StickyScene";
import { STICKY_STYLES } from "../src/stickyStyles";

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
  strokes?: Array<{ width: number; color: string } | undefined>;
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
  const view = render(<CanvasPage canvasId="multi-select" session={session} />);
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

function app() {
  const started = pixi.fake?.apps.at(-1);
  if (!started) throw new Error("The scene did not start");
  return started as unknown as { stage: FakeNode; frame(): void };
}

function layer(): FakeNode {
  const found = app().stage.children[0];
  if (!found) throw new Error("No layer");
  return found;
}

/** The drawn node of the sticky at a list index. */
function node(index: number): FakeNode {
  const found = layer().children[1]?.children[index];
  if (!found) throw new Error(`No node at ${index}`);
  return found;
}

/** The marquee rectangle, drawn above the stickies. */
function marquee(): FakeNode {
  const found = layer().children[2];
  if (!found) throw new Error("No marquee");
  return found;
}

function selectedEdge(index: number): boolean {
  return node(index).children[0]?.strokes?.at(-1)?.color === SELECTED_EDGE_COLOUR;
}

type Pointer = { x: number; y: number; shift?: boolean; button?: number };

function pointerEvent({ x, y, shift = false, button = 0 }: Pointer) {
  return { button, shiftKey: shift, global: { x, y }, stopPropagation: () => undefined };
}

function press(target: FakeNode, at: Pointer = { x: 0, y: 0 }): void {
  act(() => target.emit("pointerdown", pointerEvent(at)));
}

function moveTo(at: Pointer): void {
  act(() => app().stage.emit("pointermove", pointerEvent(at)));
}

function release(at: Pointer = { x: 0, y: 0 }): void {
  act(() => app().stage.emit("pointerup", pointerEvent(at)));
}

/** A screen point on the fake canvas for a canvas point at the home view. */
function screenOf(x: number, y: number): { x: number; y: number } {
  return { x: x + HOME_VIEWPORT.x, y: y + HOME_VIEWPORT.y };
}

/** Drags a marquee on empty board between two canvas points. */
function marqueeDrag(from: { x: number; y: number }, to: { x: number; y: number }, shift = false): void {
  press(app().stage, { ...screenOf(from.x, from.y), shift });
  moveTo({ ...screenOf(to.x, to.y), shift });
  release({ ...screenOf(to.x, to.y), shift });
}

function region(): HTMLElement {
  return screen.getByRole("region", { name: "Canvas view" });
}

function stickies(session: CanvasSession): Sticky[] {
  return listStickies(session.doc);
}

function selectionBar(): HTMLElement {
  return screen.getByRole("toolbar", { name: "Selection" });
}

/** Three stickies in a row, 40 px apart, so a marquee can take the first two. */
function seed(session: CanvasSession): void {
  const width = STICKY_STYLES["domain-event"].width;
  addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
  addSticky(session.doc, { text: "Order paid", kind: "domain-event", x: width + 40, y: 0 });
  addSticky(session.doc, { text: "Order shipped", kind: "domain-event", x: 2 * (width + 40), y: 0 });
}

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("REQ-001 select many stickies on the board", () => {
  it("AC-1: a left drag on empty board draws a marquee and selects each sticky it touches", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    const width = STICKY_STYLES["domain-event"].width;

    press(app().stage, screenOf(-20, -20));
    moveTo(screenOf(width + 60, 40));
    expect(marquee().visible).toBe(true);
    // The view stays put: a left drag on empty board no longer pans for a person who edits.
    expect(layer().x).toBe(HOME_VIEWPORT.x);
    release(screenOf(width + 60, 40));

    expect(marquee().visible).toBe(false);
    expect([selectedEdge(0), selectedEdge(1), selectedEdge(2)]).toEqual([true, true, false]);
    expect(within(selectionBar()).getByText("2 selected")).toBeTruthy();
    expect(screen.queryByRole("group", { name: /^Edit menu/ })).toBeNull();
  });

  it("AC-2: Shift with a press adds a sticky or takes it out, and Shift with a marquee adds", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);

    press(node(0));
    release();
    press(node(2), { x: 0, y: 0, shift: true });
    release({ x: 0, y: 0, shift: true });
    expect([selectedEdge(0), selectedEdge(1), selectedEdge(2)]).toEqual([true, false, true]);
    expect(within(selectionBar()).getByText("2 selected")).toBeTruthy();

    press(node(0), { x: 0, y: 0, shift: true });
    release({ x: 0, y: 0, shift: true });
    expect([selectedEdge(0), selectedEdge(1), selectedEdge(2)]).toEqual([false, false, true]);
    expect(screen.getByRole("group", { name: "Edit menu for Domain event: Order shipped" })).toBeTruthy();

    marqueeDrag({ x: -10, y: -10 }, { x: 20, y: 20 }, true);
    expect([selectedEdge(0), selectedEdge(1), selectedEdge(2)]).toEqual([true, false, true]);
  });

  it("AC-3: the right button still pans, and a viewer's left drag pans and selects nothing", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    press(app().stage, { x: 300, y: 300, button: 2 });
    moveTo({ x: 340, y: 310, button: 2 });
    release({ x: 340, y: 310, button: 2 });
    expect(layer().x).toBe(HOME_VIEWPORT.x + 40);
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
    cleanup();

    const viewer = createSession({ state: "granted", readOnly: true });
    seed(viewer);
    await renderBoard(viewer);
    press(app().stage, { x: 300, y: 300 });
    moveTo({ x: 330, y: 300 });
    release({ x: 330, y: 300 });
    expect(layer().x).toBe(HOME_VIEWPORT.x + 30);
    expect(marquee().visible).toBe(false);
  });

  it("AC-4: a change of selection names only the stickies that joined or left it", () => {
    expect(selectionDiff(new Set(["a", "b"]), new Set(["b", "c"]))).toEqual(new Set(["a", "c"]));
    expect(selectionDiff(new Set(["a"]), new Set(["a"]))).toEqual(new Set());
    const boxes = [
      { id: "a", x: 0, y: 0, width: 100, height: 100 },
      { id: "b", x: 200, y: 0, width: 100, height: 100 },
    ];
    expect(idsInRect(boxes, { x: 90, y: 90, width: 20, height: 20 })).toEqual(["a"]);
    expect(idsInRect(boxes, { x: 150, y: 0, width: 10, height: 10 })).toEqual([]);
  });

  it("AC-5: a press on empty board with no drag clears the selection", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    marqueeDrag({ x: -10, y: -10 }, { x: 1000, y: 200 });
    expect(within(selectionBar()).getByText("3 selected")).toBeTruthy();
    press(app().stage, screenOf(0, 400));
    release(screenOf(0, 400));
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
    expect([selectedEdge(0), selectedEdge(1), selectedEdge(2)]).toEqual([false, false, false]);
    expect(stickies(session)).toHaveLength(3);
    expect(region()).toBeTruthy();
  });
});

/** Selects the first two stickies with a marquee. */
function selectFirstTwo(): void {
  const width = STICKY_STYLES["domain-event"].width;
  marqueeDrag({ x: -10, y: -10 }, { x: width + 60, y: 20 });
}

function undoKey(): void {
  fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
}

describe("REQ-002 act on the selection as a group", () => {
  it("AC-1 and AC-5: a drag of one selected sticky moves the group, and Ctrl+Z moves it back as one step", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    selectFirstTwo();
    const before = stickies(session).map(({ x, y }) => ({ x, y }));
    let updates = 0;
    session.doc.on("update", () => {
      updates += 1;
    });

    press(node(1), { x: 10, y: 10 });
    moveTo({ x: 40, y: 30 });
    // The nodes move with the pointer, and the document waits for the drop.
    expect([node(0).x, node(1).x, node(2).x]).toEqual([before[0]!.x + 30, before[1]!.x + 30, before[2]!.x]);
    expect(updates).toBe(0);
    release({ x: 70, y: 50 });

    expect(updates).toBe(1);
    expect(stickies(session).map(({ x, y }) => ({ x, y }))).toEqual([
      { x: before[0]!.x + 60, y: 40 },
      { x: before[1]!.x + 60, y: 40 },
      before[2],
    ]);
    expect(within(selectionBar()).getByText("2 selected")).toBeTruthy();

    undoKey();
    expect(stickies(session).map(({ x, y }) => ({ x, y }))).toEqual(before);
  });

  it("AC-2: a press with no drag on one sticky of a group selects it alone", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    selectFirstTwo();
    press(node(1), { x: 10, y: 10 });
    release({ x: 10, y: 10 });
    expect([selectedEdge(0), selectedEdge(1)]).toEqual([false, true]);
    expect(screen.getByRole("group", { name: "Edit menu for Domain event: Order paid" })).toBeTruthy();
  });

  it("AC-3 and AC-5: Delete removes the group and Duplicate copies it, each one undo step", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    selectFirstTwo();

    fireEvent.click(within(selectionBar()).getByRole("button", { name: "Duplicate 2 stickies" }));
    const texts = stickies(session).map(({ text, x }) => `${text}@${x}`);
    expect(texts).toHaveLength(5);
    const copies = stickies(session).slice(3);
    expect(copies.map(({ text }) => text)).toEqual(["Order placed", "Order paid"]);
    expect(copies[0]).toMatchObject({ x: 24, y: 24 });
    // The copies take the selection.
    expect([selectedEdge(3), selectedEdge(4), selectedEdge(0)]).toEqual([true, true, false]);

    fireEvent.click(within(selectionBar()).getByRole("button", { name: "Delete 2 stickies" }));
    expect(stickies(session)).toHaveLength(3);
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();

    undoKey();
    expect(stickies(session)).toHaveLength(5);
    expect(within(selectionBar()).getByText("2 selected")).toBeTruthy();
    undoKey();
    expect(stickies(session).map(({ text }) => text)).toEqual(["Order placed", "Order paid", "Order shipped"]);
  });

  it("AC-4 and AC-5: the kind picker changes every selected kind, reads Mixed kinds, and undoes as one step", async () => {
    const session = createSession();
    seed(session);
    addSticky(session.doc, { text: "Customer", kind: "actor", x: 0, y: 300 });
    await renderBoard(session);
    selectFirstTwo();
    const picker = within(selectionBar()).getByRole("combobox", { name: "Change kind" });
    expect(picker.textContent).toBe("Domain event");

    fireEvent.click(picker);
    fireEvent.click(screen.getByRole("option", { name: "Hotspot" }));
    expect(stickies(session).map(({ kind }) => kind)).toEqual(["hotspot", "hotspot", "domain-event", "actor"]);

    press(node(3), { x: 0, y: 0, shift: true });
    release({ x: 0, y: 0, shift: true });
    expect(within(selectionBar()).getByText("3 selected")).toBeTruthy();
    expect(within(selectionBar()).getByRole("combobox", { name: "Change kind" }).textContent).toBe("Mixed kinds");

    undoKey();
    expect(stickies(session).map(({ kind }) => kind)).toEqual(["domain-event", "domain-event", "domain-event", "actor"]);
  });

  it("AC-5: the Undo button names the step it reverts", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    selectFirstTwo();
    fireEvent.click(within(selectionBar()).getByRole("button", { name: "Duplicate 2 stickies" }));
    fireEvent.click(screen.getByRole("button", { name: "Stickies" }));
    expect(screen.getByRole("button", { name: "Undo duplicate" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Undo duplicate" }));
    expect(stickies(session)).toHaveLength(3);
    expect(screen.queryByRole("button", { name: /^Undo/ })).toBeNull();
  });

  it("AC-6: the bar shows the count and Clear selection empties it", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    marqueeDrag({ x: -10, y: -10 }, { x: 1000, y: 200 });
    expect(within(selectionBar()).getByText("3 selected")).toBeTruthy();
    fireEvent.click(within(selectionBar()).getByRole("button", { name: "Clear selection" }));
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
    expect(document.activeElement).toBe(region());
  });
});

function checkbox(name: string): HTMLInputElement {
  return screen.getByRole<HTMLInputElement>("checkbox", { name });
}

describe("REQ-003 keyboard paths and the Stickies panel", () => {
  it("AC-1: Ctrl+A or Cmd+A selects every sticky, Escape clears, and Delete removes the group", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    fireEvent.keyDown(region(), { key: "a", ctrlKey: true });
    expect(within(selectionBar()).getByText("3 selected")).toBeTruthy();
    fireEvent.keyDown(region(), { key: "Escape" });
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();

    fireEvent.keyDown(region(), { key: "a", metaKey: true });
    fireEvent.keyDown(region(), { key: "Delete" });
    expect(stickies(session)).toHaveLength(0);
    undoKey();
    expect(stickies(session)).toHaveLength(3);
  });

  it("AC-2 and AC-3: a row checkbox adds its sticky, and Shift with a click adds the range", async () => {
    const session = createSession();
    seed(session);
    addSticky(session.doc, { text: "Order delivered", kind: "domain-event", x: 0, y: 400 });
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Stickies" }));

    fireEvent.click(checkbox("Select Domain event: Order placed"));
    expect(checkbox("Select Domain event: Order placed").checked).toBe(true);
    expect(selectedEdge(0)).toBe(true);
    fireEvent.click(checkbox("Select Domain event: Order shipped"), { shiftKey: true });
    expect(within(selectionBar()).getByText("3 selected")).toBeTruthy();
    expect(checkbox("Select Domain event: Order delivered").checked).toBe(false);

    fireEvent.click(checkbox("Select Domain event: Order paid"));
    expect(checkbox("Select Domain event: Order paid").checked).toBe(false);
    expect(within(selectionBar()).getByText("2 selected")).toBeTruthy();
  });

  it("AC-4: Select all selects every sticky or clears them, and shows a mixed state for part", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Stickies" }));
    const all = checkbox("Select all");
    expect([all.checked, all.indeterminate]).toEqual([false, false]);
    fireEvent.click(checkbox("Select Domain event: Order paid"));
    expect([checkbox("Select all").checked, checkbox("Select all").indeterminate]).toEqual([false, true]);
    fireEvent.click(checkbox("Select all"));
    expect(within(selectionBar()).getByText("3 selected")).toBeTruthy();
    expect(checkbox("Select all").checked).toBe(true);
    fireEvent.click(checkbox("Select all"));
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();

    fireEvent.keyDown(screen.getByRole("list", { name: "Stickies" }), { key: "a", ctrlKey: true });
    expect(within(selectionBar()).getByText("3 selected")).toBeTruthy();
  });

  it("AC-5: a click on one checkbox leaves the other rows as they were", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Stickies" }));
    const rows = screen.getByRole("list", { name: "Stickies" }).children;
    const untouched = rows[2]?.querySelector("input");
    fireEvent.click(checkbox("Select Domain event: Order placed"));
    expect(rows[2]?.querySelector("input")).toBe(untouched);
    expect((untouched as HTMLInputElement).checked).toBe(false);
  });
});
