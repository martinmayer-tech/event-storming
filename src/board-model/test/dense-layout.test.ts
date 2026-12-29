// 0000200: agent batches pack the wall, and Tidy up keeps a tight grid (ADR-0200).
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  BATCH_FRAME_PADDING,
  BATCH_GAP,
  BATCH_JITTER_X,
  BATCH_JITTER_Y,
  BATCH_LANE_GAP,
  BATCH_LANE_PADDING,
  PIVOTAL_SIZE,
  STICKY_SIZES,
  TIDY_GAP,
  addSticky,
  applyStickyBatch,
  arrangeBoard,
  layoutBatch,
  layoutTimeline,
  listLanes,
  listStickies,
  parseStickyBatch,
  seededOffset,
  stickySize,
  type BatchItem,
  type Sticky,
} from "../src/index";

const BATCH = "0b7a9c4e-1f2d-4e3a-9b8c-7d6e5f4a3b2c";
const OTHER = "1c8b0d5f-2a3e-4f4b-8c9d-8e7f6a5b4c3d";
const AGENT = "agent:5c0ffee0-0000-4000-8000-000000000001";

type Box = { x: number; y: number; width: number; height: number };

function boxOf(sticky: Pick<Sticky, "kind" | "x" | "y"> & { pivotal?: boolean }): Box {
  return { x: sticky.x, y: sticky.y, ...stickySize(sticky) };
}

/** The width and height two boxes share, or zero on each axis where they do not meet. */
function shared(a: Box, b: Box): { width: number; height: number } {
  return {
    width: Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)),
    height: Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)),
  };
}

/** A Big Picture batch: events with people above, problems below, and two pivotal events. */
function wall(): BatchItem[] {
  const items: BatchItem[] = [];
  for (let i = 0; i < 15; i += 1) {
    const event = items.length;
    items.push({ text: `Event ${i}`, ...(i === 4 || i === 10 ? { pivotal: true } : {}) });
    if (i % 3 === 0) items.push({ text: "Customer", kind: "actor", event });
    if (i % 4 === 1) items.push({ text: "Payments", kind: "external-system", event });
    if (i % 5 === 2) items.push({ text: "Why so slow?", kind: "hotspot", event });
    if (i === 4) items.push({ text: "Refund rules", kind: "policy", event });
  }
  items.push({ text: "Checkout", kind: "label" });
  return items;
}

describe("ADR-0200: the spacing numbers", () => {
  it("keeps every gap small next to the sticky sizes", () => {
    expect(BATCH_GAP).toBe(8);
    expect(TIDY_GAP).toBe(16);
    expect(BATCH_JITTER_X).toBe(12);
    expect(BATCH_JITTER_Y).toBe(10);
    expect(BATCH_LANE_PADDING).toBe(16);
    expect(BATCH_LANE_GAP).toBe(8);
    expect(BATCH_FRAME_PADDING).toBe(16);
    expect(PIVOTAL_SIZE).toEqual({ width: 208, height: 130 });
    expect(stickySize({ kind: "domain-event", pivotal: true })).toEqual(PIVOTAL_SIZE);
    expect(stickySize({ kind: "actor", pivotal: true })).toEqual(STICKY_SIZES.actor);
    // The offsets stay inside the lane padding, so a sticky never leaves its lane.
    expect(BATCH_JITTER_Y).toBeLessThan(BATCH_LANE_PADDING);
  });
});

describe("REQ-001: agent batches place stickies close together", () => {
  it("AC-1: steps each event by its own width and the small gap", () => {
    const spots = layoutTimeline([], [{ text: "a" }, { text: "b", pivotal: true }, { text: "c" }]);
    expect(spots).toEqual([
      { x: 0, y: 0 },
      { x: 160 + BATCH_GAP, y: 0 },
      { x: 160 + BATCH_GAP + 208 + BATCH_GAP, y: 0 },
    ]);
  });

  it("AC-1: widens a column to its widest sticky", () => {
    const spots = layoutTimeline(
      [],
      [{ text: "Paid" }, { text: "Payments", kind: "external-system", event: 0 }, { text: "Shipped" }],
    );
    expect(spots[2]).toEqual({ x: 220 + BATCH_GAP, y: 0 });
  });

  it("AC-1: continues after the rightmost event by its drawn width", () => {
    const existing = [
      { kind: "domain-event", x: 100, y: 500 },
      { kind: "domain-event", x: 900, y: 520, pivotal: true },
    ] as Sticky[];
    expect(layoutTimeline(existing, [{ text: "next" }])[0]).toEqual({ x: 900 + 208 + BATCH_GAP, y: 520 });
  });

  it("AC-2: stacks each sticky by its own height and the small gap", () => {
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
    expect(spots[1]).toEqual({ x: 0, y: -(80 + BATCH_GAP) });
    expect(spots[2]).toEqual({ x: 0, y: -(80 + BATCH_GAP) - (100 + BATCH_GAP) });
    expect(spots[3]).toEqual({ x: 0, y: 100 + BATCH_GAP });
    expect(spots[4]).toEqual({ x: 0, y: 100 + BATCH_GAP + 120 + BATCH_GAP });
  });

  it("AC-3: puts a pivotal event's stickies below in a clear column after it", () => {
    const spots = layoutTimeline(
      [],
      [{ text: "Signed in", pivotal: true }, { text: "Who?", kind: "hotspot", event: 0 }, { text: "Opened" }],
    );
    expect(spots[1]).toEqual({ x: 208 + BATCH_GAP, y: 130 + BATCH_GAP });
    expect(spots[2]).toEqual({ x: 208 + BATCH_GAP + 120 + BATCH_GAP, y: 0 });
  });

  it("AC-4: pads lanes and frames by 16 and stacks lanes 8 apart", () => {
    const doc = new Y.Doc();
    const batch = parseStickyBatch({
      lanes: [{ key: "a", name: "Customer" }, { key: "b", name: "Warehouse" }],
      stickies: [
        { key: "e1", text: "Ordered", lane: "a" },
        { key: "e2", text: "Picked", lane: "b" },
      ],
      frames: [{ name: "Checkout", around: ["e1"] }],
    });
    const result = applyStickyBatch(doc, batch, { author: AGENT, batch: BATCH });
    const [first, second] = listLanes(doc).sort((a, b) => a.y - b.y);
    expect(second!.y - (first!.y + first!.height)).toBe(BATCH_LANE_GAP);
    for (const sticky of listStickies(doc)) {
      const lane = sticky.text === "Ordered" ? first! : second!;
      expect(sticky.y).toBeGreaterThanOrEqual(lane.y + BATCH_LANE_PADDING - BATCH_JITTER_Y);
      expect(sticky.y + 100).toBeLessThanOrEqual(lane.y + lane.height);
      expect(sticky.y).toBeGreaterThanOrEqual(lane.y);
    }
    const ordered = result.stickies[0]!;
    expect(result.frames[0]).toMatchObject({
      x: ordered.x - BATCH_FRAME_PADDING,
      y: ordered.y - BATCH_FRAME_PADDING,
      width: 160 + 2 * BATCH_FRAME_PADDING,
      height: 100 + 2 * BATCH_FRAME_PADDING,
    });
  });
});

describe("REQ-002: agent stickies take small seeded offsets", () => {
  it("AC-1: an offset stays within 12 across and 10 down or up, in whole pixels", () => {
    const seen = new Set<string>();
    for (let index = 0; index < 500; index += 1) {
      const { dx, dy } = seededOffset(BATCH, index);
      expect(Math.abs(dx)).toBeLessThanOrEqual(BATCH_JITTER_X);
      expect(Math.abs(dy)).toBeLessThanOrEqual(BATCH_JITTER_Y);
      expect(Number.isInteger(dx) && Number.isInteger(dy)).toBe(true);
      seen.add(`${dx},${dy}`);
    }
    // The offsets spread out rather than repeat.
    expect(seen.size).toBeGreaterThan(100);
  });

  it("AC-1 and AC-2: the seed moves each sticky from its grid place, the same way each time", () => {
    const items = wall();
    const plain = layoutBatch({ stickies: [], lanes: [] }, { stickies: items, lanes: [] }).stickies;
    const seeded = layoutBatch({ stickies: [], lanes: [] }, { stickies: items, lanes: [] }, { seed: BATCH }).stickies;
    const again = layoutBatch({ stickies: [], lanes: [] }, { stickies: items, lanes: [] }, { seed: BATCH }).stickies;
    const other = layoutBatch({ stickies: [], lanes: [] }, { stickies: items, lanes: [] }, { seed: OTHER }).stickies;
    expect(again).toEqual(seeded);
    expect(other).not.toEqual(seeded);
    seeded.forEach((spot, index) => {
      expect(Math.abs(spot.x - plain[index]!.x)).toBeLessThanOrEqual(BATCH_JITTER_X);
      expect(Math.abs(spot.y - plain[index]!.y)).toBeLessThanOrEqual(BATCH_JITTER_Y);
    });
    expect(seeded.some((spot, index) => spot.x !== plain[index]!.x || spot.y !== plain[index]!.y)).toBe(true);
  });

  it("AC-2: a batch on the board takes its offsets from its batch id", () => {
    const place = (batch: string) => {
      const doc = new Y.Doc();
      applyStickyBatch(doc, parseStickyBatch({ stickies: wall() }), { author: AGENT, batch });
      return listStickies(doc)
        .sort((a, b) => a.createdAt - b.createdAt || a.text.localeCompare(b.text))
        .map((s) => [s.text, s.x, s.y]);
    };
    expect(place(BATCH)).toEqual(place(BATCH));
    expect(place(BATCH)).not.toEqual(place(OTHER));
  });

  it("AC-3: neighbours overlap by at most an edge, so every text stays readable", () => {
    for (const seed of [BATCH, OTHER, "a", "b", "c"]) {
      const items = wall();
      const spots = layoutBatch({ stickies: [], lanes: [] }, { stickies: items, lanes: [] }, { seed }).stickies;
      const boxes = items.map((item, i) => boxOf({ kind: item.kind ?? "domain-event", pivotal: item.pivotal, ...spots[i]! }));
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          const { width, height } = shared(boxes[i]!, boxes[j]!);
          if (width === 0 || height === 0) continue;
          expect(Math.min(width, height), `${items[i]!.text} and ${items[j]!.text}`).toBeLessThanOrEqual(2 * BATCH_JITTER_X - BATCH_GAP);
          const smaller = Math.min(boxes[i]!.width * boxes[i]!.height, boxes[j]!.width * boxes[j]!.height);
          expect(width * height).toBeLessThan(smaller * 0.2);
        }
      }
    }
  });

  it("AC-3: the stickies of a wall sit close, with no step wider than a pivotal event and its clear column", () => {
    const items = wall();
    const spots = layoutBatch({ stickies: [], lanes: [] }, { stickies: items, lanes: [] }, { seed: BATCH }).stickies;
    const events = items.flatMap((item, i) => (item.kind === undefined || item.kind === "domain-event" ? [i] : []));
    for (let k = 1; k < events.length; k += 1) {
      const step = spots[events[k]!]!.x - spots[events[k - 1]!]!.x;
      expect(step).toBeLessThanOrEqual(208 + 220 + 2 * BATCH_GAP + 2 * BATCH_JITTER_X);
    }
    const right = Math.max(...events.map((i) => spots[i]!.x));
    // Fifteen events with two pivotal ones fit in well under the old 240 pixel columns.
    expect(right).toBeLessThan(17 * 240 * 0.85);
  });

  it("AC-4: a sticky with x and y keeps them exactly", () => {
    const spots = layoutBatch(
      { stickies: [], lanes: [] },
      { stickies: [{ text: "a", x: 7, y: 9 }, { text: "b" }], lanes: [] },
      { seed: BATCH },
    ).stickies;
    expect(spots[0]).toEqual({ x: 7, y: 9 });
  });
});

describe("REQ-003: Tidy up keeps a tight grid with no overlap", () => {
  it("AC-1: steps events by width and 16, with no offsets", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "A", x: 0, y: 0 });
    addSticky(doc, { text: "B", x: 500, y: 40, pivotal: true });
    addSticky(doc, { text: "C", x: 1100, y: -20 });
    addSticky(doc, { text: "Customer", kind: "actor", x: 30, y: -100 });
    addSticky(doc, { text: "Late?", kind: "hotspot", x: 1110, y: 140 });
    arrangeBoard(doc);
    const s = new Map(listStickies(doc).map((sticky) => [sticky.text, sticky]));
    expect(s.get("B")!.x).toBe(s.get("A")!.x + 160 + TIDY_GAP);
    expect(s.get("C")!.x).toBe(s.get("B")!.x + 208 + TIDY_GAP);
    expect(s.get("Customer")).toMatchObject({ x: s.get("A")!.x, y: s.get("A")!.y - 80 - TIDY_GAP });
    expect(s.get("Late?")).toMatchObject({ x: s.get("C")!.x, y: s.get("C")!.y + 100 + TIDY_GAP });
  });

  it("AC-2 and AC-3: a tidy of an agent wall leaves no overlap, and a second tidy writes nothing", () => {
    const doc = new Y.Doc();
    applyStickyBatch(doc, parseStickyBatch({ stickies: wall() }), { author: AGENT, batch: BATCH });
    arrangeBoard(doc);
    const stickies = listStickies(doc);
    for (let i = 0; i < stickies.length; i += 1) {
      for (let j = i + 1; j < stickies.length; j += 1) {
        const { width, height } = shared(boxOf(stickies[i]!), boxOf(stickies[j]!));
        expect(width * height, `${stickies[i]!.text} and ${stickies[j]!.text}`).toBe(0);
      }
    }
    expect(arrangeBoard(doc)).toEqual({ moved: 0, lanes: 0, frames: 0 });
  });
});
