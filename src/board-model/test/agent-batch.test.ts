// 0000183 REQ-001: agent batches and the timeline layout (ADR-0194).
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  BATCH_EVENT_GAP,
  BATCH_ROW_GAP,
  MAX_BATCH_STICKIES,
  MAX_CANVAS_STICKIES,
  CanvasFullError,
  addConnector,
  addSticky,
  addStickyBatch,
  batchesOf,
  checkStickyValue,
  exportCanvas,
  keepBatch,
  layoutTimeline,
  listConnectors,
  listStickies,
  parseStickyBatch,
  parseStickyInput,
  stickiesOf,
  undoBatch,
  type Sticky,
} from "../src/index";

const BATCH = "0b7a9c4e-1f2d-4e3a-9b8c-7d6e5f4a3b2c";
const AGENT = "agent:5c0ffee0-0000-4000-8000-000000000001";

function doc(): Y.Doc {
  return new Y.Doc();
}

describe("REQ-001 AC-1: the batch field", () => {
  it("passes the document check with a UUID and fails with anything else", () => {
    const d = doc();
    const sticky = addSticky(d, { text: "Order placed", x: 0, y: 0 });
    const map = stickiesOf(d).get(sticky.id)!;
    map.set("batch", BATCH);
    expect(checkStickyValue(sticky.id, map)).toBeNull();
    map.set("batch", "not-a-uuid");
    expect(checkStickyValue(sticky.id, map)).toMatch(/batch/);
  });

  it("stays out of the REST sticky body and out of exports", () => {
    expect(() => parseStickyInput({ text: "a", x: 0, y: 0, batch: BATCH })).toThrow();
    const d = doc();
    addStickyBatch(d, [{ text: "Order placed", x: 0, y: 0 }], { author: AGENT, batch: BATCH });
    const exported = exportCanvas(d, "batch-canvas") as unknown as { stickies: Record<string, unknown>[] };
    expect(exported.stickies[0]).not.toHaveProperty("batch");
  });
});

describe("REQ-001 AC-2: parseStickyBatch", () => {
  it("reads stickies with an optional event link and a layout", () => {
    const parsed = parseStickyBatch({
      layout: "timeline",
      stickies: [
        { text: "Order placed" },
        { text: "Customer", kind: "actor", event: 0 },
        { text: "Why so slow?", kind: "hotspot", event: 0 },
      ],
    });
    expect(parsed.layout).toBe("timeline");
    expect(parsed.stickies).toHaveLength(3);
    expect(parsed.stickies[1]).toEqual({ text: "Customer", kind: "actor", event: 0 });
  });

  it("defaults to the timeline layout and needs x and y with no layout", () => {
    expect(parseStickyBatch({ stickies: [{ text: "a" }] }).layout).toBe("timeline");
    expect(() => parseStickyBatch({ layout: "none", stickies: [{ text: "a" }] })).toThrow(RangeError);
    expect(parseStickyBatch({ layout: "none", stickies: [{ text: "a", x: 1, y: 2 }] }).stickies[0]).toEqual({ text: "a", x: 1, y: 2 });
  });

  it("refuses an empty list, too many stickies, an unknown key, and a bad event link", () => {
    expect(() => parseStickyBatch({ stickies: [] })).toThrow(RangeError);
    const many = Array.from({ length: MAX_BATCH_STICKIES + 1 }, () => ({ text: "e" }));
    expect(() => parseStickyBatch({ stickies: many })).toThrow(RangeError);
    expect(() => parseStickyBatch({ stickies: [{ text: "a", batch: BATCH }] })).toThrow(RangeError);
    expect(() => parseStickyBatch({ stickies: [{ text: "a" }], extra: 1 })).toThrow(RangeError);
    // The link points at an earlier domain event of the same batch.
    expect(() => parseStickyBatch({ stickies: [{ text: "a", kind: "actor", event: 0 }] })).toThrow(RangeError);
    expect(() => parseStickyBatch({ stickies: [{ text: "a" }, { text: "b", kind: "hotspot", event: 2 }] })).toThrow(RangeError);
    expect(() =>
      parseStickyBatch({ stickies: [{ text: "a", kind: "actor" }, { text: "b", kind: "hotspot", event: 0 }] }),
    ).toThrow(RangeError);
    expect(MAX_BATCH_STICKIES).toBe(200);
  });
});

describe("REQ-001 AC-3: layoutTimeline", () => {
  it("places events left to right in the given order on an empty board", () => {
    const spots = layoutTimeline([], [{ text: "a" }, { text: "b" }, { text: "c" }]);
    expect(spots).toEqual([
      { x: 0, y: 0 },
      { x: BATCH_EVENT_GAP, y: 0 },
      { x: 2 * BATCH_EVENT_GAP, y: 0 },
    ]);
  });

  it("continues to the right of the rightmost event already on the board, on its row", () => {
    const existing = [
      { kind: "domain-event", x: 100, y: 500 },
      { kind: "domain-event", x: 900, y: 520 },
      { kind: "actor", x: 5000, y: 0 },
    ] as Sticky[];
    const [first] = layoutTimeline(existing, [{ text: "next" }]);
    expect(first).toEqual({ x: 900 + BATCH_EVENT_GAP, y: 520 });
  });

  it("stacks linked stickies near their event: problems above, the rest below", () => {
    const spots = layoutTimeline(
      [],
      [
        { text: "Order placed" },
        { text: "Customer", kind: "actor", event: 0 },
        { text: "Payments", kind: "external-system", event: 0 },
        { text: "Slow refunds", kind: "hotspot", event: 0 },
        { text: "Self-service", kind: "opportunity", event: 0 },
      ],
    );
    expect(spots[1]).toEqual({ x: 0, y: BATCH_ROW_GAP });
    expect(spots[2]).toEqual({ x: 0, y: 2 * BATCH_ROW_GAP });
    expect(spots[3]).toEqual({ x: 0, y: -BATCH_ROW_GAP });
    expect(spots[4]).toEqual({ x: 0, y: -2 * BATCH_ROW_GAP });
  });

  it("puts unlinked stickies in a row below the timeline, after the events", () => {
    const spots = layoutTimeline([], [{ text: "a" }, { text: "Glossary term", kind: "glossary" }, { text: "Ops", kind: "actor" }]);
    expect(spots[1]).toEqual({ x: 0, y: 4 * BATCH_ROW_GAP });
    expect(spots[2]).toEqual({ x: BATCH_EVENT_GAP, y: 4 * BATCH_ROW_GAP });
  });

  it("keeps a given x and y", () => {
    expect(layoutTimeline([], [{ text: "a", x: 7, y: 9 }])).toEqual([{ x: 7, y: 9 }]);
  });
});

describe("REQ-001 AC-4: addStickyBatch, keepBatch, and undoBatch", () => {
  it("adds every sticky in one transaction with the author and the batch", () => {
    const d = doc();
    let transactions = 0;
    d.on("afterTransaction", () => {
      transactions += 1;
    });
    const added = addStickyBatch(
      d,
      [
        { text: "Order placed", x: 0, y: 0, pivotal: true },
        { text: "Customer", kind: "actor", x: 0, y: 180 },
      ],
      { author: AGENT, batch: BATCH },
    );
    expect(transactions).toBe(1);
    expect(added.map((s) => s.text)).toEqual(["Order placed", "Customer"]);
    expect(listStickies(d).every((s) => s.author === AGENT && s.batch === BATCH)).toBe(true);
    expect(added[0]!.pivotal).toBe(true);
    expect(batchesOf(d)).toEqual(new Map([[BATCH, added.map((s) => s.id)]]));
  });

  it("refuses a batch that passes the canvas cap and writes nothing", () => {
    const d = doc();
    const items = Array.from({ length: 2 }, () => ({ text: "e", x: 0, y: 0 }));
    const stickies = stickiesOf(d);
    d.transact(() => {
      for (let i = 0; i < MAX_CANVAS_STICKIES - 1; i += 1) {
        const id = crypto.randomUUID();
        stickies.set(id, new Y.Map<unknown>([["id", id], ["text", ""], ["x", 0], ["y", 0], ["createdAt", 0]]));
      }
    });
    expect(() => addStickyBatch(d, items, { author: AGENT, batch: BATCH })).toThrow(CanvasFullError);
    expect(stickies.size).toBe(MAX_CANVAS_STICKIES - 1);
  });

  it("keepBatch clears the mark in one transaction and leaves the stickies", () => {
    const d = doc();
    addStickyBatch(d, [{ text: "a", x: 0, y: 0 }, { text: "b", x: 1, y: 0 }], { author: AGENT, batch: BATCH });
    let transactions = 0;
    d.on("afterTransaction", () => {
      transactions += 1;
    });
    expect(keepBatch(d, BATCH)).toBe(2);
    expect(transactions).toBe(1);
    expect(listStickies(d).some((s) => "batch" in s)).toBe(false);
    expect(batchesOf(d).size).toBe(0);
  });

  it("undoBatch deletes the batch and its connectors in one transaction, and leaves other stickies", () => {
    const d = doc();
    const mine = addSticky(d, { text: "mine", x: 0, y: 0 });
    const [a] = addStickyBatch(d, [{ text: "a", x: 0, y: 0 }, { text: "b", x: 1, y: 0 }], { author: AGENT, batch: BATCH });
    addConnector(d, { from: mine.id, to: a!.id });
    let transactions = 0;
    d.on("afterTransaction", () => {
      transactions += 1;
    });
    expect(undoBatch(d, BATCH)).toBe(2);
    expect(transactions).toBe(1);
    expect(listStickies(d).map((s) => s.text)).toEqual(["mine"]);
    expect(listConnectors(d)).toEqual([]);
    expect(undoBatch(d, BATCH)).toBe(0);
  });
});
