// 0000191 REQ-007: Tidy up places the board on a clean grid (ADR-0197).
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  BATCH_FRAME_PADDING,
  BATCH_LANE_PADDING,
  STICKY_KINDS,
  STICKY_SIZES,
  TIDY_GAP,
  addConnector,
  addFrame,
  addLane,
  addSticky,
  arrangeBoard,
  listConnectors,
  listFrames,
  listLanes,
  listStickies,
  planArrangement,
  stickySize,
  type ArrangePlan,
  type Frame,
  type Lane,
  type Sticky,
  type StickyKind,
} from "../src/index";

type Box = { x: number; y: number; width: number; height: number };

function boxOf(sticky: Pick<Sticky, "kind" | "x" | "y" | "pivotal">): Box {
  const size = stickySize(sticky);
  return { x: sticky.x, y: sticky.y, width: size.width, height: size.height };
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

function centreY(sticky: Pick<Sticky, "kind" | "y">): number {
  return sticky.y + STICKY_SIZES[sticky.kind].height / 2;
}

function byText(doc: Y.Doc): Map<string, Sticky> {
  return new Map(listStickies(doc).map((sticky) => [sticky.text, sticky]));
}

function laneOf(lanes: readonly Lane[], sticky: Sticky): Lane | undefined {
  const centre = centreY(sticky);
  return lanes.find((lane) => centre >= lane.y && centre < lane.y + lane.height);
}

function expectNoOverlap(stickies: readonly Sticky[]): void {
  const clashes: string[] = [];
  for (let i = 0; i < stickies.length; i += 1) {
    for (let j = i + 1; j < stickies.length; j += 1) {
      const a = stickies[i]!;
      const b = stickies[j]!;
      if (overlap(boxOf(a), boxOf(b))) clashes.push(`${a.text} and ${b.text}`);
    }
  }
  expect(clashes).toEqual([]);
}

/** A small seeded generator, so a messy board is the same on every run. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

/** A messy board: lanes out of step, events piled on each other, and kinds near the wrong event. */
function messyBoard(seed: number): Y.Doc {
  const random = seeded(seed);
  const doc = new Y.Doc();
  addLane(doc, { name: "Customer", y: 0, height: 300 });
  addLane(doc, { name: "Warehouse", y: 290, height: 200 });
  const kinds: StickyKind[] = ["actor", "external-system", "hotspot", "opportunity", "policy", "aggregate", "command", "read-model"];
  for (let i = 0; i < 14; i += 1) {
    addSticky(doc, { text: `Event ${i}`, x: Math.round(random() * 900), y: Math.round(random() * 450), pivotal: i === 4 });
  }
  for (let i = 0; i < 26; i += 1) {
    const kind = kinds[Math.floor(random() * kinds.length)]!;
    addSticky(doc, { text: `Other ${i}`, kind, x: Math.round(random() * 900), y: Math.round(random() * 450) });
  }
  addSticky(doc, { text: "Loose label", kind: "label", x: 4000, y: 40 });
  addSticky(doc, { text: "Loose term", kind: "glossary", x: 4200, y: 300 });
  return doc;
}

describe("REQ-007 AC-1: the arrangement", () => {
  it("knows the drawn size of every kind", () => {
    for (const kind of STICKY_KINDS) {
      expect(STICKY_SIZES[kind].width).toBeGreaterThan(0);
      expect(STICKY_SIZES[kind].height).toBeGreaterThan(0);
      expect(STICKY_SIZES[kind].width).toBeLessThanOrEqual(240);
      expect(STICKY_SIZES[kind].height).toBeLessThanOrEqual(160);
    }
    expect(STICKY_SIZES["domain-event"]).toEqual({ width: 160, height: 100 });
    expect(STICKY_SIZES.actor).toEqual({ width: 100, height: 80 });
    expect(STICKY_SIZES.policy).toEqual({ width: 220, height: 100 });
  });

  it("puts events left to right in their x order, one column each, on one row", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "B", x: 300, y: 40 });
    addSticky(doc, { text: "A", x: 100, y: 400 });
    addSticky(doc, { text: "C", x: 300, y: 90 });
    addSticky(doc, { text: "D", x: 900, y: -50 });
    arrangeBoard(doc);
    const s = byText(doc);
    const xs = ["A", "B", "C", "D"].map((text) => s.get(text)!.x);
    // Ties on x go by y, so B comes before C.
    const step = 160 + TIDY_GAP;
    expect(xs).toEqual([xs[0], xs[0]! + step, xs[0]! + 2 * step, xs[0]! + 3 * step]);
    expect(new Set(["A", "B", "C", "D"].map((text) => s.get(text)!.y)).size).toBe(1);
  });

  it("keeps the main row where the leftmost event sits when the board has no lanes", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "First", x: 120, y: 70 });
    addSticky(doc, { text: "Second", x: 500, y: 600 });
    arrangeBoard(doc);
    const s = byText(doc);
    expect(s.get("First")).toMatchObject({ x: 120, y: 70 });
    expect(s.get("Second")).toMatchObject({ x: 120 + 160 + TIDY_GAP, y: 70 });
  });

  it("gives each lane one event row, keeps the lane order, and keeps one time order across lanes", () => {
    const doc = new Y.Doc();
    const top = addLane(doc, { name: "Customer", y: 0, height: 500 });
    const bottom = addLane(doc, { name: "Warehouse", y: 700, height: 160 });
    addSticky(doc, { text: "Ordered", x: 0, y: 30 });
    addSticky(doc, { text: "Picked", x: 260, y: 720 });
    addSticky(doc, { text: "Paid", x: 200, y: 350 });
    addSticky(doc, { text: "Shipped", x: 700, y: 740 });
    arrangeBoard(doc);
    const s = byText(doc);
    const lanes = listLanes(doc);
    const [first, second] = [lanes.find((l) => l.id === top.id)!, lanes.find((l) => l.id === bottom.id)!];
    expect(first.y + first.height).toBeLessThanOrEqual(second.y);
    expect(s.get("Ordered")!.y).toBe(s.get("Paid")!.y);
    expect(s.get("Picked")!.y).toBe(s.get("Shipped")!.y);
    expect(laneOf(lanes, s.get("Ordered")!)?.id).toBe(top.id);
    expect(laneOf(lanes, s.get("Picked")!)?.id).toBe(bottom.id);
    const order = ["Ordered", "Paid", "Picked", "Shipped"].map((text) => s.get(text)!.x);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(4);
  });

  it("spaces lanes evenly and fits each lane to its rows", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "One", y: 0, height: 900 });
    addLane(doc, { name: "Two", y: 1500, height: 100 });
    addLane(doc, { name: "Three", y: 1700, height: 400 });
    addSticky(doc, { text: "E1", x: 0, y: 400 });
    addSticky(doc, { text: "Who", kind: "actor", x: 0, y: 200 });
    addSticky(doc, { text: "Why?", kind: "hotspot", x: 0, y: 600 });
    addSticky(doc, { text: "E2", x: 300, y: 1520 });
    addSticky(doc, { text: "E3", x: 600, y: 1800 });
    arrangeBoard(doc);
    const lanes = listLanes(doc).sort((a, b) => a.y - b.y);
    expect(lanes.map((l) => l.name)).toEqual(["One", "Two", "Three"]);
    const gaps = [lanes[1]!.y - (lanes[0]!.y + lanes[0]!.height), lanes[2]!.y - (lanes[1]!.y + lanes[1]!.height)];
    expect(gaps[0]).toBe(gaps[1]);
    expect(gaps[0]).toBeGreaterThanOrEqual(0);
    // 0000200 (ADR-0200): a lane fits its stickies, at least one row and its padding.
    for (const lane of lanes) expect(lane.height).toBeGreaterThanOrEqual(2 * BATCH_LANE_PADDING + 100);
    // A lane with a row above and a row below is taller than a lane with its event row alone.
    expect(lanes[0]!.height).toBeGreaterThan(lanes[1]!.height);
    // Every sticky sits inside its lane, clear of the padding.
    const s = byText(doc);
    for (const sticky of s.values()) {
      const lane = laneOf(lanes, sticky)!;
      expect(sticky.y).toBeGreaterThanOrEqual(lane.y + BATCH_LANE_PADDING);
      expect(sticky.y + STICKY_SIZES[sticky.kind].height).toBeLessThanOrEqual(lane.y + lane.height - BATCH_LANE_PADDING);
    }
  });

  it("stacks people and systems above their event, and everything else below", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Paid", x: 0, y: 0 });
    addSticky(doc, { text: "Customer", kind: "actor", x: 30, y: 60 });
    addSticky(doc, { text: "Stripe", kind: "external-system", x: 10, y: 20 });
    addSticky(doc, { text: "Refunds?", kind: "hotspot", x: 40, y: -90 });
    addSticky(doc, { text: "Faster", kind: "opportunity", x: 5, y: -40 });
    addSticky(doc, { text: "Pay", kind: "command", x: 0, y: -10 });
    arrangeBoard(doc);
    const s = byText(doc);
    const event = s.get("Paid")!;
    for (const text of ["Customer", "Stripe"]) {
      expect(s.get(text)!.x).toBe(event.x);
      expect(s.get(text)!.y).toBeLessThan(event.y);
      expect(s.get(text)!.y + stickySize(s.get(text)!).height + TIDY_GAP).toBeLessThanOrEqual(event.y);
    }
    for (const text of ["Refunds?", "Faster", "Pay"]) {
      expect(s.get(text)!.x).toBe(event.x);
      expect(s.get(text)!.y).toBeGreaterThan(event.y);
      expect(s.get(text)!.y).toBeGreaterThanOrEqual(event.y + 100 + TIDY_GAP);
    }
    expectNoOverlap(listStickies(doc));
  });

  it("attaches a sticky to the event it shares a connector with, before the nearest event", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Ordered", x: 0, y: 0 });
    const far = addSticky(doc, { text: "Shipped", x: 2000, y: 0 });
    const hotspot = addSticky(doc, { text: "Late?", kind: "hotspot", x: 10, y: 150 });
    const near = addSticky(doc, { text: "Clerk", kind: "actor", x: 20, y: -150 });
    addConnector(doc, { from: hotspot.id, to: far.id });
    addConnector(doc, { from: far.id, to: near.id });
    arrangeBoard(doc);
    const s = byText(doc);
    expect(s.get("Late?")!.x).toBe(s.get("Shipped")!.x);
    expect(s.get("Late?")!.y).toBeGreaterThan(s.get("Shipped")!.y);
    expect(s.get("Clerk")!.x).toBe(s.get("Shipped")!.x);
    expect(s.get("Clerk")!.y).toBeLessThan(s.get("Shipped")!.y);
  });

  it("attaches an unlinked sticky to the nearest event in its own lane", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Top", y: 0, height: 400 });
    addLane(doc, { name: "Bottom", y: 400, height: 400 });
    addSticky(doc, { text: "Top event", x: 0, y: 150 });
    addSticky(doc, { text: "Bottom event", x: 600, y: 450 });
    // Nearer the bottom event by distance, but its centre sits in the top lane.
    addSticky(doc, { text: "Doubt", kind: "hotspot", x: 520, y: 260 });
    arrangeBoard(doc);
    const s = byText(doc);
    expect(s.get("Doubt")!.x).toBe(s.get("Top event")!.x);
    expect(laneOf(listLanes(doc), s.get("Doubt")!)?.name).toBe("Top");
  });

  it("puts labels and terms far from every event in a loose row at the bottom of their band", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Ordered", x: 0, y: 0 });
    addSticky(doc, { text: "Paid", x: 300, y: 0 });
    addSticky(doc, { text: "Who?", kind: "hotspot", x: 0, y: 150 });
    addSticky(doc, { text: "Checkout", kind: "label", x: 5000, y: -3000 });
    addSticky(doc, { text: "Order: a request to buy", kind: "glossary", x: -4000, y: 2000 });
    arrangeBoard(doc);
    const s = byText(doc);
    const label = s.get("Checkout")!;
    const term = s.get("Order: a request to buy")!;
    expect(label.y).toBe(term.y);
    const lowest = Math.max(...["Ordered", "Paid", "Who?"].map((text) => s.get(text)!.y));
    expect(label.y).toBeGreaterThan(lowest);
    expect(Math.abs(label.x - term.x)).toBeGreaterThanOrEqual(240 + TIDY_GAP);
    expectNoOverlap(listStickies(doc));
  });

  it("leaves a clear column after a pivotal event, and puts its stickies below into that column", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Signed in", x: 0, y: 0, pivotal: true });
    addSticky(doc, { text: "Board opened", x: 200, y: 0 });
    addSticky(doc, { text: "Who?", kind: "hotspot", x: 0, y: 160 });
    addSticky(doc, { text: "Person", kind: "actor", x: 0, y: -160 });
    arrangeBoard(doc);
    const s = byText(doc);
    const pivotal = s.get("Signed in")!;
    // 0000200 (ADR-0200): the pivotal event is 208 wide, and the clear column fits the 120 pixel hotspot.
    expect(s.get("Board opened")!.x).toBe(pivotal.x + 208 + TIDY_GAP + 120 + TIDY_GAP);
    expect(s.get("Who?")!.x).toBe(pivotal.x + 208 + TIDY_GAP);
    expect(s.get("Who?")!.y).toBeGreaterThan(pivotal.y);
    expect(s.get("Person")!.x).toBe(pivotal.x);
  });

  it("places no two stickies on top of each other on seeded messy boards", () => {
    for (const seed of [1, 7, 42, 2026]) {
      const doc = messyBoard(seed);
      arrangeBoard(doc);
      expectNoOverlap(listStickies(doc));
      const lanes = listLanes(doc).sort((a, b) => a.y - b.y);
      for (let i = 1; i < lanes.length; i += 1) {
        expect(lanes[i]!.y).toBeGreaterThanOrEqual(lanes[i - 1]!.y + lanes[i - 1]!.height);
      }
    }
  });
});

describe("REQ-007 AC-2: frames", () => {
  it("grows each frame to fit the stickies it held, with padding, and keeps its name", () => {
    const doc = new Y.Doc();
    addFrame(doc, { name: "Checkout", x: -20, y: -20, width: 300, height: 200 });
    addFrame(doc, { name: "Empty", x: 5000, y: 5000, width: 300, height: 200 });
    addSticky(doc, { text: "Ordered", x: 0, y: 0 });
    addSticky(doc, { text: "Paid", x: 60, y: 40 });
    addSticky(doc, { text: "Why?", kind: "hotspot", x: 100, y: 60 });
    addSticky(doc, { text: "Outside", x: 900, y: 0 });
    arrangeBoard(doc);
    const s = byText(doc);
    const frames = listFrames(doc);
    const checkout = frames.find((frame: Frame) => frame.name === "Checkout")!;
    for (const text of ["Ordered", "Paid", "Why?"]) {
      const box = boxOf(s.get(text)!);
      expect(box.x).toBeGreaterThanOrEqual(checkout.x + BATCH_FRAME_PADDING);
      expect(box.y).toBeGreaterThanOrEqual(checkout.y + BATCH_FRAME_PADDING);
      expect(box.x + box.width).toBeLessThanOrEqual(checkout.x + checkout.width - BATCH_FRAME_PADDING);
      expect(box.y + box.height).toBeLessThanOrEqual(checkout.y + checkout.height - BATCH_FRAME_PADDING);
    }
    // A frame that held nothing stays where it was.
    expect(frames.find((frame: Frame) => frame.name === "Empty")).toMatchObject({ x: 5000, y: 5000, width: 300, height: 200 });
  });
});

describe("REQ-007 AC-3: arrangeBoard", () => {
  it("writes the whole tidy in one transaction and answers what it changed", () => {
    const doc = messyBoard(3);
    addFrame(doc, { name: "Frame", x: 0, y: 0, width: 400, height: 300 });
    let transactions = 0;
    doc.on("afterTransaction", () => {
      transactions += 1;
    });
    const result = arrangeBoard(doc);
    expect(transactions).toBe(1);
    expect(result.moved).toBeGreaterThan(0);
    expect(result.lanes).toBeGreaterThan(0);
    expect(result.frames).toBe(1);
  });

  it("writes nothing on a board that is already tidy", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Customer", y: 0, height: 100 });
    addSticky(doc, { text: "Ordered", x: 0, y: 10 });
    addSticky(doc, { text: "Paid", x: 400, y: 30, pivotal: true });
    addSticky(doc, { text: "Shipped", x: 800, y: 30 });
    addSticky(doc, { text: "Customer", kind: "actor", x: 10, y: -40 });
    addSticky(doc, { text: "Late?", kind: "hotspot", x: 420, y: 20 });
    addFrame(doc, { name: "Frame", x: -10, y: -60, width: 600, height: 300 });
    arrangeBoard(doc);
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    expect(arrangeBoard(doc)).toEqual({ moved: 0, lanes: 0, frames: 0 });
    expect(updates).toBe(0);
  });

  it("counts only the stickies, lanes, and frames whose values changed", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Ordered", x: 0, y: 0 });
    addSticky(doc, { text: "Paid", x: 160 + TIDY_GAP, y: 300 });
    expect(arrangeBoard(doc)).toEqual({ moved: 1, lanes: 0, frames: 0 });
  });

  it("does nothing on a board with no stickies", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Empty", y: 0 });
    expect(arrangeBoard(doc)).toEqual({ moved: 0, lanes: 0, frames: 0 });
  });

  it("plans the same layout whatever order the board lists its objects in", () => {
    const doc = messyBoard(11);
    addFrame(doc, { name: "F", x: 100, y: 100, width: 500, height: 300 });
    const input = {
      stickies: listStickies(doc),
      lanes: listLanes(doc),
      frames: listFrames(doc),
      connectors: listConnectors(doc),
    };
    const reversed = {
      stickies: [...input.stickies].reverse(),
      lanes: [...input.lanes].reverse(),
      frames: [...input.frames].reverse(),
      connectors: [...input.connectors].reverse(),
    };
    const sorted = (plan: ArrangePlan) => ({
      stickies: [...plan.stickies].sort((a, b) => (a.id < b.id ? -1 : 1)),
      lanes: [...plan.lanes].sort((a, b) => (a.id < b.id ? -1 : 1)),
      frames: [...plan.frames].sort((a, b) => (a.id < b.id ? -1 : 1)),
    });
    const first = planArrangement(input);
    expect(sorted(planArrangement(reversed))).toEqual(sorted(first));
    expect(planArrangement(input)).toEqual(first);
    // The plan is pure: the board still holds its old positions.
    expect(listStickies(doc)).toEqual(input.stickies);
  });
});
