// 0000202: a pivotal event's own stickies stack in its own column, in an agent batch and after
// Tidy up, as a normal event's do (ADR-0204). The live board on 2026-12-30 put a hotspot linked to
// the pivotal event "Workshop started" one column right of it, so the summary paired it with the
// next event.
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  BATCH_GAP,
  BATCH_JITTER_X,
  PIVOTAL_SIZE,
  TIDY_GAP,
  addPivotalEvent,
  addSticky,
  applyStickyBatch,
  arrangeBoard,
  eventLinkHolds,
  layoutTimeline,
  listStickies,
  parseStickyBatch,
  planArrangement,
  stickySize,
  type Sticky,
} from "../src/index";

const BATCH = "2d9c1e0f-3b4a-4c5d-8e6f-7a8b9c0d1e2f";
const PIVOT = "3e0d2f1a-4c5b-4d6e-9f7a-8b9c0d1e2f3a";
const AGENT = "agent:5c0ffee0-0000-4000-8000-000000000001";

type Box = { x: number; y: number; width: number; height: number };

function boxOf(sticky: Pick<Sticky, "kind" | "x" | "y" | "pivotal">): Box {
  const size = stickySize(sticky);
  return { x: sticky.x, y: sticky.y, width: size.width, height: size.height };
}

function overlap(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** The live case: 38 events in one row and no lanes, with "Workshop started" pivotal at event 26. */
function liveBatch() {
  const stickies: Record<string, unknown>[] = [];
  const at = new Map<number, number>();
  for (let k = 0; k < 38; k += 1) {
    at.set(k, stickies.length);
    stickies.push(k === 26 ? { text: "Workshop started", pivotal: true } : { text: `Event ${k}` });
    if (k === 6) stickies.push({ text: "Slow sign-in", kind: "hotspot", event: at.get(6) });
    if (k === 26) {
      const pivotal = at.get(26)!;
      stickies.push({ text: "No agenda", kind: "hotspot", event: pivotal });
      stickies.push({ text: "Late start", kind: "opportunity", event: pivotal });
      stickies.push({ text: "Facilitator", kind: "actor", event: pivotal });
      stickies.push({ text: "Calendar", kind: "external-system", event: pivotal });
    }
  }
  return { stickies, pivotal: at.get(26)!, normal: at.get(6)!, next: at.get(27)! };
}

describe("REQ-001: an agent batch stacks a pivotal event's stickies in its own column", () => {
  it("AC-1: a hotspot linked to a pivotal event lines up with it, as one on a normal event does", () => {
    const live = liveBatch();
    const doc = new Y.Doc();
    const placed = applyStickyBatch(doc, parseStickyBatch({ stickies: live.stickies }), { author: AGENT, batch: BATCH }).stickies;
    const byText = new Map(placed.map((sticky) => [sticky.text, sticky]));
    const pivotal = placed[live.pivotal]!;
    const normal = placed[live.normal]!;
    expect(Math.abs(byText.get("Slow sign-in")!.x - normal.x)).toBeLessThanOrEqual(2 * BATCH_JITTER_X);
    for (const text of ["No agenda", "Late start"]) {
      const sticky = byText.get(text)!;
      expect(Math.abs(sticky.x - pivotal.x), text).toBeLessThanOrEqual(2 * BATCH_JITTER_X);
      expect(sticky.y, text).toBeGreaterThan(pivotal.y);
      expect(eventLinkHolds(sticky, pivotal), text).toBe(true);
    }
  });

  it("AC-2: actors and external systems above a pivotal event line up with it too", () => {
    const live = liveBatch();
    const doc = new Y.Doc();
    const placed = applyStickyBatch(doc, parseStickyBatch({ stickies: live.stickies }), { author: AGENT, batch: BATCH }).stickies;
    const byText = new Map(placed.map((sticky) => [sticky.text, sticky]));
    const pivotal = placed[live.pivotal]!;
    for (const text of ["Facilitator", "Calendar"]) {
      const sticky = byText.get(text)!;
      expect(Math.abs(sticky.x - pivotal.x), text).toBeLessThanOrEqual(2 * BATCH_JITTER_X);
      expect(sticky.y, text).toBeLessThan(pivotal.y);
    }
  });

  it("AC-3: the pivotal event's column fits its widest sticky, and no clear column follows it", () => {
    const spots = layoutTimeline(
      [],
      [{ text: "Signed in", pivotal: true }, { text: "Who?", kind: "hotspot", event: 0 }, { text: "Opened" }],
    );
    expect(spots[1]).toEqual({ x: 0, y: PIVOTAL_SIZE.height + BATCH_GAP });
    expect(spots[2]).toEqual({ x: PIVOTAL_SIZE.width + BATCH_GAP, y: 0 });
    const wide = layoutTimeline(
      [],
      [{ text: "Signed in", pivotal: true }, { text: "Rule", kind: "policy", event: 0 }, { text: "Opened" }],
    );
    expect(wide[1]!.x).toBe(0);
    expect(wide[2]!.x).toBe(220 + BATCH_GAP);
  });

  it("AC-3: the next event starts after the pivotal event's column in the live case", () => {
    const live = liveBatch();
    const doc = new Y.Doc();
    const placed = applyStickyBatch(doc, parseStickyBatch({ stickies: live.stickies }), { author: AGENT, batch: BATCH }).stickies;
    const pivotal = placed[live.pivotal]!;
    const next = placed[live.next]!;
    const widest = Math.max(PIVOTAL_SIZE.width, 220);
    expect(next.x - pivotal.x).toBeGreaterThanOrEqual(widest + BATCH_GAP - 2 * BATCH_JITTER_X);
    expect(next.x - pivotal.x).toBeLessThanOrEqual(widest + BATCH_GAP + 2 * BATCH_JITTER_X);
  });
});

describe("REQ-002: Tidy up stacks a pivotal event's stickies in its own column", () => {
  it("AC-1: after a tidy, the pivotal event's stickies above and below start at its x", () => {
    const live = liveBatch();
    const doc = new Y.Doc();
    applyStickyBatch(doc, parseStickyBatch({ stickies: live.stickies }), { author: AGENT, batch: BATCH });
    arrangeBoard(doc);
    const byText = new Map(listStickies(doc).map((sticky) => [sticky.text, sticky]));
    const pivotal = byText.get("Workshop started")!;
    for (const text of ["No agenda", "Late start", "Facilitator", "Calendar"]) {
      expect(byText.get(text)!.x, text).toBe(pivotal.x);
    }
    expect(byText.get("Slow sign-in")!.x).toBe(byText.get("Event 6")!.x);
    expect(byText.get("Event 27")!.x).toBe(pivotal.x + 220 + TIDY_GAP);
  });

  it("AC-1: a hand-made board with a pivotal event and its stickies tidies into one column", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Signed in", x: 0, y: 0, pivotal: true });
    addSticky(doc, { text: "Board opened", x: 300, y: 0 });
    addSticky(doc, { text: "Who?", kind: "hotspot", x: 10, y: 160 });
    addSticky(doc, { text: "Person", kind: "actor", x: 0, y: -160 });
    addSticky(doc, { text: "Mail", kind: "external-system", x: 0, y: -300 });
    arrangeBoard(doc);
    const s = new Map(listStickies(doc).map((sticky) => [sticky.text, sticky]));
    const pivotal = s.get("Signed in")!;
    expect(s.get("Who?")!.x).toBe(pivotal.x);
    expect(s.get("Who?")!.y).toBe(pivotal.y + PIVOTAL_SIZE.height + TIDY_GAP);
    expect(s.get("Person")!.x).toBe(pivotal.x);
    expect(s.get("Mail")!.x).toBe(pivotal.x);
    expect(s.get("Board opened")!.x).toBe(pivotal.x + 220 + TIDY_GAP);
  });

  it("AC-2: a second tidy writes nothing, and no sticky overlaps another", () => {
    const live = liveBatch();
    const doc = new Y.Doc();
    applyStickyBatch(doc, parseStickyBatch({ stickies: live.stickies }), { author: AGENT, batch: BATCH });
    arrangeBoard(doc);
    expect(arrangeBoard(doc)).toEqual({ moved: 0, lanes: 0, frames: 0 });
    const stickies = listStickies(doc);
    for (let i = 0; i < stickies.length; i += 1) {
      for (let j = i + 1; j < stickies.length; j += 1) {
        expect(overlap(boxOf(stickies[i]!), boxOf(stickies[j]!)), `${stickies[i]!.text} and ${stickies[j]!.text}`).toBe(false);
      }
    }
  });

  it("AC-3: a sticky at the start of the next column joins the next event, not the pivotal one", () => {
    const pivotal = { id: "00000000-0000-4000-8000-000000000001", kind: "domain-event" as const, x: 0, y: 0, createdAt: 1, pivotal: true };
    const next = { id: "00000000-0000-4000-8000-000000000002", kind: "domain-event" as const, x: 224, y: 0, createdAt: 2 };
    const hotspot = { id: "00000000-0000-4000-8000-000000000003", kind: "hotspot" as const, x: 224, y: 146, createdAt: 3 };
    const plan = planArrangement({ stickies: [pivotal, next, hotspot], lanes: [], frames: [], connectors: [] });
    const at = new Map(plan.stickies.map((spot) => [spot.id, spot]));
    expect(at.get(hotspot.id)!.x).toBe(at.get(next.id)!.x);
  });
});

describe("REQ-003: the event link holds only in a pivotal event's own column", () => {
  it("AC-1: the column runs from 24 before the pivotal event to its right edge", () => {
    const pivotal = { kind: "domain-event" as const, x: 4492, y: 0, pivotal: true as const };
    expect(eventLinkHolds({ x: 4492 - 2 * BATCH_JITTER_X }, pivotal)).toBe(true);
    expect(eventLinkHolds({ x: 4492 - 2 * BATCH_JITTER_X - 1 }, pivotal)).toBe(false);
    expect(eventLinkHolds({ x: 4492 + PIVOTAL_SIZE.width - 1 }, pivotal)).toBe(true);
  });

  it("AC-2: a sticky dragged into the next column reads as unlinked", () => {
    const pivotal = { kind: "domain-event" as const, x: 4492, y: 0, pivotal: true as const };
    // The live hotspot at 4703 sat in the old clear column, past the pivotal event's own width.
    expect(eventLinkHolds({ x: 4703 }, pivotal)).toBe(false);
    expect(eventLinkHolds({ x: 4492 + PIVOTAL_SIZE.width }, pivotal)).toBe(false);
  });

  it("AC-3: a new pivotal event after a pivotal one still clears its column and its stickies", () => {
    const doc = new Y.Doc();
    const result = applyStickyBatch(
      doc,
      parseStickyBatch({ stickies: [{ text: "Booked", pivotal: true }, { text: "Late", kind: "hotspot", event: 0 }, { text: "Paid" }] }),
      { author: AGENT, batch: BATCH },
    ).stickies;
    const hotspot = result[1]!;
    expect(Math.abs(hotspot.x - result[0]!.x)).toBeLessThanOrEqual(2 * BATCH_JITTER_X);
    const added = addPivotalEvent(doc, { text: "Confirmed", after: result[0]!.id }, { author: AGENT, batch: PIVOT });
    const after = listStickies(doc).find((sticky) => sticky.id === hotspot.id)!;
    expect(after.x).toBe(hotspot.x);
    expect(added.sticky.x).toBeGreaterThanOrEqual(Math.max(result[0]!.x + PIVOTAL_SIZE.width, hotspot.x + stickySize(hotspot).width) + BATCH_GAP);
  });
});
