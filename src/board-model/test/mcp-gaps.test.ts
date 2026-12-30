// 0000192: the four bundle 7 MCP gaps (ADR-0202).
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import * as model from "../src/index";
import {
  addLane,
  addSticky,
  applyStickyBatch,
  arrangeBoard,
  checkChangedStickies,
  eventLinkHolds,
  exportCanvas,
  getSticky,
  importCanvas,
  listLanes,
  listStickies,
  parseCanvasJson,
  parseStickyBatch,
  planArrangement,
  stickiesOf,
  stickySize,
  type Sticky,
} from "../src/index";

const BATCH = "0b7a9c4e-1f2d-4e3a-9b8c-7d6e5f4a3b2c";
const AGENT = "agent:5c0ffee0-0000-4000-8000-000000000001";
const MARK = { author: AGENT, batch: BATCH };

function lanedBatch(doc: Y.Doc) {
  return applyStickyBatch(
    doc,
    parseStickyBatch({
      lanes: [
        { key: "a", name: "Customer" },
        { key: "b", name: "Shop" },
      ],
      stickies: [
        { text: "Order placed", lane: "a" },
        { text: "Payment taken", lane: "b" },
        { text: "Too slow", kind: "hotspot", event: 1 },
        { text: "Upsell", kind: "opportunity", event: 0 },
        { text: "Order: a request", kind: "glossary" },
      ],
    }),
    MARK,
  );
}

describe("REQ-001: a batch sticky keeps its link to its event", () => {
  it("AC-1: stores the id of the linked event in the event field", () => {
    const doc = new Y.Doc();
    const result = lanedBatch(doc);
    const [first, second, hotspot, opportunity, glossary] = result.stickies;
    expect(hotspot!.event).toBe(second!.id);
    expect(opportunity!.event).toBe(first!.id);
    expect(getSticky(doc, hotspot!.id)!.event).toBe(second!.id);
    expect(glossary!.event).toBeUndefined();
    expect(first!.event).toBeUndefined();
  });

  it("AC-1: the schema check allows only a sticky id in the event field", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Hot", kind: "hotspot", x: 0, y: 0 });
    stickiesOf(doc).get(sticky.id)!.set("event", "5c0ffee0-0000-4000-8000-000000000002");
    expect(checkChangedStickies(doc, [sticky.id])).toBeNull();
    stickiesOf(doc).get(sticky.id)!.set("event", "not an id");
    expect(checkChangedStickies(doc, [sticky.id])).toBe("event is not a sticky id");
    // A reader drops a bad link.
    expect(getSticky(doc, sticky.id)!.event).toBeUndefined();
  });

  it("AC-2: export and import keep the link", () => {
    const doc = new Y.Doc();
    const result = lanedBatch(doc);
    const file = exportCanvas(doc, "c1", new Date(0));
    const hotspot = file.stickies.find((sticky) => sticky.kind === "hotspot")!;
    expect(hotspot.event).toBe(result.stickies[1]!.id);
    const copy = new Y.Doc();
    importCanvas(copy, parseCanvasJson(JSON.stringify(file)));
    expect(getSticky(copy, hotspot.id)!.event).toBe(result.stickies[1]!.id);
    expect(() => parseCanvasJson(JSON.stringify({ ...file, stickies: [{ ...hotspot, event: "nope" }] }))).toThrow(/invalid event/);
  });

  it("AC-3: the link holds while the sticky stays in its event's column", () => {
    const event = { kind: "domain-event" as const, x: 1000, y: 0 };
    const pivotal = { ...event, pivotal: true as const };
    expect(eventLinkHolds({ x: 1012 }, event)).toBe(true);
    expect(eventLinkHolds({ x: 976 }, event)).toBe(true);
    expect(eventLinkHolds({ x: 975 }, event)).toBe(false);
    // The next plain column starts 168 to the right, past the event's own width.
    expect(eventLinkHolds({ x: 1168 }, event)).toBe(false);
    // 0000202 (ADR-0204): a pivotal event's column is its own drawn width, with no clear column.
    expect(eventLinkHolds({ x: 1000 + 207 }, pivotal)).toBe(true);
    expect(eventLinkHolds({ x: 1000 + 208 }, pivotal)).toBe(false);
  });

  it("AC-4: Tidy up keeps a linked sticky with its event, though another event sits nearer", () => {
    const left = { id: "00000000-0000-4000-8000-000000000001", kind: "domain-event" as const, x: 0, y: 0, createdAt: 1 };
    const right = { id: "00000000-0000-4000-8000-000000000002", kind: "domain-event" as const, x: 200, y: 0, createdAt: 2 };
    // The hotspot sits under the left event's column, nearer the right event's top-left corner than the left one's.
    const hotspot = { id: "00000000-0000-4000-8000-000000000003", kind: "hotspot" as const, x: 130, y: 400, createdAt: 3, event: left.id };
    const plan = planArrangement({ stickies: [left, right, hotspot], lanes: [], frames: [], connectors: [] });
    const spot = plan.stickies.find((entry) => entry.id === hotspot.id)!;
    const leftSpot = plan.stickies.find((entry) => entry.id === left.id)!;
    expect(spot.x).toBe(leftSpot.x);
    // Without the link, the tidy takes the nearer event.
    const unlinked = planArrangement({ stickies: [left, right, { ...hotspot, event: undefined }], lanes: [], frames: [], connectors: [] });
    const rightSpot = unlinked.stickies.find((entry) => entry.id === right.id)!;
    expect(unlinked.stickies.find((entry) => entry.id === hotspot.id)!.x).toBe(rightSpot.x);
  });
});

function bottomOf(sticky: Pick<Sticky, "kind" | "y" | "pivotal">): number {
  return sticky.y + stickySize(sticky).height;
}

describe("REQ-002: glossary stickies sit below the flow", () => {
  it("AC-1: a batch glossary with no lane and no event lands below every lane", () => {
    const doc = new Y.Doc();
    const result = lanedBatch(doc);
    const glossary = result.stickies[4]!;
    const lowest = Math.max(...listLanes(doc).map((lane) => lane.y + lane.height));
    expect(glossary.y).toBeGreaterThanOrEqual(lowest + 8);
    // No other sticky sits lower.
    for (const sticky of result.stickies.slice(0, 4)) expect(bottomOf(sticky)).toBeLessThanOrEqual(glossary.y);
  });

  it("AC-1: it lands below the lanes and stickies already on the board", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Ops", y: 0, height: 300 });
    addSticky(doc, { text: "Old term", kind: "glossary", x: 0, y: 900 });
    const result = applyStickyBatch(
      doc,
      parseStickyBatch({ stickies: [{ text: "Shipped", lane: "Ops" }, { text: "Ship: send out", kind: "glossary" }] }),
      MARK,
    );
    expect(result.stickies[1]!.y).toBeGreaterThanOrEqual(900 + 120 + 8);
  });

  it("AC-1: with no lanes, it sits past the reach of Tidy up below the event row", () => {
    const doc = new Y.Doc();
    const result = applyStickyBatch(
      doc,
      parseStickyBatch({ stickies: [{ text: "Shipped" }, { text: "Ship: send out", kind: "glossary" }] }),
      MARK,
    );
    const [event, glossary] = result.stickies;
    expect(glossary!.y - event!.y).toBeGreaterThanOrEqual(432);
    expect(arrangeBoard(doc).moved).toBeGreaterThanOrEqual(0);
    const tidied = listStickies(doc).find((sticky) => sticky.kind === "glossary")!;
    const tidiedEvent = listStickies(doc).find((sticky) => sticky.kind === "domain-event")!;
    expect(tidied.y - tidiedEvent.y).toBeGreaterThanOrEqual(432);
  });

  it("AC-2: Tidy up moves a glossary from above the lanes to a row below the lowest lane, and a second tidy writes nothing", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Customer", y: 400, height: 200 });
    addLane(doc, { name: "Shop", y: 700, height: 200 });
    addSticky(doc, { text: "Order placed", x: 0, y: 450 });
    addSticky(doc, { text: "Paid", x: 200, y: 750 });
    // Close to an event, but above the lanes, where the old layout put it.
    addSticky(doc, { text: "Order: a request", kind: "glossary", x: 0, y: 250 });
    arrangeBoard(doc);
    const lowest = Math.max(...listLanes(doc).map((lane) => lane.y + lane.height));
    const glossary = listStickies(doc).find((sticky) => sticky.kind === "glossary")!;
    expect(glossary.y).toBeGreaterThanOrEqual(lowest);
    const lanes = listLanes(doc);
    for (const lane of lanes) {
      const centre = glossary.y + stickySize(glossary).height / 2;
      expect(centre >= lane.y && centre < lane.y + lane.height).toBe(false);
    }
    expect(arrangeBoard(doc)).toEqual({ moved: 0, lanes: 0, frames: 0 });
  });

  it("AC-2: a glossary joins an event in a tidy only by a connector or a batch link", () => {
    const doc = new Y.Doc();
    const event = addSticky(doc, { text: "Order placed", x: 0, y: 0 });
    addSticky(doc, { text: "Order: a request", kind: "glossary", x: 0, y: 120 });
    arrangeBoard(doc);
    const glossary = listStickies(doc).find((sticky) => sticky.kind === "glossary")!;
    expect(glossary.y - getSticky(doc, event.id)!.y).toBeGreaterThanOrEqual(432);
  });
});

const TIDY = "2d9c1e6f-3b4a-4c5d-8e9f-0a1b2c3d4e5f";

function messyBoard(doc: Y.Doc) {
  addLane(doc, { name: "Customer", y: 0, height: 500 });
  const a = addSticky(doc, { text: "Order placed", x: 37, y: 61 });
  const b = addSticky(doc, { text: "Paid", x: 421, y: 99 });
  const c = addSticky(doc, { text: "Slow", kind: "hotspot", x: 430, y: 260 });
  return [a, b, c] as const;
}

describe("REQ-004: an agent's tidy lands as one undoable batch", () => {
  it("AC-1: records the old and new place of each moved object under the batch id", () => {
    const doc = new Y.Doc();
    const [a] = messyBoard(doc);
    const result = arrangeBoard(doc, { author: AGENT, batch: TIDY });
    expect(result.batch).toBe(TIDY);
    const record = model.listMoveRecords(doc).find((entry) => entry.batch === TIDY)!;
    expect(record.author).toBe(AGENT);
    expect(record.places.length).toBe(result.moved + result.lanes + result.frames);
    const place = record.places.find((entry) => entry.id === a.id)!;
    expect(place.root).toBe("stickies");
    expect(place.from).toEqual({ x: 37, y: 61 });
    expect(place.to).toEqual({ x: getSticky(doc, a.id)!.x, y: getSticky(doc, a.id)!.y });
  });

  it("AC-1: a tidy board records nothing, and a tidy with no marks records nothing", () => {
    const doc = new Y.Doc();
    messyBoard(doc);
    expect(arrangeBoard(doc).batch).toBeUndefined();
    expect(model.listMoveRecords(doc)).toEqual([]);
    expect(arrangeBoard(doc, { author: AGENT, batch: TIDY })).toEqual({ moved: 0, lanes: 0, frames: 0 });
    expect(model.listMoveRecords(doc)).toEqual([]);
  });

  it("AC-2: the batch list shows the tidy, and undo puts every object back in one transaction", () => {
    const doc = new Y.Doc();
    const stickies = messyBoard(doc);
    const lanesBefore = listLanes(doc);
    arrangeBoard(doc, { author: AGENT, batch: TIDY });
    const info = model.listAgentBatches(doc).find((entry) => entry.batch === TIDY)!;
    expect(info.author).toBe(AGENT);
    expect(info.stickies).toBe(0);
    expect(info.moved.stickies).toBe(3);
    expect([...info.stickyIds].sort()).toEqual(stickies.map((sticky) => sticky.id).sort());
    let transactions = 0;
    doc.on("afterTransaction", () => (transactions += 1));
    expect(model.undoBatch(doc, TIDY)).toBeGreaterThan(0);
    expect(transactions).toBe(1);
    for (const sticky of stickies) {
      const now = getSticky(doc, sticky.id)!;
      expect({ x: now.x, y: now.y }).toEqual({ x: sticky.x, y: sticky.y });
    }
    expect(listLanes(doc)).toEqual(lanesBefore);
    expect(model.listMoveRecords(doc)).toEqual([]);
    expect(model.listAgentBatches(doc).find((entry) => entry.batch === TIDY)).toBeUndefined();
  });

  it("AC-2: undo keeps a sticky that a person moved after the tidy", () => {
    const doc = new Y.Doc();
    const [a, b] = messyBoard(doc);
    arrangeBoard(doc, { author: AGENT, batch: TIDY });
    model.updateSticky(doc, a.id, { x: 5000, y: 5000 });
    model.undoBatch(doc, TIDY);
    expect(getSticky(doc, a.id)!.x).toBe(5000);
    expect(getSticky(doc, b.id)!.x).toBe(b.x);
  });

  it("AC-2: the board keeps only the newest move records", () => {
    const doc = new Y.Doc();
    for (let n = 0; n < model.MAX_MOVE_RECORDS + 3; n += 1) {
      addSticky(doc, { text: `E${n}`, x: 10_000 - n * 300, y: n * 7 });
      arrangeBoard(doc, { author: AGENT, batch: `2d9c1e6f-3b4a-4c5d-8e9f-${n.toString(16).padStart(12, "0")}` });
    }
    const records = model.listMoveRecords(doc);
    expect(records.length).toBe(model.MAX_MOVE_RECORDS);
    expect(records.some((entry) => entry.batch.endsWith("000000000000"))).toBe(false);
  });

  it("AC-3: the schema check refuses a bad move record", () => {
    const doc = new Y.Doc();
    messyBoard(doc);
    arrangeBoard(doc, { author: AGENT, batch: TIDY });
    expect(model.checkChangedMoves(doc, [TIDY])).toBeNull();
    const entry = model.movesOf(doc).get(TIDY)!;
    entry.set("places", [{ root: "stickies", id: "nope", from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }]);
    expect(model.checkChangedMoves(doc, [TIDY])).toMatch(/place/);
    entry.set("places", [{ root: "lanes", id: TIDY, from: { x: 0, y: 0 }, to: { x: 1, y: 1 } }]);
    expect(model.checkChangedMoves(doc, [TIDY])).toMatch(/place/);
    entry.set("places", "x");
    expect(model.checkChangedMoves(doc, [TIDY])).toMatch(/places/);
    entry.set("places", []);
    entry.set("extra", 1);
    expect(model.checkChangedMoves(doc, [TIDY])).toMatch(/extra/);
    expect(model.checkRoots(doc, ["moves"])).toBeNull();
    expect(model.MAX_MOVE_PLACES).toBe(model.MAX_CANVAS_STICKIES + model.MAX_CANVAS_LANES + model.MAX_CANVAS_FRAMES);
  });
});

const PIVOT = "3e0d2f70-4c5b-4d6e-9fa0-1b2c3d4e5f60";
const PIVOT_MARK = { author: AGENT, batch: PIVOT };

/** Two lanes whose events share the timeline's columns, as a batch lays them out. */
function twoLanes(doc: Y.Doc) {
  return applyStickyBatch(
    doc,
    parseStickyBatch({
      lanes: [
        { key: "a", name: "Customer" },
        { key: "b", name: "Shop" },
      ],
      stickies: [
        { text: "Cart filled", lane: "a" },
        { text: "Order placed", lane: "a" },
        { text: "Stock checked", lane: "b" },
        { text: "Payment taken", lane: "b" },
        { text: "Too slow", kind: "hotspot", event: 3 },
      ],
    }),
    MARK,
  ).stickies;
}

function spansOverlap(a: Sticky, b: Sticky): boolean {
  return a.x < b.x + stickySize(b).width && b.x < a.x + stickySize(a).width;
}

describe("REQ-003: a new pivotal event takes a free column", () => {
  it("AC-1 and AC-2: after an event, it takes a column no sticky of any lane holds, and later stickies move right", () => {
    const doc = new Y.Doc();
    const [cart, ordered, stock, paid, slow] = twoLanes(doc);
    const result = model.addPivotalEvent(doc, { text: "Order confirmed", after: ordered!.id }, PIVOT_MARK);
    const pivotal = getSticky(doc, result.sticky.id)!;
    expect(pivotal).toMatchObject({ kind: "domain-event", pivotal: true, batch: PIVOT, author: AGENT, y: ordered!.y });
    expect(pivotal.x).toBeGreaterThanOrEqual(ordered!.x + stickySize(ordered!).width + 8);
    for (const other of listStickies(doc)) {
      if (other.id === pivotal.id) continue;
      expect(spansOverlap(pivotal, other), other.text).toBe(false);
    }
    // The stickies after it moved right by the same step, and the ones before it stayed.
    const step = getSticky(doc, paid!.id)!.x - paid!.x;
    expect(step).toBeGreaterThan(0);
    expect(getSticky(doc, slow!.id)!.x - slow!.x).toBe(step);
    // The other lane's later event moves too, so time still runs left to right across lanes.
    expect(getSticky(doc, stock!.id)!.x - stock!.x).toBe(step);
    expect(getSticky(doc, cart!.id)!.x).toBe(cart!.x);
    expect(result.moved).toEqual({ stickies: 3, frames: 0 });
  });

  it("AC-1: takes the free room with no moves when the gap already fits it", () => {
    const doc = new Y.Doc();
    const after = addSticky(doc, { text: "Ordered", x: 0, y: 0 });
    const later = addSticky(doc, { text: "Shipped", x: 1000, y: 0 });
    const result = model.addPivotalEvent(doc, { text: "Paid", after: after.id }, PIVOT_MARK);
    expect(result.sticky.x).toBe(160 + 8);
    expect(getSticky(doc, later.id)!.x).toBe(1000);
    expect(result.moved).toEqual({ stickies: 0, frames: 0 });
    expect(model.listMoveRecords(doc)).toEqual([]);
  });

  it("AC-1: keeps a pivotal event's own stickies in its column", () => {
    const doc = new Y.Doc();
    const result = applyStickyBatch(
      doc,
      parseStickyBatch({ stickies: [{ text: "Booked", pivotal: true }, { text: "Late", kind: "hotspot", event: 0 }, { text: "Paid" }] }),
      MARK,
    ).stickies;
    const added = model.addPivotalEvent(doc, { text: "Confirmed", after: result[0]!.id }, PIVOT_MARK);
    const hotspot = getSticky(doc, result[1]!.id)!;
    expect(hotspot.x).toBe(result[1]!.x);
    expect(added.sticky.x).toBeGreaterThanOrEqual(hotspot.x + stickySize(hotspot).width + 8);
  });

  it("AC-2: a frame past the new column moves, and a frame across it grows", () => {
    const doc = new Y.Doc();
    const after = addSticky(doc, { text: "Ordered", x: 0, y: 0 });
    addSticky(doc, { text: "Shipped", x: 168, y: 0 });
    const across = model.addFrame(doc, { name: "Checkout", x: -20, y: -20, width: 400, height: 200 });
    const past = model.addFrame(doc, { name: "Delivery", x: 160, y: 300, width: 300, height: 200 });
    const result = model.addPivotalEvent(doc, { text: "Paid", after: after.id }, PIVOT_MARK);
    const frames = new Map(model.listFrames(doc).map((frame) => [frame.id, frame]));
    const step = 216;
    expect(frames.get(across.id)).toMatchObject({ x: -20, width: 400 + step });
    expect(frames.get(past.id)).toMatchObject({ x: 160 + step, width: 300 });
    expect(result.moved).toEqual({ stickies: 1, frames: 2 });
  });

  it("AC-3: one undo from the History panel removes the event and puts every move back", () => {
    const doc = new Y.Doc();
    const before = twoLanes(doc);
    model.addPivotalEvent(doc, { text: "Order confirmed", after: before[1]!.id }, PIVOT_MARK);
    const info = model.listAgentBatches(doc).find((entry) => entry.batch === PIVOT)!;
    expect(info).toMatchObject({ stickies: 1, moved: { stickies: 3, lanes: 0, frames: 0 } });
    model.undoBatch(doc, PIVOT);
    expect(listStickies(doc).map(({ id, x, y }) => ({ id, x, y })).sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      before.map(({ id, x, y }) => ({ id, x, y })).sort((a, b) => a.id.localeCompare(b.id)),
    );
  });

  it("AC-1: with no after, it goes after the right edge of every event, and x places it as given", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Ordered", x: 0, y: 40 });
    addSticky(doc, { text: "Paid", x: 100, y: 500, pivotal: true });
    const right = model.addPivotalEvent(doc, { text: "Shipped" }, PIVOT_MARK);
    expect(right.sticky).toMatchObject({ x: 100 + 208 + 8, y: 500 });
    const fixed = model.addPivotalEvent(doc, { text: "Returned", x: 2000, y: 7 }, { ...PIVOT_MARK, batch: TIDY });
    expect(fixed.sticky).toMatchObject({ x: 2000, y: 7 });
    expect(() => model.addPivotalEvent(doc, { text: "x", after: "00000000-0000-4000-8000-0000000000ff" }, PIVOT_MARK)).toThrow(
      model.PivotalPlaceError,
    );
  });

  it("parses the route body", () => {
    expect(model.parsePivotalInput({ text: "Paid", after: PIVOT.toUpperCase() })).toEqual({ text: "Paid", after: PIVOT });
    expect(() => model.parsePivotalInput({ text: "Paid", after: PIVOT, x: 1 })).toThrow();
    expect(() => model.parsePivotalInput({ text: "Paid", y: 1 })).toThrow();
    expect(() => model.parsePivotalInput({ text: "Paid", label: "Phase 2" })).toThrow();
    expect(model.parsePivotalInput({ text: "Paid", x: 1, note: "Stripe" })).toEqual({ text: "Paid", x: 1, note: "Stripe" });
  });
});

void model;
export type { Sticky };
