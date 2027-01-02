import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  ITEMS_ROOT,
  ITEM_COLOURS,
  MAX_CANVAS_ITEMS,
  MAX_STROKE_POINTS,
  SHAPE_KINDS,
  addItem,
  checkChangedObjects,
  checkItemFields,
  checkRoots,
  deleteItems,
  getItem,
  itemAt,
  itemsOf,
  listItems,
  parseItemInput,
  parseItemPatch,
  simplifyStroke,
  strokeFromPoints,
  strokesNear,
  updateItem,
  StickyInputError,
} from "../src/index";

/** An item map inside a document, so its fields read back. */
function entry(fields: Record<string, unknown>): Y.Map<unknown> {
  const doc = new Y.Doc();
  doc.getMap<Y.Map<unknown>>("scratch").set("entry", new Y.Map<unknown>(Object.entries(fields)));
  return doc.getMap<Y.Map<unknown>>("scratch").get("entry")!;
}

const ID = "11111111-2222-4333-8444-555555555555";

describe("0000233 REQ-001 the item model (ADR-0240)", () => {
  it("adds one item of each type and lists them in z order", () => {
    const doc = new Y.Doc();
    const shape = addItem(doc, { type: "shape", shape: "diamond", x: 10, y: 20, text: "Approve?", color: "green" });
    const stroke = addItem(doc, { type: "stroke", tool: "pen", points: [0, 0, 10, 10, 20, 0], x: 5, y: 5 });
    const text = addItem(doc, { type: "text", x: 0, y: 0, text: "Went well" });
    const sticky = addItem(doc, { type: "sticky", x: 300, y: 0, text: "More demos", color: "pink" });
    expect(listItems(doc).map((item) => item.id)).toEqual([shape.id, stroke.id, text.id, sticky.id]);
    expect(shape).toMatchObject({ width: 160, height: 120, color: "green", z: 1 });
    expect(stroke).toMatchObject({ tool: "pen", thickness: 3, color: "black", width: 20, height: 10 });
    expect(text).toMatchObject({ fontSize: 24, color: "black" });
    expect(sticky).toMatchObject({ width: 160, height: 160, color: "pink" });
    expect(getItem(doc, sticky.id)?.text).toBe("More demos");
  });

  it("refuses a bad field on add and stores nothing", () => {
    const doc = new Y.Doc();
    expect(() => addItem(doc, { type: "shape", shape: "cloud" as never, x: 0, y: 0 })).toThrow(RangeError);
    expect(() => addItem(doc, { type: "sticky", x: 0, y: 0, color: "mauve" as never })).toThrow(RangeError);
    expect(() => addItem(doc, { type: "text", x: 0, y: 0, text: "x".repeat(2001) })).toThrow(RangeError);
    expect(listItems(doc)).toEqual([]);
  });

  it("updates only the fields of the item's type and deletes items in one transaction", () => {
    const doc = new Y.Doc();
    const a = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    const b = addItem(doc, { type: "sticky", x: 0, y: 0 });
    expect(updateItem(doc, a.id, { color: "red", shape: "circle", locked: true })).toBe(true);
    expect(getItem(doc, a.id)).toMatchObject({ color: "red", shape: "circle", locked: true });
    expect(updateItem(doc, a.id, { locked: false })).toBe(true);
    expect(getItem(doc, a.id)?.locked).toBeUndefined();
    expect(() => updateItem(doc, b.id, { shape: "circle" })).toThrow(RangeError);
    expect(updateItem(doc, ID, { color: "red" })).toBe(false);
    let transactions = 0;
    doc.on("afterTransaction", () => transactions++);
    expect(deleteItems(doc, [a.id, b.id, ID])).toBe(2);
    expect(transactions).toBe(1);
    expect(listItems(doc)).toEqual([]);
  });

  it("offers twelve colours and eight shapes", () => {
    expect(ITEM_COLOURS).toHaveLength(12);
    expect(SHAPE_KINDS).toEqual(["rectangle", "rounded", "circle", "diamond", "triangle", "hexagon", "star", "arrow"]);
  });
});

describe("0000233 REQ-001 the item check", () => {
  const good = { id: ID, type: "sticky", x: 0, y: 0, width: 160, height: 160, z: 1, color: "yellow", text: "", createdAt: 1 };

  it("passes a good entry and names each broken rule", () => {
    expect(checkItemFields(ID, entry(good))).toBeNull();
    expect(checkItemFields(ID, entry({ ...good, type: "cloud" }))).toMatch(/type/);
    expect(checkItemFields(ID, entry({ ...good, shape: "circle" }))).toMatch(/field shape/);
    expect(checkItemFields(ID, entry({ ...good, color: "#ff0000" }))).toMatch(/color/);
    expect(checkItemFields(ID, entry({ ...good, width: 0 }))).toMatch(/width/);
    expect(checkItemFields(ID, entry({ ...good, locked: false }))).toMatch(/locked/);
    expect(checkItemFields(ID, entry({ ...good, id: "other" }))).toMatch(/id/);
  });

  it("refuses a stroke of more than 1,000 points or an odd count", () => {
    const stroke = { ...good, type: "stroke", tool: "pen", thickness: 3, points: [0, 0, 1, 1] };
    delete (stroke as Record<string, unknown>).text;
    expect(checkItemFields(ID, entry(stroke))).toBeNull();
    const many = Array.from({ length: (MAX_STROKE_POINTS + 1) * 2 }, (_, index) => index % 50);
    expect(checkItemFields(ID, entry({ ...stroke, points: many }))).toMatch(/points/);
    expect(checkItemFields(ID, entry({ ...stroke, points: [0, 0, 1] }))).toMatch(/points/);
  });

  it("lets the items root through the root check and checks each changed entry", () => {
    const doc = new Y.Doc();
    expect(checkRoots(doc, [ITEMS_ROOT])).toBeNull();
    itemsOf(doc).set(ID, new Y.Map<unknown>(Object.entries({ ...good, type: "cloud" })));
    expect(checkChangedObjects(doc, ITEMS_ROOT, [ID])).toMatch(/type/);
    itemsOf(doc).set(ID, new Y.Map<unknown>(Object.entries(good)));
    expect(checkChangedObjects(doc, ITEMS_ROOT, [ID])).toBeNull();
  });

  it("caps a canvas at 20,000 items", () => {
    expect(MAX_CANVAS_ITEMS).toBe(20_000);
  });
});

describe("0000233 REQ-002 the item body parsers", () => {
  it("reads a shape body and refuses an unknown field", () => {
    expect(parseItemInput({ type: "shape", shape: "star", x: 1, y: 2, text: "Hi" })).toMatchObject({ type: "shape", shape: "star" });
    expect(() => parseItemInput({ type: "shape", x: 1, y: 2, colour: "red" })).toThrow(StickyInputError);
    expect(() => parseItemInput({ type: "cloud", x: 1, y: 2 })).toThrow(StickyInputError);
    expect(() => parseItemInput({ type: "stroke", x: 1, y: 2 })).toThrow(/points/);
  });

  it("reads a patch and refuses an empty one or a type change", () => {
    expect(parseItemPatch({ color: "teal", locked: true })).toEqual({ color: "teal", locked: true });
    expect(() => parseItemPatch({})).toThrow(StickyInputError);
    expect(() => parseItemPatch({ type: "text" })).toThrow(StickyInputError);
  });
});

describe("0000233 REQ-004 strokes and the hit test (ADR-0242)", () => {
  it("simplifies a straight run and caps the points", () => {
    const line = Array.from({ length: 200 }, (_, index) => [index, 0]).flat();
    expect(simplifyStroke(line)).toEqual([0, 0, 199, 0]);
    const zigzag = Array.from({ length: 3000 }, (_, index) => [index * 5, index % 2 === 0 ? 0 : 40]).flat();
    expect(simplifyStroke(zigzag).length).toBeLessThanOrEqual(MAX_STROKE_POINTS * 2);
  });

  it("builds a stroke input from canvas points with its box", () => {
    const input = strokeFromPoints([100, 100, 150, 120, 200, 100], { tool: "highlighter", color: "yellow" });
    expect(input).toMatchObject({ type: "stroke", tool: "highlighter", thickness: 16 });
    expect(input.x).toBeLessThan(100);
    expect(input.points[0]).toBeGreaterThan(0);
  });

  it("finds the top item at a point and the strokes near a path", () => {
    const doc = new Y.Doc();
    const low = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0, width: 200, height: 200 });
    const high = addItem(doc, { type: "sticky", x: 50, y: 50 });
    const stroke = addItem(doc, strokeFromPoints([400, 400, 500, 400], { tool: "pen" }));
    const items = listItems(doc);
    expect(itemAt(items, { x: 60, y: 60 }, 4)?.id).toBe(high.id);
    expect(itemAt(items, { x: 10, y: 10 }, 4)?.id).toBe(low.id);
    expect(itemAt(items, { x: 450, y: 402 }, 4)?.id).toBe(stroke.id);
    expect(itemAt(items, { x: 450, y: 440 }, 4)).toBeNull();
    expect(strokesNear(items, [440, 380, 460, 420], 4)).toEqual([stroke.id]);
    expect(strokesNear(items, [440, 300, 460, 320], 4)).toEqual([]);
  });
});
