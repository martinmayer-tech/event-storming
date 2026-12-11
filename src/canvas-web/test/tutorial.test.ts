import { addSticky, deleteSticky, setPhase, updateSticky } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  TUTORIAL_STEPS,
  isStepComplete,
  movedSticky,
  newStickiesOfKind,
  snapshotCanvas,
  type CanvasSnapshot,
  type TutorialStep,
} from "../src/tutorial";

function stepById(id: string): TutorialStep {
  const step = TUTORIAL_STEPS.find((candidate) => candidate.id === id);
  if (!step) {
    throw new Error(`no step ${id}`);
  }
  return step;
}

function bigSnapshot(count: number): CanvasSnapshot {
  return {
    phase: "big-picture",
    stickies: Array.from({ length: count }, (_, index) => ({
      id: `s-${index}`,
      kind: "domain-event" as const,
      x: index,
      y: index,
    })),
  };
}

describe("req-001-tutorial-engine: canvas snapshots and checks", () => {
  it("AC-1: a snapshot lists ids, kinds, positions, and the phase, with no text", () => {
    const doc = new Y.Doc();
    const event = addSticky(doc, { text: "Order placed secret", kind: "domain-event", x: 10, y: 20 });
    const actor = addSticky(doc, { text: "Customer", kind: "actor", x: 30, y: 40 });
    setPhase(doc, "process-modelling");

    const snapshot = snapshotCanvas(doc);

    expect(snapshot.phase).toBe("process-modelling");
    expect(snapshot.stickies).toEqual(
      expect.arrayContaining([
        { id: event.id, kind: "domain-event", x: 10, y: 20 },
        { id: actor.id, kind: "actor", x: 30, y: 40 },
      ]),
    );
    expect(snapshot.stickies).toHaveLength(2);
    expect(JSON.stringify(snapshot)).not.toContain("secret");
    expect(JSON.stringify(snapshot)).not.toContain("Customer");
  });

  it("AC-2: stickies from before the step and deleted stickies do not count", () => {
    const doc = new Y.Doc();
    const old = [0, 1, 2].map((index) =>
      addSticky(doc, { text: `Old ${index}`, kind: "domain-event", x: index * 10, y: 0 }),
    );
    const start = snapshotCanvas(doc);
    addSticky(doc, { text: "New event", kind: "domain-event", x: 0, y: 100 });
    addSticky(doc, { text: "New actor", kind: "actor", x: 0, y: 200 });
    const gone = addSticky(doc, { text: "Gone", kind: "domain-event", x: 0, y: 300 });
    deleteSticky(doc, gone.id);
    deleteSticky(doc, old[0]!.id);

    expect(newStickiesOfKind(snapshotCanvas(doc), start, "domain-event")).toBe(1);
    expect(newStickiesOfKind(snapshotCanvas(doc), start, "actor")).toBe(1);
  });

  it("AC-3: a check over 2,000 stickies takes under 10 ms on average", () => {
    const start = bigSnapshot(2000);
    const current: CanvasSnapshot = {
      ...start,
      stickies: start.stickies.map((sticky) => ({ ...sticky, id: `n-${sticky.id}` })),
    };
    const steps = TUTORIAL_STEPS.filter((step) => step.check);
    const runs = 100;
    const began = performance.now();
    for (let run = 0; run < runs; run += 1) {
      for (const step of steps) {
        isStepComplete(step, current, start);
      }
    }
    const average = (performance.now() - began) / (runs * steps.length);
    expect(average).toBeLessThan(10);
  });
});

describe("req-002-chaotic-exploration-steps: the first section", () => {
  it("AC-1: the steps run in order", () => {
    expect(TUTORIAL_STEPS.map((step) => step.id)).toEqual([
      "welcome",
      "big-picture",
      "first-event",
      "chaotic-exploration",
      "timeline",
      "finish",
    ]);
    expect(stepById("welcome").check).toBeUndefined();
    expect(stepById("finish").check).toBeUndefined();
    for (const step of TUTORIAL_STEPS) {
      expect(step.title.length).toBeGreaterThan(0);
      expect(step.body.length).toBeGreaterThan(0);
    }
  });

  it("AC-2: each check passes only on its canvas work", () => {
    const doc = new Y.Doc();
    setPhase(doc, "software-design");
    let start = snapshotCanvas(doc);
    expect(isStepComplete(stepById("big-picture"), snapshotCanvas(doc), start)).toBe(false);
    setPhase(doc, "big-picture");
    expect(isStepComplete(stepById("big-picture"), snapshotCanvas(doc), start)).toBe(true);

    start = snapshotCanvas(doc);
    addSticky(doc, { text: "Actor", kind: "actor", x: 0, y: 0 });
    expect(isStepComplete(stepById("first-event"), snapshotCanvas(doc), start)).toBe(false);
    addSticky(doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    expect(isStepComplete(stepById("first-event"), snapshotCanvas(doc), start)).toBe(true);

    start = snapshotCanvas(doc);
    for (let index = 0; index < 3; index += 1) {
      addSticky(doc, { text: `Event ${index}`, kind: "domain-event", x: index, y: 0 });
    }
    expect(isStepComplete(stepById("chaotic-exploration"), snapshotCanvas(doc), start)).toBe(false);
    addSticky(doc, { text: "Event 3", kind: "domain-event", x: 4, y: 0 });
    expect(isStepComplete(stepById("chaotic-exploration"), snapshotCanvas(doc), start)).toBe(true);
  });

  it("AC-3: moves below 50 canvas units do not count", () => {
    const doc = new Y.Doc();
    const event = addSticky(doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    const actor = addSticky(doc, { text: "Customer", kind: "actor", x: 0, y: 0 });
    const start = snapshotCanvas(doc);
    const timeline = stepById("timeline");

    updateSticky(doc, actor.id, { x: 500, y: 0 });
    expect(isStepComplete(timeline, snapshotCanvas(doc), start)).toBe(false);
    updateSticky(doc, event.id, { x: 30, y: 30 });
    expect(isStepComplete(timeline, snapshotCanvas(doc), start)).toBe(false);
    expect(movedSticky(snapshotCanvas(doc), start, "domain-event", 50)).toBe(false);
    updateSticky(doc, event.id, { x: 50, y: 0 });
    expect(isStepComplete(timeline, snapshotCanvas(doc), start)).toBe(true);
  });
});
