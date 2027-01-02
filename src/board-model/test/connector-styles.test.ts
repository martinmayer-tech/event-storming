// 0000237 REQ-001 (ADR-0243): connectors take a style, an arrow, and a label, and join any two stickies or items.
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CONNECTORS_ROOT,
  ITEMS_ROOT,
  StickyInputError,
  addConnector,
  addItem,
  addSticky,
  checkChangedObjects,
  connectorArrow,
  connectorStyle,
  deleteItems,
  exportCanvas,
  importCanvas,
  listConnectors,
  parseCanvasJson,
  parseConnectorInput,
  parseConnectorPatch,
  serialiseCanvas,
  updateConnector,
} from "../src/index";

const shape = (doc: Y.Doc, x = 0) => addItem(doc, { type: "shape", shape: "rectangle", x, y: 0 });

describe("REQ-001 AC-2: any two items join, with a style, an arrow, and a label", () => {
  it("joins a shape to a sticky and stores the fields", () => {
    const doc = new Y.Doc();
    const box = shape(doc);
    const sticky = addSticky(doc, { text: "Order placed", x: 400, y: 0 });
    const connector = addConnector(doc, { from: box.id, to: sticky.id, style: "elbow", arrow: "both", label: "sends" });
    expect(connector).toMatchObject({ style: "elbow", arrow: "both", label: "sends" });
    expect(listConnectors(doc)).toEqual([connector]);
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toBeNull();
  });

  it("refuses an end the canvas does not hold", () => {
    const doc = new Y.Doc();
    const box = shape(doc);
    expect(() => addConnector(doc, { from: box.id, to: "33333333-3333-4333-8333-333333333333" })).toThrow(RangeError);
  });

  it("changes the style, the arrow, and the label, and an empty label removes the field", () => {
    const doc = new Y.Doc();
    const a = shape(doc);
    const b = shape(doc, 400);
    const connector = addConnector(doc, { from: a.id, to: b.id });
    expect(updateConnector(doc, connector.id, { style: "curved", arrow: "none", label: "  then  " })).toBe(true);
    expect(listConnectors(doc)[0]).toMatchObject({ style: "curved", arrow: "none", label: "then" });
    updateConnector(doc, connector.id, { label: "" });
    expect(listConnectors(doc)[0]).not.toHaveProperty("label");
    expect(updateConnector(doc, "33333333-3333-4333-8333-333333333333", { style: "elbow" })).toBe(false);
    expect(() => updateConnector(doc, connector.id, { label: "x".repeat(121) })).toThrow(RangeError);
  });

  it("deletes the connectors of a deleted item in the same transaction", () => {
    const doc = new Y.Doc();
    const a = shape(doc);
    const b = shape(doc, 400);
    addConnector(doc, { from: a.id, to: b.id });
    const origin = {};
    const manager = new Y.UndoManager([doc.getMap(ITEMS_ROOT), doc.getMap(CONNECTORS_ROOT)], { trackedOrigins: new Set([origin]) });
    let transactions = 0;
    doc.on("afterTransaction", () => (transactions += 1));
    doc.transact(() => deleteItems(doc, [a.id]), origin);
    expect(transactions).toBe(1);
    expect(doc.getMap(CONNECTORS_ROOT).size).toBe(0);
    manager.undo();
    expect(listConnectors(doc)).toHaveLength(1);
  });
});

describe("REQ-001 AC-1: the check refuses a bad connector field", () => {
  it("refuses an unknown style, an unknown arrow, a long label, and a control character", () => {
    const doc = new Y.Doc();
    const a = shape(doc);
    const b = shape(doc, 400);
    const connector = addConnector(doc, { from: a.id, to: b.id });
    const entry = doc.getMap<Y.Map<unknown>>(CONNECTORS_ROOT).get(connector.id)!;
    entry.set("style", "zigzag");
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toMatch(/style/);
    entry.set("style", "elbow");
    entry.set("arrow", "sideways");
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toMatch(/arrow/);
    entry.set("arrow", "start");
    entry.set("label", "x".repeat(121));
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toMatch(/label/);
    entry.set("label", "a\u0007b");
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toMatch(/label/);
    entry.set("label", "ok");
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toBeNull();
  });

  it("parses REST bodies with the new fields and refuses bad ones", () => {
    const from = "11111111-1111-4111-8111-111111111111";
    const to = "22222222-2222-4222-8222-222222222222";
    expect(parseConnectorInput({ from, to, style: "curved", arrow: "start", label: " hi " })).toEqual({
      from,
      to,
      style: "curved",
      arrow: "start",
      label: "hi",
    });
    expect(() => parseConnectorInput({ from, to, style: "wavy" })).toThrow(StickyInputError);
    expect(parseConnectorPatch({ label: "" })).toEqual({ label: "" });
    expect(() => parseConnectorPatch({})).toThrow(StickyInputError);
    expect(() => parseConnectorPatch({ from })).toThrow(StickyInputError);
    expect(() => parseConnectorPatch({ arrow: "up" })).toThrow(StickyInputError);
  });
});

describe("REQ-001 AC-3: old connectors read as before", () => {
  it("reads a connector with no style as straight with a head at the end", () => {
    const doc = new Y.Doc();
    const a = addSticky(doc, { text: "A", x: 0, y: 0 });
    const b = addSticky(doc, { text: "B", x: 300, y: 0 });
    const connector = addConnector(doc, { from: a.id, to: b.id });
    expect(connector).not.toHaveProperty("style");
    expect(connectorStyle(connector)).toBe("straight");
    expect(connectorArrow(connector)).toBe("end");
  });

  it("carries styled connectors to items through the canvas file", () => {
    const source = new Y.Doc();
    const a = shape(source);
    const b = addSticky(source, { text: "B", x: 300, y: 0 });
    addConnector(source, { from: a.id, to: b.id, style: "curved", label: "flows" });
    const file = exportCanvas(source, "c1");
    expect(file.connectors).toHaveLength(1);
    const target = new Y.Doc();
    importCanvas(target, parseCanvasJson(serialiseCanvas(file)));
    expect(listConnectors(target)).toEqual([expect.objectContaining({ style: "curved", label: "flows" })]);
  });
});
