// 0000204 U1 and U5 (ADR-0206): the reactions root, its checks, the tally, and the hide rule.
import * as Y from "yjs";
import { describe, expect, it } from "vitest";
import {
  MAX_REACTED_EACH,
  REACTIONS,
  REACTIONS_ROOT,
  WORKSHOP_ROOT,
  WORKSHOP_ROOTS,
  addSticky,
  checkChangedWorkshop,
  checkRoots,
  deleteSticky,
  endVote,
  exportCanvas,
  isReactionId,
  reactionCounts,
  reactionTally,
  reactionsHidden,
  reactionsOf,
  readWorkshop,
  revealVote,
  setHideReactions,
  startVote,
  toggleReaction,
} from "../src/index";

const ALICE = "alice-subject";
const BOB = "bob-subject";

function board() {
  const doc = new Y.Doc();
  const event = addSticky(doc, { text: "Order placed", x: 0, y: 0 });
  const hot = addSticky(doc, { text: "Slow", kind: "hotspot", x: 200, y: 0 });
  return { doc, event, hot };
}

describe("0000204 U1: the reaction set", () => {
  it("offers seven reactions in picker order, each with an emoji and a name", () => {
    expect(REACTIONS.map((reaction) => reaction.emoji)).toEqual(["👍", "👎", "❤️", "😂", "😮", "❓", "🔥"]);
    for (const reaction of REACTIONS) {
      expect(isReactionId(reaction.id)).toBe(true);
      expect(reaction.name.length).toBeGreaterThan(2);
    }
    expect(isReactionId("👍")).toBe(false);
    expect(isReactionId("party")).toBe(false);
  });
});

describe("0000204 U1: toggling a reaction", () => {
  it("adds a reaction once, and a second toggle takes it away", () => {
    const { doc, event } = board();
    expect(toggleReaction(doc, ALICE, event.id, "thumbs-up")).toBe(true);
    expect(toggleReaction(doc, ALICE, event.id, "heart")).toBe(true);
    expect(reactionsOf(doc, ALICE)).toEqual({ [event.id]: ["thumbs-up", "heart"] });
    expect(toggleReaction(doc, ALICE, event.id, "thumbs-up")).toBe(false);
    expect(reactionsOf(doc, ALICE)).toEqual({ [event.id]: ["heart"] });
    expect(toggleReaction(doc, ALICE, event.id, "heart")).toBe(false);
    // An empty entry leaves the root, as an empty pin list does.
    expect(doc.getMap(REACTIONS_ROOT).has(ALICE)).toBe(false);
  });

  it("keeps each person's reactions under their own subject", () => {
    const { doc, event } = board();
    toggleReaction(doc, ALICE, event.id, "fire");
    toggleReaction(doc, BOB, event.id, "fire");
    expect(reactionsOf(doc, ALICE)).toEqual({ [event.id]: ["fire"] });
    expect(reactionsOf(doc, BOB)).toEqual({ [event.id]: ["fire"] });
  });

  it("refuses an unknown reaction, a bad subject, and a sticky past the cap", () => {
    const { doc, event } = board();
    expect(() => toggleReaction(doc, ALICE, event.id, "party" as never)).toThrow(RangeError);
    expect(() => toggleReaction(doc, "", event.id, "heart")).toThrow(RangeError);
    const many: Record<string, string[]> = {};
    for (let index = 0; index < MAX_REACTED_EACH; index += 1) many[crypto.randomUUID()] = ["heart"];
    doc.getMap(REACTIONS_ROOT).set(ALICE, many);
    expect(() => toggleReaction(doc, ALICE, event.id, "heart")).toThrow(/at most/);
  });

  it("never creates the root on a read", () => {
    const doc = new Y.Doc();
    expect(reactionsOf(doc, ALICE)).toEqual({});
    expect(reactionTally(doc).size).toBe(0);
    expect(doc.share.has(REACTIONS_ROOT)).toBe(false);
  });
});

describe("0000204 U1: the tally", () => {
  it("counts each reaction on each live sticky, most first, then in picker order", () => {
    const { doc, event, hot } = board();
    toggleReaction(doc, ALICE, event.id, "heart");
    toggleReaction(doc, ALICE, event.id, "thumbs-up");
    toggleReaction(doc, BOB, event.id, "thumbs-up");
    toggleReaction(doc, BOB, hot.id, "question");
    const tally = reactionTally(doc);
    expect(tally.get(event.id)).toEqual([
      { reaction: "thumbs-up", emoji: "👍", count: 2, subjects: [ALICE, BOB] },
      { reaction: "heart", emoji: "❤️", count: 1, subjects: [ALICE] },
    ]);
    expect(tally.get(hot.id)).toEqual([{ reaction: "question", emoji: "❓", count: 1, subjects: [BOB] }]);
    expect(reactionCounts(doc).get(event.id)).toEqual({ "👍": 2, "❤️": 1 });
  });

  it("leaves out a deleted sticky", () => {
    const { doc, event } = board();
    toggleReaction(doc, ALICE, event.id, "heart");
    deleteSticky(doc, event.id);
    expect(reactionTally(doc).size).toBe(0);
  });

  it("stays out of the canvas file", () => {
    const { doc, event } = board();
    toggleReaction(doc, ALICE, event.id, "heart");
    expect(JSON.stringify(exportCanvas(doc, "c"))).not.toContain("heart");
  });
});

describe("0000204 U1: the reactions check", () => {
  it("allows the reactions root as a workshop root", () => {
    expect(WORKSHOP_ROOTS).toContain(REACTIONS_ROOT);
    expect(checkRoots(new Y.Doc(), [REACTIONS_ROOT])).toBeNull();
  });

  it("accepts a map of sticky ids to known reactions", () => {
    const { doc, event, hot } = board();
    doc.getMap(REACTIONS_ROOT).set(ALICE, { [event.id]: ["heart", "fire"], [hot.id]: ["question"] });
    expect(checkChangedWorkshop(doc, REACTIONS_ROOT, [ALICE])).toBeNull();
  });

  it("refuses a list, a bad id, an unknown or repeated reaction, an empty list, a bad key, and too many stickies", () => {
    const { doc, event } = board();
    const root = doc.getMap<unknown>(REACTIONS_ROOT);
    const cases: unknown[] = [
      [event.id],
      "heart",
      { "not-an-id": ["heart"] },
      { [event.id]: ["party"] },
      { [event.id]: ["heart", "heart"] },
      { [event.id]: [] },
      { [event.id]: "heart" },
      Object.fromEntries(Array.from({ length: MAX_REACTED_EACH + 1 }, () => [crypto.randomUUID(), ["heart"]])),
    ];
    for (const value of cases) {
      root.set(BOB, value);
      expect(checkChangedWorkshop(doc, REACTIONS_ROOT, [BOB]), JSON.stringify(value).slice(0, 60)).toMatch(/reactions/);
    }
    root.set("", { [event.id]: ["heart"] });
    expect(checkChangedWorkshop(doc, REACTIONS_ROOT, [""])).toMatch(/subject/);
  });
});

describe("0000204 U5: hiding reactions while a vote is open", () => {
  it("reads the facilitator's setting and checks its value", () => {
    const doc = new Y.Doc();
    expect(readWorkshop(doc).hideReactions).toBe(false);
    setHideReactions(doc, true);
    expect(readWorkshop(doc).hideReactions).toBe(true);
    expect(checkChangedWorkshop(doc, WORKSHOP_ROOT, ["hideReactions"])).toBeNull();
    doc.getMap(WORKSHOP_ROOT).set("hideReactions", "yes");
    expect(checkChangedWorkshop(doc, WORKSHOP_ROOT, ["hideReactions"])).toMatch(/hideReactions/);
    setHideReactions(doc, false);
    expect(doc.getMap(WORKSHOP_ROOT).has("hideReactions")).toBe(false);
  });

  it("hides the reactions only while the setting holds and a vote is open", () => {
    const { doc, event } = board();
    toggleReaction(doc, ALICE, event.id, "heart");
    setHideReactions(doc, true);
    expect(reactionsHidden(readWorkshop(doc))).toBe(false);
    startVote(doc, 2);
    expect(reactionsHidden(readWorkshop(doc))).toBe(true);
    expect(reactionCounts(doc).size).toBe(0);
    revealVote(doc);
    expect(reactionsHidden(readWorkshop(doc))).toBe(false);
    expect(reactionCounts(doc).size).toBe(1);
    startVote(doc, 2);
    setHideReactions(doc, false);
    expect(reactionsHidden(readWorkshop(doc))).toBe(false);
    endVote(doc);
    // The reactions stay in the root throughout. Hiding draws nothing, and deletes nothing.
    expect(reactionsOf(doc, ALICE)).toEqual({ [event.id]: ["heart"] });
  });
});
