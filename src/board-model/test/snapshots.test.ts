// 0000198 REQ-001: board-model saves, loads, draws, and compares snapshots (ADR-0210).
import * as Y from "yjs";
import { describe, expect, it } from "vitest";
import {
  addConnector,
  addLane,
  addSticky,
  automaticSnapshotName,
  boardImageInputOf,
  castVote,
  deleteSticky,
  diffStickies,
  listStickies,
  loadSnapshot,
  nameOf,
  normaliseSnapshotName,
  reactionTally,
  readWorkshop,
  revealVote,
  setCanvasName,
  setHideReactions,
  setPersonName,
  snapshotState,
  startVote,
  toggleReaction,
  updateSticky,
  voterCount,
} from "../src/index";
import { COMPARE_MARKS, compareSvg, type ImageMeasures } from "../src/image/index";

/** A fixed width per character, so the picture is the same on every machine. */
const measures: ImageMeasures = { plain: (text) => text.length * 7, bold: (text) => text.length * 8 };

function board() {
  const doc = new Y.Doc();
  setCanvasName(doc, "Returns");
  setPersonName(doc, "alice", "Alice");
  addLane(doc, { name: "Customer", y: 0, height: 400 });
  const placed = addSticky(doc, { text: "Order placed", x: 0, y: 0, author: "alice" });
  const paid = addSticky(doc, { text: "Payment taken", x: 300, y: 0, pivotal: true });
  const late = addSticky(doc, { kind: "hotspot", text: "Why are refunds late?", x: 320, y: 200 });
  addConnector(doc, { from: placed.id, to: paid.id });
  return { doc, placed, paid, late };
}

describe("0000198 REQ-001 AC-1: the stored state", () => {
  it("keeps the board, the lanes, the connectors, and the names", () => {
    const { doc } = board();
    const copy = loadSnapshot(snapshotState(doc));
    expect(nameOf(copy)).toBe("Returns");
    expect(listStickies(copy)).toEqual(listStickies(doc));
    const input = boardImageInputOf(copy);
    expect(input.lanes).toHaveLength(1);
    expect(input.connectors).toHaveLength(1);
    expect(input.authorNames?.get("alice")).toBe("Alice");
  });

  it("leaves out the ballots of a vote that is not revealed", () => {
    const { doc, late } = board();
    startVote(doc, 2);
    castVote(doc, "alice", late.id);
    const open = loadSnapshot(snapshotState(doc));
    expect(readWorkshop(open).vote?.state).toBe("open");
    expect(voterCount(open)).toBe(0);
    revealVote(doc);
    expect(voterCount(loadSnapshot(snapshotState(doc)))).toBe(1);
  });

  it("leaves out the reactions while the facilitator hides them", () => {
    const { doc, late } = board();
    toggleReaction(doc, "alice", late.id, "thumbs-up");
    expect(reactionTally(loadSnapshot(snapshotState(doc))).get(late.id)?.[0]?.count).toBe(1);
    startVote(doc, 2);
    setHideReactions(doc, true);
    expect(reactionTally(loadSnapshot(snapshotState(doc))).size).toBe(0);
  });

  it("never changes the live board", () => {
    const { doc, late } = board();
    startVote(doc, 2);
    castVote(doc, "alice", late.id);
    snapshotState(doc);
    expect(voterCount(doc)).toBe(1);
  });

  it("refuses bytes that are not a Yjs update", () => {
    expect(() => loadSnapshot(new Uint8Array([1, 2, 3, 4, 5]))).toThrow();
  });
});

describe("0000198 REQ-001 AC-2: names", () => {
  it("trims a name and refuses an empty or long one", () => {
    expect(normaliseSnapshotName("  After the walk-through ")).toBe("After the walk-through");
    expect(normaliseSnapshotName("   ")).toBeNull();
    expect(normaliseSnapshotName("x".repeat(81))).toBeNull();
    expect(normaliseSnapshotName(4)).toBeNull();
  });

  it("names an automatic snapshot after the step that ended", () => {
    expect(automaticSnapshotName("chaotic-exploration")).toBe("End of Chaotic exploration");
    expect(automaticSnapshotName(null)).toBe("Before the first step");
  });
});

describe("0000198 REQ-001 AC-3: the image input", () => {
  it("draws no reaction pill while reactions hide", () => {
    const { doc, late } = board();
    toggleReaction(doc, "alice", late.id, "heart");
    expect(boardImageInputOf(doc).reactions?.get(late.id)).toEqual([{ reaction: "heart", emoji: "❤️", count: 1 }]);
    startVote(doc, 2);
    setHideReactions(doc, true);
    expect(boardImageInputOf(doc).reactions?.size).toBe(0);
  });
});

describe("0000198 REQ-001 AC-4: the sticky diff", () => {
  it("lists the added, removed, moved, and changed stickies", () => {
    const { doc, placed, paid, late } = board();
    const before = listStickies(doc);
    const added = addSticky(doc, { text: "Refund paid", x: 600, y: 0 });
    deleteSticky(doc, late.id);
    updateSticky(doc, placed.id, { x: 40, y: 10 });
    updateSticky(doc, paid.id, { text: "Payment captured", pivotal: false });
    const diff = diffStickies(before, listStickies(doc));
    expect(diff.added).toEqual([{ id: added.id, kind: "domain-event", text: "Refund paid" }]);
    expect(diff.removed).toEqual([{ id: late.id, kind: "hotspot", text: "Why are refunds late?" }]);
    expect(diff.moved).toEqual([{ id: placed.id, kind: "domain-event", text: "Order placed", from: { x: 0, y: 0 }, to: { x: 40, y: 10 } }]);
    expect(diff.changed).toEqual([
      {
        id: paid.id,
        kind: "domain-event",
        text: "Payment captured",
        fields: ["text", "pivotal"],
        before: { text: "Payment taken", pivotal: true },
        after: { text: "Payment captured", pivotal: false },
      },
    ]);
    expect(diff.unchanged).toBe(0);
  });

  it("counts a move under one board unit as no move", () => {
    const { doc, placed } = board();
    const before = listStickies(doc);
    updateSticky(doc, placed.id, { x: 0.4 });
    const diff = diffStickies(before, listStickies(doc));
    expect(diff.moved).toEqual([]);
    expect(diff.unchanged).toBe(3);
  });

  it("reads an added note as a change", () => {
    const { doc, placed } = board();
    const before = listStickies(doc);
    updateSticky(doc, placed.id, { note: "Card or cash" });
    expect(diffStickies(before, listStickies(doc)).changed[0]).toMatchObject({ fields: ["note"], before: { note: "" }, after: { note: "Card or cash" } });
  });
});

describe("0000198 REQ-001 AC-5: the compare picture", () => {
  it("marks each change with its own letter and draws a ghost for a removed sticky", () => {
    const { doc, placed, late } = board();
    const earlier = boardImageInputOf(doc);
    addSticky(doc, { text: "Refund paid", x: 1200, y: 0 });
    deleteSticky(doc, late.id);
    updateSticky(doc, placed.id, { x: 40 });
    const later = boardImageInputOf(doc);
    const diff = diffStickies(earlier.stickies, later.stickies);
    const { svg, width } = compareSvg(earlier, later, diff, { measures, exportedAt: new Date("2026-12-30T10:00:00Z") });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).toContain('class="compare-added"');
    expect(svg).toContain('class="compare-removed"');
    expect(svg).toContain('class="compare-moved"');
    expect(svg).toContain('class="compare-trail"');
    expect(svg).not.toContain('class="compare-changed"');
    expect(svg).toContain(`>${COMPARE_MARKS.removed.letter}</text>`);
    // The removed hotspot is gone from the later board, so only its ghost marks it.
    expect(svg).not.toContain("Why are refunds late?");
    expect(width).toBeGreaterThan(1200);
  });

  it("gives every mark a distinct dash and letter", () => {
    const looks = Object.values(COMPARE_MARKS);
    expect(new Set(looks.map((look) => look.dash)).size).toBe(4);
    expect(new Set(looks.map((look) => look.letter)).size).toBe(4);
  });
});
