// 0000191 REQ-004 (ADR-0197) U4: a dotted black line under each pivotal event.
// 0000193 (ADR-0198) U6: the Pivotal events lane names each pivotal event by its text, with no phase label.
// The band stays visible, starts clear of the tool rail, counts the events off screen, and shades unnamed phases.
import { addSticky, updateSticky, type Sticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type * as Y from "yjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PIVOTAL_LINE_COLOUR } from "../src/boardLayers";
import { LANE_FALLBACK_LEFT, LANE_RIGHT_GAP, PivotalLane, createViewStore } from "../src/PivotalLane";
import { styleForSticky } from "../src/stickyStyles";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const HALF = styleForSticky({ kind: "domain-event", pivotal: true }).width / 2;

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function pivots(): FakeNode[] {
  return kit.part("pivots").children.filter((child) => child.visible);
}

function lane(): HTMLElement {
  return screen.getByRole("region", { name: "Pivotal events lane" });
}

function pivotal(id: string, text: string, x: number): Sticky {
  return { id, kind: "domain-event", text, x, y: 0, createdAt: 0, pivotal: true };
}

/** Renders the lane alone at the given view, so a test controls where each event sits on screen. */
function renderLane(stickies: Sticky[], view = { x: 0, y: 0, scale: 1 }) {
  const store = createViewStore(view);
  const onCentre = vi.fn();
  render(<PivotalLane stickies={stickies} view={store} onCentre={onCentre} />);
  return { store, onCentre };
}

function labels(): string[] {
  return [...lane().querySelectorAll(".pivotal-lane-item")].map((item) => item.textContent ?? "");
}

describe("REQ-004 AC-1: the dotted line", () => {
  it("draws a thin dotted black line from the bottom edge of the sticky down the board, with no name on the canvas", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    await renderBoard(session);
    const style = styleForSticky({ kind: "domain-event", pivotal: true });
    const [pivot] = pivots();
    expect(pivot!.children).toHaveLength(1);
    const [line] = pivot!.children;
    const points = line!.points!;
    expect(new Set(points.map((point) => point.x))).toEqual(new Set([100 + style.width / 2]));
    // The line starts at the bottom edge of the sticky and runs down.
    expect(Math.min(...points.map((point) => point.y))).toBe(50 + style.height);
    expect(Math.max(...points.map((point) => point.y))).toBeGreaterThan(600);
    // Dots: many short dashes, not one stroke.
    expect(points.length).toBeGreaterThan(40);
    const [stroke] = line!.strokes as { width: number; color: string }[];
    expect(stroke!.color).toBe(PIVOTAL_LINE_COLOUR);
    expect(PIVOTAL_LINE_COLOUR.toLowerCase()).toMatch(/^#(000000|1f2328|111111)$/);
    expect(stroke!.width).toBeLessThanOrEqual(1.5);
  });

  it("moves the line when the sticky moves", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    await renderBoard(session);
    act(() => updateSticky(session.doc, sticky.id, { x: 400, y: 200 }));
    const style = styleForSticky({ kind: "domain-event", pivotal: true });
    const points = pivots()[0]!.children[0]!.points!;
    expect(new Set(points.map((point) => point.x))).toEqual(new Set([400 + style.width / 2]));
    expect(Math.min(...points.map((point) => point.y))).toBe(200 + style.height);
  });
});

describe("ADR-0198: the lane names each pivotal event by its text", () => {
  it("shows the text of each pivotal event above its line, in band coordinates, and skips other events", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    addSticky(session.doc, { text: "Shipped", x: 500, y: 50, pivotal: true });
    addSticky(session.doc, { text: "Not pivotal", x: 300, y: 50 });
    await renderBoard(session);
    expect(labels()).toEqual(["Order paid", "Shipped"]);
    const first = lane().querySelector<HTMLElement>("[data-pivot-id]")!;
    // The board opens at scale 1, so the label sits at the line's screen x, less the band's left edge.
    expect(first.style.left).toBe(`${kit.layer().x + 100 + HALF - LANE_FALLBACK_LEFT}px`);
  });

  it("shows Untitled for a pivotal event with blank text", () => {
    renderLane([pivotal("a", "   ", 300)]);
    expect(labels()).toEqual(["Untitled"]);
  });

  it("offers no editor: the labels are plain text, with no button, field, or phase label words", () => {
    renderLane([pivotal("a", "Order paid", 300), pivotal("b", "Shipped", 600)]);
    expect(within(lane()).queryByRole("textbox")).toBeNull();
    expect(lane().querySelector(".pivotal-lane-item button")).toBeNull();
    expect(lane().textContent).not.toMatch(/phase label/i);
    expect(lane().innerHTML).not.toMatch(/phase label|Rename phase/i);
  });

  it("never shows an old stored phase label", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    const stored = session.doc.getMap<Y.Map<unknown>>("stickies").get(sticky.id)!;
    stored.set("pivotalLabel", "Phase 2: paid");
    await renderBoard(session);
    expect(labels()).toEqual(["Order paid"]);
    expect(lane().textContent).not.toContain("Phase 2: paid");
  });

  it("follows the view: a zoom moves each label to its line's new screen place", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 300, y: 50, pivotal: true });
    await renderBoard(session);
    const item = () => lane().querySelector<HTMLElement>("[data-pivot-id]")!;
    const before = item().style.left;
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    kit.frame();
    expect(item().style.left).not.toBe(before);
  });

  it("drops the band when the last event stops being pivotal", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    await renderBoard(session);
    expect(labels()).toHaveLength(1);
    act(() => updateSticky(session.doc, sticky.id, { pivotal: false }));
    expect(screen.queryByRole("region", { name: "Pivotal events lane" })).toBeNull();
  });
});

describe("ADR-0198: the band", () => {
  it("renders the band and its title when the only pivotal event is off screen", () => {
    renderLane([pivotal("a", "Far away", 9000)]);
    expect(lane().classList.contains("pivotal-lane")).toBe(true);
    expect(lane().querySelector(".pivotal-lane-title")?.textContent).toBe("Pivotal events");
    expect(labels()).toEqual([]);
  });

  it("starts clear of the tool rail, with the fallback left edge when the rail has no size", () => {
    renderLane([pivotal("a", "Order paid", 300)]);
    expect(lane().style.left).toBe(`${LANE_FALLBACK_LEFT}px`);
    expect(LANE_FALLBACK_LEFT).toBeGreaterThanOrEqual(12 + 88);
  });

  it("counts the pivotal events off screen to the left and the right", () => {
    // The band runs from the fallback left edge to the window width less the right gap.
    const right = window.innerWidth - LANE_RIGHT_GAP;
    renderLane([
      pivotal("a", "One", -4000),
      pivotal("b", "Two", -2000),
      pivotal("c", "Three", 400),
      pivotal("d", "Four", right + 500),
    ]);
    expect(screen.getByRole("button", { name: "2 pivotal events off screen to the left" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "1 pivotal event off screen to the right" })).toBeTruthy();
    expect(labels()).toEqual(["Three"]);
  });

  it("shows no edge mark on a side with no event off screen", () => {
    renderLane([pivotal("a", "One", 400)]);
    expect(screen.queryByRole("button", { name: /off screen/ })).toBeNull();
  });

  it("centres the nearest off-screen event when an edge mark is clicked", () => {
    const right = window.innerWidth - LANE_RIGHT_GAP;
    const { onCentre } = renderLane([
      pivotal("a", "One", -4000),
      pivotal("b", "Two", -2000),
      pivotal("c", "Three", right + 500),
      pivotal("d", "Four", right + 900),
    ]);
    fireEvent.click(screen.getByRole("button", { name: "2 pivotal events off screen to the left" }));
    expect(onCentre).toHaveBeenLastCalledWith("b");
    fireEvent.click(screen.getByRole("button", { name: "2 pivotal events off screen to the right" }));
    expect(onCentre).toHaveBeenLastCalledWith("c");
  });

  it("updates the counts when the view pans", () => {
    const { store } = renderLane([pivotal("a", "One", 400)]);
    expect(screen.queryByRole("button", { name: /off screen/ })).toBeNull();
    act(() => store.set({ x: -3000, y: 0, scale: 1 }));
    expect(screen.getByRole("button", { name: "1 pivotal event off screen to the left" })).toBeTruthy();
  });

  it("shades the unnamed phases in alternate spans, hidden from assistive technology", () => {
    renderLane([pivotal("a", "One", 300), pivotal("b", "Two", 500), pivotal("c", "Three", 700)]);
    const shading = lane().querySelector<HTMLElement>(".pivotal-lane-phases")!;
    expect(shading.getAttribute("aria-hidden")).toBe("true");
    const spans = [...shading.querySelectorAll<HTMLElement>(".pivotal-lane-phase")];
    // Three boundaries make four spans: before the first, two between, and after the last.
    expect(spans).toHaveLength(4);
    expect(spans.map((span) => span.dataset.shade)).toEqual(["even", "odd", "even", "odd"]);
    expect(spans.every((span) => span.textContent === "")).toBe(true);
    // Each span ends where the next boundary sits, in band coordinates.
    expect(spans[1]!.style.left).toBe(`${300 + HALF - LANE_FALLBACK_LEFT}px`);
    expect(spans[1]!.style.width).toBe("200px");
  });

  it("keeps the shading order steady when the first boundary is off screen to the left", () => {
    renderLane([pivotal("a", "One", -3000), pivotal("b", "Two", 500)]);
    const spans = [...lane().querySelectorAll<HTMLElement>(".pivotal-lane-phase")];
    // The span before the first boundary lies off screen, so the first span shown is the second phase.
    expect(spans.map((span) => span.dataset.shade)).toEqual(["odd", "even"]);
  });
});
