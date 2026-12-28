import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CONNECTORS_ROOT,
  FRAMES_ROOT,
  LANES_ROOT,
  MAX_CANVAS_LANES,
  PHASES,
  PHASE_KINDS,
  STICKY_KINDS,
  BoardObjectsFullError,
  StickyInputError,
  addConnector,
  addFrame,
  addLane,
  addSticky,
  checkChangedObjects,
  checkChangedStickies,
  checkRoots,
  checkStickyValue,
  connectorBetween,
  deleteConnector,
  deleteFrame,
  deleteLane,
  deleteSticky,
  exportCanvas,
  getSticky,
  importCanvas,
  listConnectors,
  listFrames,
  listLanes,
  parseCanvasJson,
  parseConnectorInput,
  parseFrameInput,
  parseFramePatch,
  parseLaneInput,
  parseLanePatch,
  parseStickyInput,
  parseStickyPatch,
  serialiseCanvas,
  updateFrame,
  updateLane,
  updateSticky,
} from "../src/index";

const event = (doc: Y.Doc, text = "Order placed") => addSticky(doc, { text, x: 0, y: 0 });

describe("REQ-001 AC-1: pivotal events", () => {
  it("stores pivotal true, and a patch of false removes the key", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order placed", x: 0, y: 0, pivotal: true });
    expect(sticky.pivotal).toBe(true);
    expect(getSticky(doc, sticky.id)?.pivotal).toBe(true);
    updateSticky(doc, sticky.id, { pivotal: false });
    expect(getSticky(doc, sticky.id)).not.toHaveProperty("pivotal");
    updateSticky(doc, sticky.id, { pivotal: true });
    expect(getSticky(doc, sticky.id)?.pivotal).toBe(true);
  });

  it("adds no key for pivotal false on create", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Paid", x: 0, y: 0, pivotal: false });
    expect(getSticky(doc, sticky.id)).not.toHaveProperty("pivotal");
  });

  it("the schema check accepts pivotal true and refuses any other value", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Paid", x: 0, y: 0, pivotal: true });
    const map = doc.getMap<Y.Map<unknown>>("stickies").get(sticky.id)!;
    expect(checkStickyValue(sticky.id, map)).toBeNull();
    map.set("pivotal", "yes");
    expect(checkStickyValue(sticky.id, map)).toMatch(/pivotal/);
  });

  it("the body parsers take a pivotal boolean and refuse anything else", () => {
    expect(parseStickyInput({ text: "a", x: 0, y: 0, pivotal: true }).pivotal).toBe(true);
    expect(parseStickyPatch({ pivotal: false })).toEqual({ pivotal: false });
    expect(() => parseStickyPatch({ pivotal: "true" })).toThrow(StickyInputError);
  });
});

describe("REQ-001 AC-2: the label kind", () => {
  it("is the twelfth kind, and no phase palette lists it", () => {
    expect(STICKY_KINDS).toHaveLength(12);
    expect(STICKY_KINDS.at(-1)).toBe("label");
    for (const phase of PHASES) expect(PHASE_KINDS[phase]).not.toContain("label");
  });

  it("a label sticky passes the schema check", () => {
    const doc = new Y.Doc();
    const label = addSticky(doc, { text: "Checkout", kind: "label", x: 0, y: 0 });
    expect(checkChangedStickies(doc, [label.id])).toBeNull();
  });
});

describe("REQ-001 AC-3: lanes, frames, and connectors", () => {
  it("adds, updates, lists, and deletes lanes, sorted top to bottom", () => {
    const doc = new Y.Doc();
    const low = addLane(doc, { name: "Payments", y: 400 });
    const high = addLane(doc, { name: "Customer", y: 0, height: 150 });
    expect(listLanes(doc).map((lane) => lane.name)).toEqual(["Customer", "Payments"]);
    expect(high.height).toBe(150);
    expect(low.height).toBeGreaterThan(0);
    expect(updateLane(doc, low.id, { name: "Billing", y: -100, height: 300 })).toBe(true);
    expect(listLanes(doc)[0]).toMatchObject({ id: low.id, name: "Billing", y: -100, height: 300 });
    expect(updateLane(doc, "33333333-3333-4333-8333-333333333333", { name: "X" })).toBe(false);
    expect(deleteLane(doc, high.id)).toBe(true);
    expect(deleteLane(doc, high.id)).toBe(false);
    expect(listLanes(doc)).toHaveLength(1);
  });

  it("refuses a bad lane name or size", () => {
    const doc = new Y.Doc();
    expect(() => addLane(doc, { name: " ", y: 0 })).toThrow(RangeError);
    expect(() => addLane(doc, { name: "Lane", y: 0, height: 5 })).toThrow(RangeError);
    expect(() => addLane(doc, { name: "Lane", y: Number.NaN })).toThrow(RangeError);
  });

  it("refuses a lane past the cap and writes nothing", () => {
    const doc = new Y.Doc();
    for (let index = 0; index < MAX_CANVAS_LANES; index += 1) addLane(doc, { name: `Lane ${index}`, y: index * 300 });
    expect(() => addLane(doc, { name: "One more", y: 0 })).toThrow(BoardObjectsFullError);
    expect(listLanes(doc)).toHaveLength(MAX_CANVAS_LANES);
  });

  it("adds, updates, lists, and deletes frames", () => {
    const doc = new Y.Doc();
    const frame = addFrame(doc, { name: "Checkout", x: 10, y: 20 });
    expect(frame.width).toBeGreaterThan(0);
    expect(updateFrame(doc, frame.id, { width: 900, height: 500, x: 0 })).toBe(true);
    expect(listFrames(doc)[0]).toMatchObject({ name: "Checkout", x: 0, y: 20, width: 900, height: 500 });
    expect(() => updateFrame(doc, frame.id, { width: -1 })).toThrow(RangeError);
    expect(deleteFrame(doc, frame.id)).toBe(true);
    expect(listFrames(doc)).toEqual([]);
  });

  it("connects two stickies once, and lists only connectors whose ends exist", () => {
    const doc = new Y.Doc();
    const a = event(doc, "A");
    const b = event(doc, "B");
    const connector = addConnector(doc, { from: a.id, to: b.id });
    expect(addConnector(doc, { from: a.id, to: b.id }).id).toBe(connector.id);
    expect(connectorBetween(doc, b.id, a.id)?.id).toBe(connector.id);
    expect(listConnectors(doc)).toEqual([connector]);
    expect(() => addConnector(doc, { from: a.id, to: a.id })).toThrow(RangeError);
    expect(() => addConnector(doc, { from: a.id, to: "33333333-3333-4333-8333-333333333333" })).toThrow(RangeError);
    expect(deleteConnector(doc, connector.id)).toBe(true);
    expect(listConnectors(doc)).toEqual([]);
  });
});

describe("REQ-001 AC-4: deleting a sticky deletes its connectors in one transaction", () => {
  it("removes the connectors with the sticky, and one undo brings both back", () => {
    const doc = new Y.Doc();
    const a = event(doc, "A");
    const b = event(doc, "B");
    const c = event(doc, "C");
    addConnector(doc, { from: a.id, to: b.id });
    const kept = addConnector(doc, { from: b.id, to: c.id });
    addConnector(doc, { from: c.id, to: a.id });
    const origin = {};
    const manager = new Y.UndoManager([doc.getMap("stickies"), doc.getMap(CONNECTORS_ROOT)], {
      trackedOrigins: new Set([origin]),
    });
    let transactions = 0;
    doc.on("afterTransaction", () => (transactions += 1));
    doc.transact(() => deleteSticky(doc, a.id), origin);
    expect(transactions).toBe(1);
    expect(listConnectors(doc)).toEqual([kept]);
    expect(doc.getMap(CONNECTORS_ROOT).size).toBe(1);
    manager.undo();
    expect(getSticky(doc, a.id)).toBeDefined();
    expect(listConnectors(doc)).toHaveLength(3);
  });
});

describe("REQ-001 AC-5: the schema check reads the new roots", () => {
  it("allows the three roots", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Lane", y: 0 });
    addFrame(doc, { name: "Frame", x: 0, y: 0 });
    expect(checkRoots(doc)).toBeNull();
  });

  it("accepts good entries and refuses a bad field, name, size, or self connector", () => {
    const doc = new Y.Doc();
    const lane = addLane(doc, { name: "Lane", y: 0 });
    const frame = addFrame(doc, { name: "Frame", x: 0, y: 0 });
    const a = event(doc, "A");
    const b = event(doc, "B");
    const connector = addConnector(doc, { from: a.id, to: b.id });
    expect(checkChangedObjects(doc, LANES_ROOT, [lane.id])).toBeNull();
    expect(checkChangedObjects(doc, FRAMES_ROOT, [frame.id])).toBeNull();
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toBeNull();
    doc.getMap<Y.Map<unknown>>(LANES_ROOT).get(lane.id)!.set("colour", "red");
    expect(checkChangedObjects(doc, LANES_ROOT, [lane.id])).toMatch(/colour/);
    doc.getMap<Y.Map<unknown>>(FRAMES_ROOT).get(frame.id)!.set("name", "\u202e");
    expect(checkChangedObjects(doc, FRAMES_ROOT, [frame.id])).toMatch(/name/);
    doc.getMap<Y.Map<unknown>>(CONNECTORS_ROOT).get(connector.id)!.set("to", a.id);
    expect(checkChangedObjects(doc, CONNECTORS_ROOT, [connector.id])).toMatch(/itself/);
  });

  it("refuses a frame below the smallest size, and passes a deleted key", () => {
    const doc = new Y.Doc();
    const frame = addFrame(doc, { name: "Frame", x: 0, y: 0 });
    doc.getMap<Y.Map<unknown>>(FRAMES_ROOT).get(frame.id)!.set("width", 1);
    expect(checkChangedObjects(doc, FRAMES_ROOT, [frame.id])).toMatch(/width/);
    deleteFrame(doc, frame.id);
    expect(checkChangedObjects(doc, FRAMES_ROOT, [frame.id])).toBeNull();
  });

  it("parses REST bodies and refuses unknown fields", () => {
    expect(parseLaneInput({ name: "Lane", y: 0 })).toEqual({ name: "Lane", y: 0 });
    expect(parseLanePatch({ height: 120 })).toEqual({ height: 120 });
    expect(parseFrameInput({ name: "Frame", x: 1, y: 2, width: 300, height: 200 })).toMatchObject({ width: 300 });
    expect(parseFramePatch({ name: "  Renamed  " })).toEqual({ name: "Renamed" });
    expect(parseConnectorInput({ from: "11111111-1111-4111-8111-111111111111", to: "22222222-2222-4222-8222-222222222222" })).toBeTruthy();
    expect(() => parseLaneInput({ name: "Lane", y: 0, colour: "red" })).toThrow(StickyInputError);
    expect(() => parseLanePatch({})).toThrow(StickyInputError);
    expect(() => parseConnectorInput({ from: "x", to: "y" })).toThrow(StickyInputError);
  });
});

describe("REQ-001 AC-6: the canvas file carries board objects", () => {
  it("exports and imports lanes, frames, connectors, and pivotal, and skips held ids", () => {
    const doc = new Y.Doc();
    const a = addSticky(doc, { text: "A", x: 0, y: 0, pivotal: true });
    const b = event(doc, "B");
    addLane(doc, { name: "Customer", y: 0 });
    addFrame(doc, { name: "Checkout", x: 0, y: 0 });
    addConnector(doc, { from: a.id, to: b.id });
    const file = parseCanvasJson(serialiseCanvas(exportCanvas(doc, "canvas-1")));
    expect(file.version).toBe(2);
    expect(file.stickies.find((sticky) => sticky.id === a.id)?.pivotal).toBe(true);
    expect(file.lanes).toHaveLength(1);
    expect(file.frames).toHaveLength(1);
    expect(file.connectors).toHaveLength(1);

    const copy = new Y.Doc();
    importCanvas(copy, file);
    expect(listLanes(copy)).toEqual(listLanes(doc));
    expect(listFrames(copy)).toEqual(listFrames(doc));
    expect(listConnectors(copy)).toEqual(listConnectors(doc));
    expect(getSticky(copy, a.id)?.pivotal).toBe(true);
    importCanvas(copy, file);
    expect(listLanes(copy)).toHaveLength(1);
  });

  it("writes no object keys for a canvas without them", () => {
    const doc = new Y.Doc();
    event(doc);
    const data = exportCanvas(doc, "canvas-1");
    expect(data).not.toHaveProperty("lanes");
    expect(data).not.toHaveProperty("frames");
    expect(data).not.toHaveProperty("connectors");
  });

  it("refuses a file with a bad lane", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Lane", y: 0 });
    const data = JSON.parse(serialiseCanvas(exportCanvas(doc, "canvas-1")));
    data.lanes[0].height = "tall";
    expect(() => parseCanvasJson(JSON.stringify(data))).toThrow(/lane 1/);
  });
});
