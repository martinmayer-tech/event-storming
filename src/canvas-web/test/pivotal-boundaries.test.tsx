// 0000199 (ADR-0199) U1 and U2: a dashed dark grey boundary line across the whole board, which stands
// in for the book's tape. No coloured strip sits under the sticky. The header strip of ADR-0198 is gone.
import { addLane, addSticky, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PIVOTAL_DASH, PIVOTAL_LINE_COLOUR, PIVOTAL_LINE_WIDTH } from "../src/boardLayers";
import { styleForSticky } from "../src/stickyStyles";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const STYLE = styleForSticky({ kind: "domain-event", pivotal: true });

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function pivots(): FakeNode[] {
  return kit.part("pivots").children.filter((child) => child.visible);
}

function partOf(pivot: FakeNode, label: string): FakeNode {
  const found = pivot.children.find((child) => child.label === label);
  if (!found) throw new Error(`No ${label}`);
  return found;
}

/** The dashes of a line: each pair of points is one dash. */
function dashes(line: FakeNode): Array<[number, number]> {
  const points = line.points!;
  const out: Array<[number, number]> = [];
  for (let index = 0; index + 1 < points.length; index += 2) out.push([points[index]!.y, points[index + 1]!.y]);
  return out;
}

describe("REQ-001: the boundary line", () => {
  it("AC-1 and AC-2: on a board with no lanes, draws a dashed dark grey line at the sticky's centre across the whole board", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 100, y: 200, pivotal: true });
    await renderBoard(session);
    const [pivot] = pivots();
    const line = partOf(pivot!, "pivotal-line");
    const points = line.points!;
    expect(new Set(points.map((point) => point.x))).toEqual(new Set([100 + STYLE.width / 2]));
    const ys = points.map((point) => point.y);
    // A freeform board is the norm: the line runs far above and below the sticky with no lane at all.
    expect(Math.min(...ys)).toBeLessThan(0);
    expect(Math.max(...ys)).toBeGreaterThan(800);
    // Dashes, not dots and not one stroke.
    const [first] = dashes(line);
    expect(first![1] - first![0]).toBeCloseTo(PIVOTAL_DASH);
    expect(dashes(line).length).toBeGreaterThan(20);
    const [stroke] = line.strokes!;
    expect(stroke!.color).toBe(PIVOTAL_LINE_COLOUR);
    expect(PIVOTAL_LINE_COLOUR).toBe("#5b616b");
    expect(stroke!.width).toBe(PIVOTAL_LINE_WIDTH);
    expect(PIVOTAL_LINE_WIDTH).toBeGreaterThanOrEqual(2);
  });

  it("AC-2: a board with lanes gets the same line, across every lane band", async () => {
    const session = createSession();
    addLane(session.doc, { name: "Customer", y: 0, height: 200 });
    addLane(session.doc, { name: "Facilitator", y: 200, height: 200 });
    addSticky(session.doc, { text: "Order paid", x: 100, y: 240, pivotal: true });
    await renderBoard(session);
    const ys = partOf(pivots()[0]!, "pivotal-line").points!.map((point) => point.y);
    expect(Math.min(...ys)).toBeLessThanOrEqual(0);
    expect(Math.max(...ys)).toBeGreaterThanOrEqual(400);
  });

  it("AC-3: keeps 2 screen pixels of width and its dash length on screen after a zoom out", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    kit.frame();
    const scale = kit.layer().scale.x;
    expect(scale).toBeLessThan(1);
    const line = partOf(pivots()[0]!, "pivotal-line");
    expect(line.strokes![0]!.width).toBeCloseTo(PIVOTAL_LINE_WIDTH / scale);
    const [first] = dashes(line);
    expect(first![1] - first![0]).toBeCloseTo(PIVOTAL_DASH / scale);
  });

  it("AC-4: moves with the sticky and takes no press", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    await renderBoard(session);
    act(() => updateSticky(session.doc, sticky.id, { x: 400, y: 200 }));
    const pivot = pivots()[0]!;
    expect(new Set(partOf(pivot, "pivotal-line").points!.map((point) => point.x))).toEqual(new Set([400 + STYLE.width / 2]));
    expect((pivot as unknown as { eventMode: string }).eventMode).toBe("none");
  });
});

describe("REQ-002: no tape mark", () => {
  it("AC-1: draws the line alone, with no coloured strip under the sticky, and drops it when the event stops being pivotal", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    await renderBoard(session);
    const pivot = pivots()[0]!;
    expect(pivot.children.map((child) => child.label)).toEqual(["pivotal-line"]);
    expect(partOf(pivot, "pivotal-line").rects).toEqual([]);
    act(() => updateSticky(session.doc, sticky.id, { pivotal: false }));
    expect(pivots()).toHaveLength(0);
  });
});

describe("REQ-003: no header strip", () => {
  it("AC-1: the board shows no Pivotal events lane, shading, or edge marks", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    addSticky(session.doc, { text: "Far away", x: -9000, y: 50, pivotal: true });
    await renderBoard(session);
    expect(screen.queryByRole("region", { name: "Pivotal events lane" })).toBeNull();
    expect(document.querySelector(".pivotal-lane, .pivotal-lane-phase")).toBeNull();
    expect(screen.queryByRole("button", { name: /off screen/ })).toBeNull();
  });
});
