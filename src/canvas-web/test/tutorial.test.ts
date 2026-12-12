import { addSticky, deleteSticky, setPhase, updateSticky } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  TUTORIAL_STEPS,
  isStepComplete,
  movedStickies,
  movedSticky,
  notedStickies,
  newStickiesOfKind,
  snapshotCanvas,
  NO_ACTIVITY,
  type CanvasSnapshot,
  type TutorialActivity,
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
      note: false,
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
        { id: event.id, kind: "domain-event", x: 10, y: 20, note: false },
        { id: actor.id, kind: "actor", x: 30, y: 40, note: false },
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
      "arrange-timeline",
      "people-and-systems",
      "hotspots",
      "process-modelling",
      "commands",
      "policies",
      "read-models",
      "software-design",
      "aggregates",
      "technology-notes",
      "collaboration",
      "share-canvas",
      "presence",
      "history",
      "proximity",
      "chat-nearby",
      "voice-nearby",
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

describe("0000027 req-001-big-picture-steps: arrange, people and systems, hotspots", () => {
  it("AC-1: arranging needs two domain events moved at least 50 units", () => {
    const doc = new Y.Doc();
    const events = [0, 1, 2].map((index) =>
      addSticky(doc, { text: `Event ${index}`, kind: "domain-event", x: index * 300, y: 0 }),
    );
    const start = snapshotCanvas(doc);
    const arrange = stepById("arrange-timeline");

    updateSticky(doc, events[0]!.id, { x: 60, y: 0 });
    expect(movedStickies(snapshotCanvas(doc), start, "domain-event", 50)).toBe(1);
    expect(isStepComplete(arrange, snapshotCanvas(doc), start)).toBe(false);
    updateSticky(doc, events[1]!.id, { x: 350, y: 0 });
    expect(isStepComplete(arrange, snapshotCanvas(doc), start)).toBe(true);
  });

  it("AC-2: people and systems need a new actor and a new external system", () => {
    const doc = new Y.Doc();
    const start = snapshotCanvas(doc);
    const step = stepById("people-and-systems");

    addSticky(doc, { text: "Customer", kind: "actor", x: 0, y: 0 });
    expect(isStepComplete(step, snapshotCanvas(doc), start)).toBe(false);
    addSticky(doc, { text: "Payment provider", kind: "external-system", x: 0, y: 0 });
    expect(isStepComplete(step, snapshotCanvas(doc), start)).toBe(true);
  });

  it("the hotspot step needs a new hotspot", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Old question", kind: "hotspot", x: 0, y: 0 });
    const start = snapshotCanvas(doc);
    const step = stepById("hotspots");
    expect(isStepComplete(step, snapshotCanvas(doc), start)).toBe(false);
    addSticky(doc, { text: "Who approves refunds?", kind: "hotspot", x: 0, y: 0 });
    expect(isStepComplete(step, snapshotCanvas(doc), start)).toBe(true);
  });
});

describe("0000027 req-002-process-design-steps: later phases with sections", () => {
  it("AC-1: every step names its section", () => {
    expect(TUTORIAL_STEPS.map((step) => [step.id, step.section])).toEqual([
      ["welcome", "Big Picture"],
      ["big-picture", "Big Picture"],
      ["first-event", "Big Picture"],
      ["chaotic-exploration", "Big Picture"],
      ["timeline", "Big Picture"],
      ["arrange-timeline", "Big Picture"],
      ["people-and-systems", "Big Picture"],
      ["hotspots", "Big Picture"],
      ["process-modelling", "Process Modelling"],
      ["commands", "Process Modelling"],
      ["policies", "Process Modelling"],
      ["read-models", "Process Modelling"],
      ["software-design", "Software Design"],
      ["aggregates", "Software Design"],
      ["technology-notes", "Technology"],
      ["collaboration", "Collaboration"],
      ["share-canvas", "Collaboration"],
      ["presence", "Collaboration"],
      ["history", "Collaboration"],
      ["proximity", "Proximity"],
      ["chat-nearby", "Proximity"],
      ["voice-nearby", "Proximity"],
      ["finish", "Wrap-up"],
    ]);
  });

  it("AC-2: each kind step passes only on its own kind", () => {
    const cases = [
      ["commands", "command"],
      ["policies", "policy"],
      ["read-models", "read-model"],
      ["aggregates", "aggregate"],
    ] as const;
    for (const [id, kind] of cases) {
      const doc = new Y.Doc();
      const start = snapshotCanvas(doc);
      const other = kind === "command" ? "policy" : "command";
      addSticky(doc, { text: "Other", kind: other, x: 0, y: 0 });
      expect(isStepComplete(stepById(id), snapshotCanvas(doc), start)).toBe(false);
      addSticky(doc, { text: "Mine", kind, x: 0, y: 0 });
      expect(isStepComplete(stepById(id), snapshotCanvas(doc), start)).toBe(true);
    }
  });

  it("AC-3: phase steps read the canvas phase", () => {
    const doc = new Y.Doc();
    const start = snapshotCanvas(doc);
    expect(isStepComplete(stepById("process-modelling"), snapshotCanvas(doc), start)).toBe(false);
    setPhase(doc, "process-modelling");
    expect(isStepComplete(stepById("process-modelling"), snapshotCanvas(doc), start)).toBe(true);
    expect(isStepComplete(stepById("software-design"), snapshotCanvas(doc), start)).toBe(false);
    setPhase(doc, "software-design");
    expect(isStepComplete(stepById("software-design"), snapshotCanvas(doc), start)).toBe(true);
  });
});

describe("0000027 req-003-technology-note-step: the note flag", () => {
  it("AC-1: the snapshot flags a note and holds no note text", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, {
      text: "Order placed",
      kind: "domain-event",
      x: 0,
      y: 0,
      note: "PostgreSQL 16 secret",
    });
    const snapshot = snapshotCanvas(doc);
    expect(snapshot.stickies).toEqual([{ id: sticky.id, kind: "domain-event", x: 0, y: 0, note: true }]);
    expect(JSON.stringify(snapshot)).not.toContain("secret");
  });

  it("AC-2: a sticky that gains a note completes the step", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Noted", kind: "domain-event", x: 0, y: 0, note: "Kafka" });
    const plain = addSticky(doc, { text: "Plain", kind: "command", x: 0, y: 0 });
    const start = snapshotCanvas(doc);
    const step = stepById("technology-notes");

    expect(notedStickies(snapshotCanvas(doc), start)).toBe(0);
    expect(isStepComplete(step, snapshotCanvas(doc), start)).toBe(false);
    updateSticky(doc, plain.id, { note: "REST over HTTPS" });
    expect(isStepComplete(step, snapshotCanvas(doc), start)).toBe(true);
  });
});

describe("0000028 req-001-collaboration-section: the activity input", () => {
  it("AC-1: four Collaboration steps sit before the finish", () => {
    const ids = TUTORIAL_STEPS.map((step) => step.id);
    expect(ids.slice(-8, -3)).toEqual(["collaboration", "share-canvas", "presence", "history", "proximity"]);
    expect(stepById("collaboration").check).toBeUndefined();
    for (const id of ["share-canvas", "presence", "history"]) {
      expect(stepById(id).section).toBe("Collaboration");
      expect(stepById(id).check).toBeDefined();
    }
  });

  it("AC-3: a check with no activity reads no events and no people", () => {
    const doc = new Y.Doc();
    const start = snapshotCanvas(doc);
    expect(NO_ACTIVITY).toEqual({ people: 0, events: [], heard: false });
    for (const id of ["share-canvas", "presence", "history"]) {
      expect(isStepComplete(stepById(id), snapshotCanvas(doc), start)).toBe(false);
    }
  });
});

describe("0000028 collaboration step checks", () => {
  const doc = new Y.Doc();
  const snapshot = snapshotCanvas(doc);
  const check = (id: string, activity: TutorialActivity) =>
    isStepComplete(stepById(id), snapshot, snapshot, activity);

  it("req-002-share-step AC-1: a sent invite completes the share step", () => {
    expect(check("share-canvas", { people: 1, events: [], heard: false })).toBe(false);
    expect(check("share-canvas", { people: 1, events: ["history-opened"], heard: false })).toBe(false);
    expect(check("share-canvas", { people: 1, events: ["invite-sent"], heard: false })).toBe(true);
  });

  it("req-003-presence-step AC-1 and AC-2: two persons complete the presence step", () => {
    expect(check("presence", { people: 1, events: [], heard: false })).toBe(false);
    expect(check("presence", { people: 2, events: [], heard: false })).toBe(true);
  });

  it("req-004-history-step AC-1: opening History completes the history step", () => {
    expect(check("history", { people: 1, events: ["invite-sent"], heard: false })).toBe(false);
    expect(check("history", { people: 1, events: ["history-opened"], heard: false })).toBe(true);
  });
});

describe("0000029 proximity steps", () => {
  const doc = new Y.Doc();
  const snapshot = snapshotCanvas(doc);
  const check = (id: string, activity: TutorialActivity) =>
    isStepComplete(stepById(id), snapshot, snapshot, activity);

  it("req-001-proximity-section AC-1: three Proximity steps sit before the finish", () => {
    const ids = TUTORIAL_STEPS.map((step) => step.id);
    expect(ids.slice(-4)).toEqual(["proximity", "chat-nearby", "voice-nearby", "finish"]);
    expect(TUTORIAL_STEPS).toHaveLength(23);
    expect(stepById("proximity").check).toBeUndefined();
    expect(stepById("proximity").body).toContain("1,000 canvas units");
  });

  it("req-001-proximity-section AC-2: the finish names no later section", () => {
    expect(stepById("finish").body).not.toMatch(/later section/i);
  });

  it("req-002-chat-step AC-1: a sent message completes the chat step", () => {
    expect(check("chat-nearby", { people: 2, events: ["invite-sent", "history-opened"], heard: false })).toBe(false);
    expect(check("chat-nearby", { people: 1, events: ["chat-sent"], heard: false })).toBe(true);
  });

});

describe("0000030 req-002-voice-step-check: the voice step needs a listener", () => {
  const doc = new Y.Doc();
  const snapshot = snapshotCanvas(doc);
  const check = (activity: TutorialActivity) => isStepComplete(stepById("voice-nearby"), snapshot, snapshot, activity);

  it("AC-1: joining voice alone does not complete the step", () => {
    expect(check({ people: 2, events: ["chat-sent", "invite-sent", "history-opened"], heard: false })).toBe(false);
    expect(check(NO_ACTIVITY)).toBe(false);
  });

  it("AC-2: a listener completes the step", () => {
    expect(check({ people: 2, events: [], heard: true })).toBe(true);
  });

  it("AC-1: the step text asks for a second person near with Mute off", () => {
    const { body } = stepById("voice-nearby");
    expect(body).toMatch(/second person/);
    expect(body).toContain("Mute");
    expect(body).toContain("Skip step");
  });
});
