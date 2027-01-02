// 0000233 REQ-006: the canvas file, snapshots, and the board image carry items (ADR-0240).
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CanvasJsonError,
  ItemsFullError,
  MAX_CANVAS_ITEMS,
  addItem,
  addSticky,
  boardImageInputOf,
  deleteItems,
  exportCanvas,
  importCanvas,
  listItems,
  loadSnapshot,
  parseCanvasJson,
  putItems,
  serialiseCanvas,
  snapshotState,
  type Item,
} from "../src/index";
import { approximateMeasure, renderBoardSvg } from "../src/image";

const measures = { plain: approximateMeasure, bold: approximateMeasure };

/** A canvas with one item of each type and one sticky. */
function board(): Y.Doc {
  const doc = new Y.Doc();
  addSticky(doc, { text: "Order placed", x: 0, y: 0 });
  addItem(doc, { type: "shape", shape: "diamond", text: "Approve & <ship>?", color: "green", x: 300, y: 0 }, { author: "agent:t1" });
  addItem(doc, { type: "stroke", tool: "highlighter", points: [0, 0, 40, 20, 80, 0], x: 0, y: 300 });
  addItem(doc, { type: "text", text: "Free words", fontSize: 32, x: 300, y: 300 });
  addItem(doc, { type: "sticky", text: "Plain note", x: 600, y: 0 });
  return doc;
}

/** The fields a file keeps: an item without its agent marks. */
function kept(items: readonly Item[]): Item[] {
  return items.map((item) => {
    const rest: Item = { ...item };
    delete rest.author;
    delete rest.batch;
    return rest;
  });
}

function fileWith(items: unknown[]): string {
  return JSON.stringify({ format: "eventstorming-canvas", version: 2, canvasId: "c1", exportedAt: "now", stickies: [], items });
}

describe("0000233 REQ-006 AC-1: the canvas file", () => {
  it("writes an items list only when the canvas holds items, at version 2", () => {
    const empty = new Y.Doc();
    addSticky(empty, { text: "Alone", x: 0, y: 0 });
    expect(exportCanvas(empty, "c1")).not.toHaveProperty("items");
    const data = exportCanvas(board(), "c1");
    expect(data.version).toBe(2);
    expect(data.items).toHaveLength(4);
    expect(data.items!.some((item) => "author" in item)).toBe(false);
  });

  it("round trips every item into an empty canvas", () => {
    const source = board();
    const target = new Y.Doc();
    importCanvas(target, parseCanvasJson(serialiseCanvas(exportCanvas(source, "c1"))));
    expect(listItems(target)).toEqual(kept(listItems(source)));
  });

  it("skips an item whose id the canvas holds", () => {
    const source = board();
    const data = parseCanvasJson(serialiseCanvas(exportCanvas(source, "c1")));
    const target = new Y.Doc();
    importCanvas(target, data);
    const shape = listItems(target).find((item) => item.type === "shape")!;
    importCanvas(target, data);
    expect(listItems(target)).toHaveLength(4);
    expect(listItems(target).find((item) => item.id === shape.id)).toEqual(shape);
  });

  it("throws the file error for a bad item", () => {
    const good = exportCanvas(board(), "c1").items![0]!;
    expect(() => parseCanvasJson(fileWith([{ ...good, type: "blob" }]))).toThrow(CanvasJsonError);
    expect(() => parseCanvasJson(fileWith([{ ...good, colour: "red" }]))).toThrow(/item 1/);
    expect(() => parseCanvasJson(fileWith([good, good]))).toThrow(/duplicate item id/);
    expect(() => parseCanvasJson(fileWith([good]).replace('"items":[', '"items":{').replace(/\]\}$/, "}}"))).toThrow(CanvasJsonError);
  });

  it("refuses an import past the item cap and writes nothing", () => {
    const target = new Y.Doc();
    const filler: Item[] = [];
    for (let index = 0; index < MAX_CANVAS_ITEMS; index++) {
      filler.push({ id: crypto.randomUUID(), type: "sticky", x: 0, y: 0, width: 10, height: 10, z: index, color: "yellow", createdAt: index, text: "" });
    }
    putItems(target, filler);
    const data = parseCanvasJson(serialiseCanvas(exportCanvas(board(), "c1")));
    expect(() => importCanvas(target, data)).toThrow(ItemsFullError);
    expect(listItems(target)).toHaveLength(MAX_CANVAS_ITEMS);
  });
});

describe("0000233 REQ-006 AC-2: snapshots", () => {
  it("copies the items and puts them back on load", () => {
    const doc = board();
    const before = listItems(doc);
    const state = snapshotState(doc);
    deleteItems(doc, before.map((item) => item.id));
    expect(listItems(doc)).toHaveLength(0);
    const loaded = loadSnapshot(state);
    expect(listItems(loaded)).toEqual(before);
    expect(boardImageInputOf(loaded).items).toEqual(before);
  });
});

describe("0000233 REQ-006 AC-3: the board image", () => {
  it("draws a mark for each item above the stickies, in z order", () => {
    const doc = board();
    const { svg } = renderBoardSvg(boardImageInputOf(doc), { measures });
    const marks = [...svg.matchAll(/data-item="(\w+)"/g)].map((match) => match[1]);
    expect(marks).toEqual(["shape", "stroke", "text", "sticky"]);
    expect(svg.indexOf("data-item=")).toBeGreaterThan(svg.lastIndexOf('class="sticky"'));
    // The diamond draws as a polygon with its text escaped and in the palette text colour.
    expect(svg).toContain(">&amp;</tspan>");
    expect(svg).toContain(">&lt;ship&gt;?</tspan>");
    expect(svg).toMatch(/data-item="shape"[^>]*>.*?<polygon[^>]*fill="#8fd694"/);
    // The highlighter draws a round path at its thickness and alpha.
    expect(svg).toMatch(/<path[^>]*stroke-width="16"[^>]*stroke-linecap="round"[^>]*stroke-linejoin="round"[^>]*stroke-opacity="0.35"/);
    expect(svg).toContain(">Free words</tspan>");
    expect(svg).toContain(">Plain note</tspan>");
  });

  it("orders by z and counts items in the image bounds", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Here", x: 0, y: 0 });
    const top = addItem(doc, { type: "shape", shape: "circle", x: 3000, y: 2000, z: 9 });
    addItem(doc, { type: "shape", shape: "rounded", x: 3000, y: 2000, z: 2 });
    const { svg, area } = renderBoardSvg(boardImageInputOf(doc), { measures });
    expect(area.x + area.width).toBeGreaterThanOrEqual(top.x + top.width);
    expect(area.y + area.height).toBeGreaterThanOrEqual(top.y + top.height);
    expect(svg.indexOf("<rect x=\"0\" y=\"0\" width=\"160\" height=\"120\" rx")).toBeLessThan(svg.indexOf("<ellipse"));
  });
});
