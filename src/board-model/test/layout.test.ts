// 0000240 REQ-005 and REQ-006 (ADR-0246): align, distribute, and tidy a selection in one step.
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { addItem, addSticky, applyLayout, getItem, getSticky, layoutBoxes, type LayoutBox } from "../src/index";

const b = (id: string, x: number, y: number, width = 100, height = 60, locked = false): LayoutBox => ({
  id,
  x,
  y,
  width,
  height,
  ...(locked ? { locked: true } : {}),
});

describe("REQ-005 AC-1: align", () => {
  const boxes = [b("a", 100, 0), b("b", 160, 100, 50), b("c", 240, 200, 200)];
  it("aligns left, centre, and right to the selection's edges", () => {
    expect(layoutBoxes(boxes, "align-left")).toEqual([
      { id: "b", x: 100, y: 100 },
      { id: "c", x: 100, y: 200 },
    ]);
    expect(layoutBoxes(boxes, "align-right").map((m) => m.x)).toEqual([340, 390]);
    expect(layoutBoxes(boxes, "align-centre").map((m) => m.x)).toEqual([220, 245, 170]);
  });
  it("aligns top, middle, and bottom", () => {
    expect(layoutBoxes(boxes, "align-top").map((m) => m.y)).toEqual([0, 0]);
    expect(layoutBoxes(boxes, "align-bottom").map((m) => m.y)).toEqual([200, 200]);
    expect(layoutBoxes(boxes, "align-middle").map((m) => m.y)).toEqual([100, 100]);
  });
  it("keeps a locked box in place and needs two boxes", () => {
    expect(layoutBoxes([b("a", 0, 0), b("b", 50, 50, 100, 60, true)], "align-left")).toEqual([]);
    expect(layoutBoxes([b("a", 0, 0)], "align-left")).toEqual([]);
  });
});

describe("REQ-005 AC-2: distribute", () => {
  it("sets equal gaps between the outer boxes", () => {
    expect(layoutBoxes([b("a", 0, 0), b("b", 50, 0), b("c", 400, 0)], "distribute-horizontal")).toEqual([{ id: "b", x: 200, y: 0 }]);
    expect(layoutBoxes([b("a", 0, 0), b("b", 0, 300), b("c", 0, 40)], "distribute-vertical")).toEqual([{ id: "c", x: 0, y: 150 }]);
    expect(layoutBoxes([b("a", 0, 0), b("b", 50, 0)], "distribute-horizontal")).toEqual([]);
  });
});

describe("REQ-005 AC-3: tidy", () => {
  it("places five boxes on a three-column grid from the top-left corner", () => {
    const moves = layoutBoxes([b("a", 500, 10), b("b", 0, 0), b("c", 300, 400), b("d", 90, 250), b("e", 700, 300)], "tidy");
    const place = new Map(moves.map((m) => [m.id, m]));
    expect(place.get("b") ?? { x: 0, y: 0 }).toMatchObject({ x: 0, y: 0 });
    expect(place.get("d")).toMatchObject({ x: 124, y: 0 });
    expect(place.get("a")).toMatchObject({ x: 248, y: 0 });
    expect(place.get("c")).toMatchObject({ x: 0, y: 84 });
    expect(place.get("e")).toMatchObject({ x: 124, y: 84 });
  });
});

describe("REQ-006 AC-2: stickies and items line up in one transaction", () => {
  it("applies align-top to three stickies and two items at once", () => {
    const doc = new Y.Doc();
    const ids = [
      addSticky(doc, { text: "A", x: 0, y: 40 }).id,
      addSticky(doc, { text: "B", x: 200, y: 80 }).id,
      addSticky(doc, { text: "C", x: 400, y: 10 }).id,
      addItem(doc, { type: "shape", shape: "circle", x: 600, y: 90 }).id,
      addItem(doc, { type: "sticky", x: 800, y: 300 }).id,
    ];
    let transactions = 0;
    doc.on("afterTransaction", () => (transactions += 1));
    const moves = applyLayout(doc, [...ids, "99999999-9999-4999-8999-999999999999"], "align-top");
    expect(transactions).toBe(1);
    expect(moves).toHaveLength(4);
    expect(getSticky(doc, ids[0]!)!.y).toBe(10);
    expect(getItem(doc, ids[4]!)!.y).toBe(10);
  });
});
