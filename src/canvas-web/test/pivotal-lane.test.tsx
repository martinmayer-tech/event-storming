// 0000191 REQ-004 (ADR-0197) U4: a dotted black line under each pivotal event, and the fixed Pivotal events lane.
import { addSticky, getSticky, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PIVOTAL_LINE_COLOUR } from "../src/boardLayers";
import { styleForSticky } from "../src/stickyStyles";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);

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

describe("REQ-004 AC-2 and AC-3: the Pivotal events lane", () => {
  it("shows each pivotal event's label above its line, and the event text when it has no label", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true, pivotalLabel: "Phase 2: paid" });
    addSticky(session.doc, { text: "Shipped", x: 500, y: 50, pivotal: true });
    addSticky(session.doc, { text: "Not pivotal", x: 300, y: 50 });
    await renderBoard(session);
    const labels = within(lane()).getAllByRole("button");
    expect(labels.map((label) => label.textContent)).toEqual(["Phase 2: paid", "Shipped"]);
    const style = styleForSticky({ kind: "domain-event", pivotal: true });
    const first = labels[0]!.closest("[data-pivot-id]") as HTMLElement;
    // The board opens at scale 1, so the label sits at the layer offset plus the line's canvas x.
    expect(first.style.left).toBe(`${kit.layer().x + 100 + style.width / 2}px`);
  });

  it("follows the view: a zoom moves each label to its line's new screen place", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 300, y: 50, pivotal: true, pivotalLabel: "Paid" });
    await renderBoard(session);
    const item = () => within(lane()).getByRole("button").closest("[data-pivot-id]") as HTMLElement;
    const before = item().style.left;
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    kit.frame();
    expect(item().style.left).not.toBe(before);
  });

  it("lets an editor rename a label in place, and an empty name clears it", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true, pivotalLabel: "Paid" });
    await renderBoard(session);
    fireEvent.click(within(lane()).getByRole("button", { name: /Paid/ }));
    const field = screen.getByRole("textbox", { name: "Phase label" }) as HTMLInputElement;
    fireEvent.change(field, { target: { value: "Phase 2: money in" } });
    fireEvent.submit(field.closest("form")!);
    expect(getSticky(session.doc, sticky.id)?.pivotalLabel).toBe("Phase 2: money in");
    expect(within(lane()).getByRole("button").textContent).toBe("Phase 2: money in");
  });

  it("drops a label when its event stops being pivotal", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true, pivotalLabel: "Paid" });
    await renderBoard(session);
    expect(within(lane()).getAllByRole("button")).toHaveLength(1);
    act(() => updateSticky(session.doc, sticky.id, { pivotal: false }));
    expect(screen.queryByRole("region", { name: "Pivotal events lane" })).toBeNull();
  });

  it("gives a viewer the labels as text, with no edit", async () => {
    const session = createSession({ state: "granted", readOnly: true });
    addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true, pivotalLabel: "Paid" });
    await renderBoard(session);
    expect(within(lane()).queryByRole("button")).toBeNull();
    expect(lane().textContent).toContain("Paid");
  });
});
