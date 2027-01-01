// 0000230 touch pan (ADR-0236): two fingers pan and zoom the board, and cancel what the first finger started.
import { addSticky, listStickies } from "@event-storming/board-model";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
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
  scale: { x: number; y: number };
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
  const view = render(<CanvasPage canvasId="touch-pan" session={session} />);
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

function app() {
  const started = pixi.fake?.apps.at(-1);
  if (!started) throw new Error("The scene did not start");
  return started as unknown as { stage: FakeNode; canvas: HTMLCanvasElement; frame(): void };
}

function layer(): FakeNode {
  const found = app().stage.children[0];
  if (!found) throw new Error("No layer");
  return found;
}

function node(index: number): FakeNode {
  const found = layer().children[1]?.children[index];
  if (!found) throw new Error(`No node at ${index}`);
  return found;
}

function marquee(): FakeNode {
  const found = layer().children[2];
  if (!found) throw new Error("No marquee");
  return found;
}

function selectedEdge(index: number): boolean {
  return node(index).children[0]?.strokes?.at(-1)?.color === SELECTED_EDGE_COLOUR;
}

/** The view the layer shows: its pan from the home view and its scale. */
function view(): { x: number; y: number; scale: number } {
  return { x: layer().x - HOME_VIEWPORT.x, y: layer().y - HOME_VIEWPORT.y, scale: layer().scale.x };
}

type Kind = "touch" | "mouse" | "pen";

/**
 * Sends one pointer event as a browser does: the window sees it first, then PixiJS hands it to the
 * node under it, or to the stage for a move and a lift.
 */
function pointer(name: "pointerdown" | "pointermove" | "pointerup", id: number, at: { x: number; y: number }, kind: Kind = "touch", target?: FakeNode): void {
  act(() => {
    app().canvas.dispatchEvent(new PointerEvent(name, { bubbles: true, pointerId: id, pointerType: kind, clientX: at.x, clientY: at.y, button: 0 }));
    const pixiEvent = { button: name === "pointermove" ? -1 : 0, shiftKey: false, global: at, stopPropagation: () => undefined };
    (target ?? app().stage).emit(name, pixiEvent);
  });
}

function seed(session: CanvasSession): void {
  const width = STICKY_STYLES["domain-event"].width;
  addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
  addSticky(session.doc, { text: "Order paid", kind: "domain-event", x: width + 40, y: 0 });
}

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("0000230 REQ-001 two fingers pan and zoom the board", () => {
  it("AC-1 and AC-2: two fingers on empty board pan and zoom about their midpoint, with no marquee", async () => {
    const session = createSession();
    await renderBoard(session);
    pointer("pointerdown", 1, { x: 300, y: 300 });
    pointer("pointermove", 1, { x: 310, y: 300 });
    expect(marquee().visible).toBe(true);
    pointer("pointerdown", 2, { x: 410, y: 300 });
    expect(marquee().visible).toBe(false);

    // The pair moves 20 down together, then spreads to twice its distance about the midpoint.
    pointer("pointermove", 1, { x: 310, y: 320 });
    pointer("pointermove", 2, { x: 410, y: 320 });
    expect(view()).toEqual({ x: 0, y: 20, scale: 1 });
    pointer("pointermove", 1, { x: 260, y: 320 });
    pointer("pointermove", 2, { x: 460, y: 320 });
    const zoomed = view();
    expect(zoomed.scale).toBeCloseTo(2);
    // The canvas point under the midpoint (360, 320) stays there.
    const anchor = { x: 360 - HOME_VIEWPORT.x, y: 320 - HOME_VIEWPORT.y - 20 };
    expect(zoomed.x + HOME_VIEWPORT.x).toBeCloseTo(360 - anchor.x * 2);
    expect(zoomed.y + HOME_VIEWPORT.y).toBeCloseTo(320 - anchor.y * 2);
    expect(marquee().visible).toBe(false);

    pointer("pointerup", 1, { x: 260, y: 320 });
    pointer("pointerup", 2, { x: 460, y: 320 });
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
  });

  it("AC-3: a second finger cancels a drag that the first finger started on a sticky", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    const before = listStickies(session.doc).map(({ x, y }) => ({ x, y }));
    let updates = 0;
    session.doc.on("update", () => {
      updates += 1;
    });

    pointer("pointerdown", 1, { x: HOME_VIEWPORT.x + 10, y: HOME_VIEWPORT.y + 10 }, "touch", node(0));
    pointer("pointermove", 1, { x: HOME_VIEWPORT.x + 40, y: HOME_VIEWPORT.y + 30 });
    expect(node(0).x).toBe(before[0]!.x + 30);
    pointer("pointerdown", 2, { x: HOME_VIEWPORT.x + 300, y: HOME_VIEWPORT.y + 30 }, "touch", node(1));
    // The sticky goes back, and the selection returns to what it was before the first finger: none.
    expect(node(0).x).toBe(before[0]!.x);
    expect(selectedEdge(0)).toBe(false);
    expect(selectedEdge(1)).toBe(false);

    pointer("pointermove", 1, { x: HOME_VIEWPORT.x + 60, y: HOME_VIEWPORT.y + 50 });
    pointer("pointermove", 2, { x: HOME_VIEWPORT.x + 320, y: HOME_VIEWPORT.y + 50 });
    pointer("pointerup", 1, { x: HOME_VIEWPORT.x + 60, y: HOME_VIEWPORT.y + 50 });
    pointer("pointerup", 2, { x: HOME_VIEWPORT.x + 320, y: HOME_VIEWPORT.y + 50 });

    expect(updates).toBe(0);
    expect(listStickies(session.doc).map(({ x, y }) => ({ x, y }))).toEqual(before);
    expect(node(0).x).toBe(before[0]!.x);
    expect(view()).toEqual({ x: 20, y: 20, scale: 1 });
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
  });

  it("AC-2: a second finger puts back a selection that the first finger cleared", async () => {
    const session = createSession();
    seed(session);
    await renderBoard(session);
    const width = STICKY_STYLES["domain-event"].width;
    // A mouse marquee selects both stickies.
    pointer("pointerdown", 7, { x: HOME_VIEWPORT.x - 10, y: HOME_VIEWPORT.y - 10 }, "mouse");
    pointer("pointermove", 7, { x: HOME_VIEWPORT.x + width + 60, y: HOME_VIEWPORT.y + 20 }, "mouse");
    pointer("pointerup", 7, { x: HOME_VIEWPORT.x + width + 60, y: HOME_VIEWPORT.y + 20 }, "mouse");
    expect(within(screen.getByRole("toolbar", { name: "Selection" })).getByText("2 selected")).toBeTruthy();

    pointer("pointerdown", 1, { x: 600, y: 500 });
    expect(screen.queryByRole("toolbar", { name: "Selection" })).toBeNull();
    pointer("pointerdown", 2, { x: 700, y: 500 });
    expect(within(screen.getByRole("toolbar", { name: "Selection" })).getByText("2 selected")).toBeTruthy();
    pointer("pointerup", 1, { x: 600, y: 500 });
    pointer("pointerup", 2, { x: 700, y: 500 });
    expect([selectedEdge(0), selectedEdge(1)]).toEqual([true, true]);
  });
});

describe("0000230 REQ-002 one finger and other input as before", () => {
  it("AC-1: one finger draws a marquee for an editor and pans for a viewer", async () => {
    const width = STICKY_STYLES["domain-event"].width;
    const session = createSession();
    seed(session);
    const { unmount } = await renderBoard(session);
    pointer("pointerdown", 1, { x: HOME_VIEWPORT.x - 10, y: HOME_VIEWPORT.y - 10 });
    pointer("pointermove", 1, { x: HOME_VIEWPORT.x + width + 60, y: HOME_VIEWPORT.y + 20 });
    pointer("pointerup", 1, { x: HOME_VIEWPORT.x + width + 60, y: HOME_VIEWPORT.y + 20 });
    // The marquee leaves the view where it was.
    expect({ x: view().x, y: view().y }).toEqual({ x: 0, y: 0 });
    expect(within(screen.getByRole("toolbar", { name: "Selection" })).getByText("2 selected")).toBeTruthy();
    unmount();

    pixi.fake?.apps.splice(0);
    await renderBoard(createSession({ state: "granted", readOnly: true }));
    pointer("pointerdown", 1, { x: 300, y: 300 });
    pointer("pointermove", 1, { x: 340, y: 280 });
    pointer("pointerup", 1, { x: 340, y: 280 });
    expect(view()).toEqual({ x: 40, y: -20, scale: 1 });
  });

  it("AC-2: after one finger lifts, the other moves nothing until both lift", async () => {
    await renderBoard(createSession({ state: "granted", readOnly: true }));
    pointer("pointerdown", 1, { x: 300, y: 300 });
    pointer("pointerdown", 2, { x: 400, y: 300 });
    pointer("pointermove", 2, { x: 410, y: 300 });
    const held = view();
    pointer("pointerup", 2, { x: 410, y: 300 });
    pointer("pointermove", 1, { x: 360, y: 340 });
    expect(view()).toEqual(held);
    pointer("pointerup", 1, { x: 360, y: 340 });

    // A lone finger after the gesture pans again.
    pointer("pointerdown", 3, { x: 300, y: 300 });
    pointer("pointermove", 3, { x: 310, y: 300 });
    pointer("pointerup", 3, { x: 310, y: 300 });
    expect(view().x).toBeCloseTo(held.x + 10);
  });

  it("AC-3: two mouse or pen pointers start no gesture", async () => {
    await renderBoard(createSession({ state: "granted", readOnly: true }));
    pointer("pointerdown", 1, { x: 300, y: 300 }, "pen");
    pointer("pointerdown", 2, { x: 400, y: 300 }, "mouse");
    pointer("pointermove", 2, { x: 500, y: 300 }, "mouse");
    pointer("pointerup", 2, { x: 500, y: 300 }, "mouse");
    pointer("pointerup", 1, { x: 500, y: 300 }, "pen");
    // The stage pans with the last pointer as before, by the one move of 100.
    expect(view()).toEqual({ x: 100, y: 0, scale: 1 });
  });
});
