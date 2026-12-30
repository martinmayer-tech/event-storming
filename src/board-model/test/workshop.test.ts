import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  DEFAULT_VOTES_EACH,
  MAX_VOTES_EACH,
  PEOPLE_ROOT,
  PINS_ROOT,
  StickyInputError,
  VOTES_ROOT,
  WORKSHOP_ROOT,
  WORKSHOP_STEPS,
  addSticky,
  ballotOf,
  castVote,
  checkChangedStickies,
  checkChangedWorkshop,
  checkRoots,
  checkStickyValue,
  endVote,
  exportCanvas,
  extendTimer,
  getSticky,
  importCanvas,
  isSubject,
  parseStickyInput,
  parseStickyPatch,
  peopleOf,
  pinnersOf,
  pinsOf,
  readWorkshop,
  retractVote,
  revealVote,
  setHoldHotspots,
  setNarrator,
  renamePerson,
  setPersonName,
  setStep,
  startTimer,
  startVote,
  stickiesOf,
  stopTimer,
  tallyVotes,
  togglePin,
  updateSticky,
  voterCount,
  workshopProgress,
  hotspotsHeld,
} from "../src/index";

const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BOB = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

function board() {
  const doc = new Y.Doc();
  const hot = addSticky(doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 0 });
  const chance = addSticky(doc, { text: "Self-service", kind: "opportunity", x: 100, y: 0 });
  const event = addSticky(doc, { text: "Order placed", x: 0, y: 200 });
  return { doc, hot, chance, event };
}

describe("workshop state", () => {
  it("reads an empty state from a document with no workshop root, and never creates the root", () => {
    const doc = new Y.Doc();
    expect(readWorkshop(doc)).toEqual({ step: null, timer: null, holdHotspots: false, narrator: null, vote: null, askedMissing: false, hideReactions: false, guideDone: [] });
    expect(doc.share.has(WORKSHOP_ROOT)).toBe(false);
  });

  it("lists nine Big Picture steps with names and hints, problems and opportunities seventh", () => {
    expect(WORKSHOP_STEPS).toHaveLength(9);
    expect(WORKSHOP_STEPS[6]?.id).toBe("problems-opportunities");
    for (const step of WORKSHOP_STEPS) {
      expect(step.name.length).toBeGreaterThan(0);
      expect(step.hint.length).toBeGreaterThan(0);
    }
  });

  it("sets the step, the hold, and the narrator, and clears each", () => {
    const doc = new Y.Doc();
    setStep(doc, "walk-through");
    setHoldHotspots(doc, true);
    setNarrator(doc, ALICE);
    expect(readWorkshop(doc)).toMatchObject({ step: "walk-through", holdHotspots: true, narrator: ALICE });
    setStep(doc, null);
    setHoldHotspots(doc, false);
    setNarrator(doc, null);
    expect(readWorkshop(doc)).toMatchObject({ step: null, holdHotspots: false, narrator: null });
    expect(() => setStep(doc, "nap" as never)).toThrow(RangeError);
    expect(() => setNarrator(doc, "")).toThrow(RangeError);
  });

  it("holds hotspots back only before the problems step", () => {
    const doc = new Y.Doc();
    expect(hotspotsHeld(readWorkshop(doc))).toBe(false);
    setHoldHotspots(doc, true);
    expect(hotspotsHeld(readWorkshop(doc))).toBe(true);
    setStep(doc, "walk-through");
    expect(hotspotsHeld(readWorkshop(doc))).toBe(true);
    setStep(doc, "problems-opportunities");
    expect(hotspotsHeld(readWorkshop(doc))).toBe(false);
    setStep(doc, "wrap-up");
    expect(hotspotsHeld(readWorkshop(doc))).toBe(false);
  });

  it("starts, extends, and stops the timer", () => {
    const doc = new Y.Doc();
    startTimer(doc, 300, 1_000);
    expect(readWorkshop(doc).timer).toEqual({ endsAt: 301_000, seconds: 300 });
    extendTimer(doc, 60, 2_000);
    expect(readWorkshop(doc).timer).toEqual({ endsAt: 361_000, seconds: 360 });
    stopTimer(doc);
    expect(readWorkshop(doc).timer).toBeNull();
    expect(() => startTimer(doc, 0, 1)).toThrow(RangeError);
    expect(() => startTimer(doc, 7201, 1)).toThrow(RangeError);
  });

  it("extends a finished timer from now", () => {
    const doc = new Y.Doc();
    startTimer(doc, 60, 0);
    extendTimer(doc, 60, 120_000);
    expect(readWorkshop(doc).timer).toEqual({ endsAt: 180_000, seconds: 120 });
  });
});

describe("arrow voting", () => {
  it("starts a vote with two votes each by default, and caps the number at ten", () => {
    const { doc } = board();
    startVote(doc);
    expect(readWorkshop(doc).vote).toEqual({ state: "open", votesEach: DEFAULT_VOTES_EACH });
    startVote(doc, MAX_VOTES_EACH);
    expect(readWorkshop(doc).vote?.votesEach).toBe(10);
    expect(() => startVote(doc, 11)).toThrow(RangeError);
    expect(() => startVote(doc, 0)).toThrow(RangeError);
  });

  it("casts votes on hotspots and opportunities up to the limit, twice on one item if wanted", () => {
    const { doc, hot, chance, event } = board();
    startVote(doc, 2);
    castVote(doc, ALICE, hot.id);
    castVote(doc, ALICE, hot.id);
    expect(ballotOf(doc, ALICE)).toEqual([hot.id, hot.id]);
    expect(() => castVote(doc, ALICE, chance.id)).toThrow(RangeError);
    expect(() => castVote(doc, BOB, event.id)).toThrow(RangeError);
    retractVote(doc, ALICE, hot.id);
    expect(ballotOf(doc, ALICE)).toEqual([hot.id]);
    castVote(doc, ALICE, chance.id);
    expect(ballotOf(doc, ALICE)).toEqual([hot.id, chance.id]);
  });

  it("refuses a vote with no open vote, and after the reveal", () => {
    const { doc, hot } = board();
    expect(() => castVote(doc, ALICE, hot.id)).toThrow(RangeError);
    startVote(doc);
    revealVote(doc);
    expect(readWorkshop(doc).vote?.state).toBe("revealed");
    expect(() => castVote(doc, ALICE, hot.id)).toThrow(RangeError);
  });

  it("counts voters and ranks live hotspots and opportunities by votes, then reading order", () => {
    const { doc, hot, chance, event } = board();
    startVote(doc, 3);
    castVote(doc, ALICE, chance.id);
    castVote(doc, ALICE, chance.id);
    castVote(doc, BOB, hot.id);
    castVote(doc, BOB, chance.id);
    expect(voterCount(doc)).toBe(2);
    expect(tallyVotes(doc)).toEqual([
      { id: chance.id, kind: "opportunity", text: "Self-service", votes: 3 },
      { id: hot.id, kind: "hotspot", text: "Slow refunds", votes: 1 },
    ]);
    // A sticky that turns into an event drops out of the ranking.
    updateSticky(doc, hot.id, { kind: "domain-event" });
    expect(tallyVotes(doc).map((row) => row.id)).toEqual([chance.id]);
    expect(event.id).toBeDefined();
  });

  it("ends a vote by clearing the state and every ballot", () => {
    const { doc, hot } = board();
    startVote(doc);
    castVote(doc, ALICE, hot.id);
    endVote(doc);
    expect(readWorkshop(doc).vote).toBeNull();
    expect(doc.getMap(VOTES_ROOT).size).toBe(0);
  });

  it("starts a fresh vote with empty ballots", () => {
    const { doc, hot } = board();
    startVote(doc);
    castVote(doc, ALICE, hot.id);
    startVote(doc, 4);
    expect(ballotOf(doc, ALICE)).toEqual([]);
  });
});

describe("walk-through progress", () => {
  it("ticks events as validated and hotspots as resolved, and counts both", () => {
    const { doc, hot, event } = board();
    const other = addSticky(doc, { text: "Order paid", x: 200, y: 200, validated: true });
    expect(getSticky(doc, other.id)?.validated).toBe(true);
    updateSticky(doc, event.id, { validated: true });
    updateSticky(doc, hot.id, { resolved: true });
    expect(getSticky(doc, hot.id)?.resolved).toBe(true);
    expect(workshopProgress(doc)).toEqual({ events: 2, validated: 2, hotspots: 1, resolved: 1, open: 0 });
    updateSticky(doc, event.id, { validated: false });
    updateSticky(doc, hot.id, { resolved: false });
    expect(stickiesOf(doc).get(event.id)?.has("validated")).toBe(false);
    expect(stickiesOf(doc).get(hot.id)?.has("resolved")).toBe(false);
    expect(workshopProgress(doc)).toEqual({ events: 2, validated: 1, hotspots: 1, resolved: 0, open: 1 });
  });
});

describe("authors, pins, and people", () => {
  it("records an author on a new sticky", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order placed", x: 0, y: 0, author: ALICE });
    expect(getSticky(doc, sticky.id)?.author).toBe(ALICE);
    expect(() => addSticky(doc, { text: "x", x: 0, y: 0, author: "" })).toThrow(RangeError);
  });

  it("pins and unpins a sticky for a person, and lists the pinners of each sticky", () => {
    const { doc, hot, event } = board();
    expect(togglePin(doc, ALICE, hot.id)).toBe(true);
    expect(togglePin(doc, BOB, hot.id)).toBe(true);
    expect(togglePin(doc, ALICE, event.id)).toBe(true);
    expect(pinsOf(doc, ALICE)).toEqual([hot.id, event.id]);
    expect(pinnersOf(doc).get(hot.id)).toEqual([ALICE, BOB]);
    expect(togglePin(doc, ALICE, hot.id)).toBe(false);
    expect(pinnersOf(doc).get(hot.id)).toEqual([BOB]);
  });

  it("leaves pins on a deleted sticky out of the pinners", () => {
    const { doc, hot } = board();
    togglePin(doc, ALICE, hot.id);
    stickiesOf(doc).delete(hot.id);
    expect(pinnersOf(doc).has(hot.id)).toBe(false);
  });

  it("keeps the display name of each person", () => {
    const doc = new Y.Doc();
    setPersonName(doc, ALICE, "Alice");
    setPersonName(doc, ALICE, "Alice");
    expect(peopleOf(doc).get(ALICE)).toBe("Alice");
    expect(doc.share.has(PEOPLE_ROOT)).toBe(true);
  });

  it("0000211 REQ-002 AC-1: renames a subject the people map names, and adds no other", () => {
    const doc = new Y.Doc();
    expect(renamePerson(doc, "agent:t1", "New bot")).toBe(false);
    expect(doc.share.has(PEOPLE_ROOT)).toBe(false);
    setPersonName(doc, "agent:t1", "Old bot");
    expect(renamePerson(doc, "agent:t1", "New bot")).toBe(true);
    expect(renamePerson(doc, "agent:t1", "New bot")).toBe(false);
    expect(renamePerson(doc, "agent:t2", "Other")).toBe(false);
    expect([...peopleOf(doc)]).toEqual([["agent:t1", "New bot"]]);
  });

  it("accepts a subject of 1 to 200 characters with no control character", () => {
    expect(isSubject(ALICE)).toBe(true);
    expect(isSubject("agent:abc")).toBe(true);
    expect(isSubject("")).toBe(false);
    expect(isSubject("a".repeat(201))).toBe(false);
    expect(isSubject("a\u0000b")).toBe(false);
    expect(isSubject(7)).toBe(false);
  });
});

describe("the workshop checks", () => {
  it("allows the four new roots", () => {
    const doc = new Y.Doc();
    expect(checkRoots(doc, [WORKSHOP_ROOT, VOTES_ROOT, PINS_ROOT, PEOPLE_ROOT])).toBeNull();
  });

  it("accepts a valid workshop root and refuses a bad key or value", () => {
    const doc = new Y.Doc();
    setStep(doc, "vote");
    startTimer(doc, 60, 0);
    setHoldHotspots(doc, true);
    setNarrator(doc, ALICE);
    startVote(doc, 3);
    const keys = [...doc.getMap(WORKSHOP_ROOT).keys()];
    expect(checkChangedWorkshop(doc, WORKSHOP_ROOT, keys)).toBeNull();
    const root = doc.getMap<unknown>(WORKSHOP_ROOT);
    for (const [key, value] of [
      ["step", "nap"],
      ["timerEndsAt", -1],
      ["timerSeconds", 1.5],
      ["holdHotspots", false],
      ["narrator", ""],
      ["voteState", "closed"],
      ["votesEach", 11],
      ["colour", "red"],
    ] as const) {
      const before = root.get(key);
      root.set(key, value);
      expect(checkChangedWorkshop(doc, WORKSHOP_ROOT, [key])).not.toBeNull();
      if (before === undefined) root.delete(key);
      else root.set(key, before);
    }
  });

  it("accepts ballots and pins of sticky ids, and refuses a bad key, a long list, or a bad id", () => {
    const { doc, hot } = board();
    const votes = doc.getMap<unknown>(VOTES_ROOT);
    votes.set(ALICE, [hot.id, hot.id]);
    expect(checkChangedWorkshop(doc, VOTES_ROOT, [ALICE])).toBeNull();
    votes.set(BOB, Array.from({ length: 11 }, () => hot.id));
    expect(checkChangedWorkshop(doc, VOTES_ROOT, [BOB])).toMatch(/ballot/);
    votes.set(BOB, ["not-an-id"]);
    expect(checkChangedWorkshop(doc, VOTES_ROOT, [BOB])).toMatch(/sticky id/);
    votes.set("", [hot.id]);
    expect(checkChangedWorkshop(doc, VOTES_ROOT, [""])).toMatch(/subject/);
    const pins = doc.getMap<unknown>(PINS_ROOT);
    pins.set(ALICE, Array.from({ length: 100 }, () => hot.id));
    expect(checkChangedWorkshop(doc, PINS_ROOT, [ALICE])).toBeNull();
    pins.set(ALICE, Array.from({ length: 101 }, () => hot.id));
    expect(checkChangedWorkshop(doc, PINS_ROOT, [ALICE])).toMatch(/pins/);
    pins.set(BOB, "nope");
    expect(checkChangedWorkshop(doc, PINS_ROOT, [BOB])).not.toBeNull();
  });

  it("accepts a person name and refuses a bad one", () => {
    const doc = new Y.Doc();
    const people = doc.getMap<unknown>(PEOPLE_ROOT);
    people.set(ALICE, "Alice");
    expect(checkChangedWorkshop(doc, PEOPLE_ROOT, [ALICE])).toBeNull();
    people.set(BOB, " ");
    expect(checkChangedWorkshop(doc, PEOPLE_ROOT, [BOB])).toMatch(/name/);
  });

  it("checks the new sticky fields", () => {
    const { doc, event } = board();
    const entry = stickiesOf(doc).get(event.id)!;
    entry.set("validated", true);
    entry.set("resolved", true);
    entry.set("author", ALICE);
    expect(checkStickyValue(event.id, entry)).toBeNull();
    expect(checkChangedStickies(doc, [event.id])).toBeNull();
    entry.set("validated", false);
    expect(checkStickyValue(event.id, entry)).toMatch(/validated/);
    entry.set("validated", true);
    entry.set("resolved", "yes");
    expect(checkStickyValue(event.id, entry)).toMatch(/resolved/);
    entry.set("resolved", true);
    entry.set("author", "");
    expect(checkStickyValue(event.id, entry)).toMatch(/author/);
  });

  it("parses validated and resolved in REST bodies and refuses an author", () => {
    expect(parseStickyInput({ text: "a", x: 0, y: 0, validated: true })).toMatchObject({ validated: true });
    expect(parseStickyPatch({ resolved: false })).toEqual({ resolved: false });
    expect(() => parseStickyPatch({ validated: "yes" })).toThrow(StickyInputError);
    expect(() => parseStickyInput({ text: "a", x: 0, y: 0, author: ALICE })).toThrow(StickyInputError);
  });
});

describe("the canvas file", () => {
  it("exports the ticks and leaves the author out, and imports the ticks", () => {
    const doc = new Y.Doc();
    const event = addSticky(doc, { text: "Order placed", x: 0, y: 0, validated: true, author: ALICE });
    const hot = addSticky(doc, { text: "Slow", kind: "hotspot", x: 0, y: 0, resolved: true });
    const file = exportCanvas(doc, "c1", new Date(0));
    const exported = file.stickies.find((sticky) => sticky.id === event.id);
    expect(exported).toMatchObject({ validated: true });
    expect(exported && "author" in exported).toBe(false);
    expect(file.stickies.find((sticky) => sticky.id === hot.id)).toMatchObject({ resolved: true });
    const copy = new Y.Doc();
    importCanvas(copy, file);
    expect(getSticky(copy, event.id)?.validated).toBe(true);
    expect(getSticky(copy, hot.id)?.resolved).toBe(true);
  });
});
