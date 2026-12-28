// 0000191 REQ-001: one agent batch holds stickies, lanes, frames, and connectors, and lands as finished work.
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import * as model from "../src/index";
import {
  BATCH_EVENT_GAP,
  BatchInputError,
  addLane,
  addSticky,
  applyStickyBatch,
  checkObjectValue,
  checkStickyValue,
  exportCanvas,
  importCanvas,
  layoutBatch,
  listAgentBatches,
  listConnectors,
  listFrames,
  listLanes,
  listStickies,
  lanesOf,
  parseCanvasJson,
  parseStickyBatch,
  parseStickyInput,
  parseStickyPatch,
  setPivotalLabel,
  stickiesOf,
  undoBatch,
  updateSticky,
  type Sticky,
} from "../src/index";

const BATCH = "0b7a9c4e-1f2d-4e3a-9b8c-7d6e5f4a3b2c";
const OTHER = "1c8b0d5f-2a3e-4f4b-8c9d-8e7f6a5b4c3d";
const AGENT = "agent:5c0ffee0-0000-4000-8000-000000000001";
const MARK = { author: AGENT, batch: BATCH };

/** The drawn size of each kind the tests place, as stickyStyles.ts gives it. */
function sizeOf(kind: string | undefined): { w: number; h: number } {
  if (kind === "actor") return { w: 100, h: 80 };
  if (kind === "policy") return { w: 220, h: 100 };
  return { w: 220, h: 100 };
}

function overlaps(a: Sticky, b: Sticky): boolean {
  const sa = sizeOf(a.kind);
  const sb = sizeOf(b.kind);
  return a.x < b.x + sb.w && b.x < a.x + sa.w && a.y < b.y + sb.h && b.y < a.y + sa.h;
}

describe("REQ-001 AC-1: the batch body", () => {
  it("reads stickies, lanes, frames, and connectors, each sticky with a key and a lane", () => {
    const parsed = parseStickyBatch({
      lanes: [{ key: "id", name: "Identity" }],
      stickies: [
        { key: "signed-in", text: "Person signed in", lane: "id" },
        { key: "board", text: "Board created", lane: "id", pivotalLabel: "Phase 2: boards" },
      ],
      frames: [{ name: "Sign-in", around: ["signed-in", "board"] }],
      connectors: [{ from: "signed-in", to: "board" }],
    });
    expect(parsed.lanes).toEqual([{ key: "id", name: "Identity" }]);
    expect(parsed.stickies[1]).toMatchObject({ key: "board", lane: "id", pivotal: true, pivotalLabel: "Phase 2: boards" });
    expect(parsed.frames).toEqual([{ name: "Sign-in", around: ["signed-in", "board"] }]);
    expect(parsed.connectors).toEqual([{ from: "signed-in", to: "board" }]);
  });

  it("takes a batch of connectors alone, between stickies already on the board", () => {
    const parsed = parseStickyBatch({ connectors: [{ from: BATCH, to: OTHER }] });
    expect(parsed.stickies).toEqual([]);
    expect(parsed.connectors).toHaveLength(1);
  });

  it("refuses an empty batch, a repeated key, a bad key, and an unknown field", () => {
    expect(() => parseStickyBatch({})).toThrow(BatchInputError);
    expect(() => parseStickyBatch({ stickies: [] })).toThrow(BatchInputError);
    expect(() => parseStickyBatch({ stickies: [{ key: "a", text: "x" }, { key: "a", text: "y" }] })).toThrow(/key/);
    expect(() => parseStickyBatch({ stickies: [{ key: "a b", text: "x" }] })).toThrow(/key/);
    expect(() => parseStickyBatch({ lanes: [{ key: "a", name: "L" }], stickies: [{ key: "a", text: "x" }] })).toThrow(/key/);
    expect(() => parseStickyBatch({ lanes: [{ name: "L", colour: "red" }], stickies: [{ text: "x" }] })).toThrow(BatchInputError);
  });

  it("refuses a connector end that is neither a key of the batch nor a sticky id", () => {
    expect(() => parseStickyBatch({ stickies: [{ key: "a", text: "x" }], connectors: [{ from: "a", to: "nope" }] })).toThrow(
      /connector/,
    );
    expect(() => parseStickyBatch({ stickies: [{ key: "a", text: "x" }], connectors: [{ from: "a", to: "a" }] })).toThrow(
      /connector/,
    );
  });

  it("refuses a frame around an unknown key and a frame with no place", () => {
    expect(() => parseStickyBatch({ stickies: [{ text: "x" }], frames: [{ name: "F", around: ["nope"] }] })).toThrow(/frame/);
    expect(() => parseStickyBatch({ stickies: [{ text: "x" }], frames: [{ name: "F" }] })).toThrow(/frame/);
  });

  it("takes pivotalLabel only on a domain event, and refuses a bad label", () => {
    expect(() => parseStickyBatch({ stickies: [{ text: "x", kind: "actor", pivotalLabel: "P" }] })).toThrow(/pivotal/);
    expect(() => parseStickyBatch({ stickies: [{ text: "x", pivotalLabel: "" }] })).toThrow(BatchInputError);
    expect(() => parseStickyBatch({ stickies: [{ text: "x", pivotalLabel: "a".repeat(81) }] })).toThrow(BatchInputError);
  });

  it("caps lanes, frames, and connectors", () => {
    const lanes = Array.from({ length: model.MAX_BATCH_LANES + 1 }, (_, i) => ({ name: `L${i}`, y: i * 300 }));
    expect(() => parseStickyBatch({ lanes, stickies: [{ text: "x" }] })).toThrow(/lanes/);
    const connectors = Array.from({ length: model.MAX_BATCH_CONNECTORS + 1 }, () => ({ from: BATCH, to: OTHER }));
    expect(() => parseStickyBatch({ connectors })).toThrow(/connectors/);
  });
});

describe("REQ-001 AC-2 and AC-6: applyStickyBatch", () => {
  it("writes every object in one transaction, each with the batch id, and gives back the keys", () => {
    const d = new Y.Doc();
    const existing = addSticky(d, { text: "Earlier", x: 0, y: 0 });
    let transactions = 0;
    d.on("afterTransaction", () => {
      transactions += 1;
    });
    const result = applyStickyBatch(
      d,
      parseStickyBatch({
        lanes: [{ key: "id", name: "Identity" }],
        stickies: [
          { key: "a", text: "Person signed in", lane: "id" },
          { key: "b", text: "Board created", lane: "id" },
        ],
        frames: [{ key: "f", name: "Sign-in", around: ["a", "b"] }],
        connectors: [
          { from: "a", to: "b" },
          { from: existing.id, to: "a" },
        ],
      }),
      MARK,
    );
    expect(transactions).toBe(1);
    expect(result.stickies.map((s) => s.key)).toEqual(["a", "b"]);
    expect(result.lanes[0]).toMatchObject({ key: "id", name: "Identity", batch: BATCH });
    expect(result.frames[0]).toMatchObject({ key: "f", name: "Sign-in", batch: BATCH });
    const [a, b] = result.stickies;
    expect(result.connectors.map((c) => [c.from, c.to])).toEqual([
      [a!.id, b!.id],
      [existing.id, a!.id],
    ]);
    expect(listConnectors(d).every((c) => c.batch === BATCH)).toBe(true);
    expect(listLanes(d)[0]!.batch).toBe(BATCH);
    expect(listStickies(d).filter((s) => s.batch === BATCH)).toHaveLength(2);
    // The frame holds both stickies with room to spare.
    const frame = listFrames(d)[0]!;
    for (const sticky of [a!, b!]) {
      expect(sticky.x).toBeGreaterThan(frame.x);
      expect(sticky.y).toBeGreaterThan(frame.y);
      expect(sticky.x + 220).toBeLessThan(frame.x + frame.width);
      expect(sticky.y + 100).toBeLessThan(frame.y + frame.height);
    }
  });

  it("puts a sticky in a lane already on the board by its name", () => {
    const d = new Y.Doc();
    const lane = addLane(d, { name: "Billing", y: 1000, height: 300 });
    const result = applyStickyBatch(d, parseStickyBatch({ stickies: [{ text: "Invoice sent", lane: "Billing" }] }), MARK);
    const sticky = result.stickies[0]!;
    expect(sticky.y).toBeGreaterThanOrEqual(lane.y);
    expect(sticky.y + 100).toBeLessThanOrEqual(lane.y + lane.height);
  });

  it("refuses a lane name the board does not hold, and writes nothing", () => {
    const d = new Y.Doc();
    expect(() => applyStickyBatch(d, parseStickyBatch({ stickies: [{ text: "x", lane: "Nowhere" }] }), MARK)).toThrow(
      BatchInputError,
    );
    expect(listStickies(d)).toEqual([]);
  });

  it("refuses a connector to a sticky id the board does not hold, and writes nothing", () => {
    const d = new Y.Doc();
    expect(() =>
      applyStickyBatch(d, parseStickyBatch({ stickies: [{ key: "a", text: "x" }], connectors: [{ from: "a", to: OTHER }] }), MARK),
    ).toThrow(BatchInputError);
    expect(listStickies(d)).toEqual([]);
  });

  it("marks a sticky with pivotalLabel as pivotal and stores the label", () => {
    const d = new Y.Doc();
    const result = applyStickyBatch(d, parseStickyBatch({ stickies: [{ text: "Board created", pivotalLabel: "Phase 2" }] }), MARK);
    expect(result.stickies[0]).toMatchObject({ pivotal: true, pivotalLabel: "Phase 2" });
  });
});

describe("REQ-001 AC-3 to AC-5: the lane layout", () => {
  const body = {
    lanes: [
      { key: "id", name: "Identity" },
      { key: "work", name: "Boards" },
    ],
    stickies: [
      { key: "e0", text: "Person signed in", lane: "id" },
      { text: "Person", kind: "actor", event: 0 },
      { text: "Keycloak", kind: "external-system", event: 0 },
      { key: "e3", text: "Board created", lane: "work", pivotalLabel: "Phase 2" },
      { text: "Name clash?", kind: "hotspot", event: 3 },
      { text: "Owner", kind: "actor", event: 3 },
      { key: "e6", text: "Sticky added", lane: "work" },
      { text: "Too slow?", kind: "hotspot", event: 6 },
      { text: "Faster import", kind: "opportunity", event: 6 },
      { key: "e9", text: "Token issued", lane: "id" },
    ],
  };

  it("gives each lane its own row and keeps one time order across lanes", () => {
    const d = new Y.Doc();
    const result = applyStickyBatch(d, parseStickyBatch(body), MARK);
    const [identity, boards] = result.lanes;
    const byKey = new Map(result.stickies.map((s) => [s.key, s]));
    const e0 = byKey.get("e0")!;
    const e3 = byKey.get("e3")!;
    const e6 = byKey.get("e6")!;
    const e9 = byKey.get("e9")!;
    expect(e0.x).toBeLessThan(e3.x);
    expect(e3.x).toBeLessThan(e6.x);
    expect(e6.x).toBeLessThan(e9.x);
    expect(boards!.y).toBeGreaterThanOrEqual(identity!.y + identity!.height);
    for (const [event, lane] of [
      [e0, identity],
      [e9, identity],
      [e3, boards],
      [e6, boards],
    ] as const) {
      expect(event.y).toBeGreaterThanOrEqual(lane!.y);
      expect(event.y + 100).toBeLessThanOrEqual(lane!.y + lane!.height);
    }
  });

  it("stacks people and systems above their event, and problems and chances below", () => {
    const d = new Y.Doc();
    const { stickies } = applyStickyBatch(d, parseStickyBatch(body), MARK);
    const e0 = stickies[0]!;
    const e6 = stickies[6]!;
    expect(stickies[1]!.y).toBeLessThan(e0.y);
    expect(stickies[2]!.y).toBeLessThan(e0.y);
    expect(stickies[1]!.x).toBe(e0.x);
    expect(stickies[7]!.y).toBeGreaterThan(e6.y);
    expect(stickies[8]!.y).toBeGreaterThan(e6.y);
    expect(stickies[7]!.x).toBe(e6.x);
  });

  it("leaves an empty column after a pivotal event, and puts its own stickies below into that column", () => {
    const d = new Y.Doc();
    const { stickies } = applyStickyBatch(d, parseStickyBatch(body), MARK);
    const e3 = stickies[3]!;
    const e6 = stickies[6]!;
    expect(e6.x - e3.x).toBe(2 * BATCH_EVENT_GAP);
    const hotspot = stickies[4]!;
    expect(hotspot.x).toBe(e3.x + BATCH_EVENT_GAP);
    expect(hotspot.y).toBeGreaterThan(e3.y);
    // The person above a pivotal event stays on its column.
    expect(stickies[5]!.x).toBe(e3.x);
  });

  it("places no two stickies on top of each other, and keeps every linked sticky inside its event's lane", () => {
    const d = new Y.Doc();
    const { stickies, lanes } = applyStickyBatch(d, parseStickyBatch(body), MARK);
    for (let i = 0; i < stickies.length; i += 1) {
      for (let j = i + 1; j < stickies.length; j += 1) {
        expect(overlaps(stickies[i]!, stickies[j]!), `${stickies[i]!.text} and ${stickies[j]!.text}`).toBe(false);
      }
    }
    const identity = lanes[0]!;
    for (const index of [1, 2]) {
      expect(stickies[index]!.y).toBeGreaterThanOrEqual(identity.y);
    }
  });

  it("starts new lanes below the lanes already on the board", () => {
    const d = new Y.Doc();
    addLane(d, { name: "Old", y: 0, height: 400 });
    const spots = layoutBatch({ stickies: [], lanes: listLanes(d) }, parseStickyBatch({ lanes: [{ name: "New" }], stickies: [{ text: "x" }] }));
    expect(spots.lanes[0]!.y).toBeGreaterThanOrEqual(400);
  });
});

describe("REQ-001 AC-6: undo and the batch list", () => {
  it("undoBatch deletes the stickies, lanes, frames, and connectors of the batch in one transaction", () => {
    const d = new Y.Doc();
    const mine = addSticky(d, { text: "mine", x: 0, y: 0 });
    const myLane = addLane(d, { name: "Mine", y: 5000 });
    applyStickyBatch(
      d,
      parseStickyBatch({
        lanes: [{ key: "l", name: "Agent lane" }],
        stickies: [
          { key: "a", text: "a", lane: "l" },
          { key: "b", text: "b", lane: "l" },
        ],
        frames: [{ name: "F", around: ["a"] }],
        connectors: [
          { from: "a", to: "b" },
          { from: mine.id, to: "a" },
        ],
      }),
      MARK,
    );
    let transactions = 0;
    d.on("afterTransaction", () => {
      transactions += 1;
    });
    expect(undoBatch(d, BATCH)).toBe(6);
    expect(transactions).toBe(1);
    expect(listStickies(d).map((s) => s.text)).toEqual(["mine"]);
    expect(listLanes(d).map((l) => l.id)).toEqual([myLane.id]);
    expect(listFrames(d)).toEqual([]);
    expect(listConnectors(d)).toEqual([]);
    expect(undoBatch(d, BATCH)).toBe(0);
  });

  it("lists each batch newest first, with its author and its counts", () => {
    const d = new Y.Doc();
    applyStickyBatch(d, parseStickyBatch({ lanes: [{ key: "l", name: "L" }], stickies: [{ text: "a", lane: "l" }] }), MARK);
    applyStickyBatch(d, parseStickyBatch({ stickies: [{ text: "b" }, { text: "c" }] }), { author: AGENT, batch: OTHER });
    const batches = listAgentBatches(d);
    expect(batches.map((b) => b.batch)).toEqual([OTHER, BATCH]);
    expect(batches[0]).toMatchObject({ author: AGENT, stickies: 2, lanes: 0, frames: 0, connectors: 0 });
    expect(batches[1]).toMatchObject({ author: AGENT, stickies: 1, lanes: 1 });
  });

  it("has no keep step, since a batch lands as finished work", () => {
    expect("keepBatch" in model).toBe(false);
  });

  it("lets the batch and author marks pass the lane, frame, and connector checks", () => {
    const d = new Y.Doc();
    const lane = addLane(d, { name: "L", y: 0 });
    const map = lanesOf(d).get(lane.id)!;
    map.set("batch", BATCH);
    map.set("author", AGENT);
    expect(checkObjectValue("lanes", lane.id, map)).toBeNull();
    map.set("batch", "nope");
    expect(checkObjectValue("lanes", lane.id, map)).toMatch(/batch/);
  });
});

describe("REQ-001 AC-7: the pivotal label", () => {
  it("passes the document check with a valid label and fails with a bad one", () => {
    const d = new Y.Doc();
    const sticky = addSticky(d, { text: "Board created", x: 0, y: 0, pivotal: true });
    const map = stickiesOf(d).get(sticky.id)!;
    map.set("pivotalLabel", "Phase 2");
    expect(checkStickyValue(sticky.id, map)).toBeNull();
    map.set("pivotalLabel", "");
    expect(checkStickyValue(sticky.id, map)).toMatch(/pivotalLabel/);
  });

  it("setPivotalLabel writes and clears the label, and marks the event pivotal", () => {
    const d = new Y.Doc();
    const sticky = addSticky(d, { text: "Board created", x: 0, y: 0 });
    expect(setPivotalLabel(d, sticky.id, "  Phase 2  ")).toBe(true);
    expect(listStickies(d)[0]).toMatchObject({ pivotal: true, pivotalLabel: "Phase 2" });
    expect(setPivotalLabel(d, sticky.id, null)).toBe(true);
    expect(listStickies(d)[0]).not.toHaveProperty("pivotalLabel");
    expect(listStickies(d)[0]!.pivotal).toBe(true);
    expect(setPivotalLabel(d, OTHER, "x")).toBe(false);
    expect(() => setPivotalLabel(d, sticky.id, "")).toThrow(RangeError);
  });

  it("clearing the pivotal flag clears the label in the same write", () => {
    const d = new Y.Doc();
    const sticky = addSticky(d, { text: "Board created", x: 0, y: 0, pivotal: true, pivotalLabel: "Phase 2" });
    let transactions = 0;
    d.on("afterTransaction", () => {
      transactions += 1;
    });
    updateSticky(d, sticky.id, { pivotal: false });
    expect(transactions).toBe(1);
    expect(listStickies(d)[0]).not.toHaveProperty("pivotalLabel");
  });

  it("the REST bodies take the label: the input as a string, the patch as a string or null", () => {
    expect(parseStickyInput({ text: "a", x: 0, y: 0, pivotalLabel: "Phase 2" })).toMatchObject({ pivotal: true, pivotalLabel: "Phase 2" });
    expect(() => parseStickyInput({ text: "a", kind: "actor", x: 0, y: 0, pivotalLabel: "P" })).toThrow();
    expect(parseStickyPatch({ pivotalLabel: "Phase 3" })).toEqual({ pivotalLabel: "Phase 3" });
    expect(parseStickyPatch({ pivotalLabel: null })).toEqual({ pivotalLabel: null });
    expect(() => parseStickyPatch({ pivotalLabel: 3 })).toThrow();
  });

  it("travels in the canvas export and import", () => {
    const d = new Y.Doc();
    addSticky(d, { text: "Board created", x: 0, y: 0, pivotal: true, pivotalLabel: "Phase 2" });
    const json = JSON.stringify(exportCanvas(d, "c"));
    const back = new Y.Doc();
    importCanvas(back, parseCanvasJson(json));
    expect(listStickies(back)[0]).toMatchObject({ pivotal: true, pivotalLabel: "Phase 2" });
  });
});
