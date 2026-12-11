import {
  listStickies,
  phaseOf,
  type Phase,
  type StickyKind,
} from "@event-storming/board-model";
import type * as Y from "yjs";

/** One sticky in a canvas snapshot. It holds no text (ADR-0038). */
export type SnapshotSticky = {
  id: string;
  kind: StickyKind;
  x: number;
  y: number;
};

/** The phase and each sticky id, kind, and position at one moment. */
export type CanvasSnapshot = {
  phase: Phase;
  stickies: SnapshotSticky[];
};

/** Decides from the current snapshot and the start snapshot whether a step is complete. */
export type StepCheck = (current: CanvasSnapshot, start: CanvasSnapshot) => boolean;

/** One unit of the tutorial. A step with no check needs Next only. */
export type TutorialStep = {
  id: string;
  title: string;
  body: string;
  check?: StepCheck;
};

/** Takes a canvas snapshot with no sticky text. */
export function snapshotCanvas(doc: Y.Doc): CanvasSnapshot {
  return {
    phase: phaseOf(doc),
    stickies: listStickies(doc).map(({ id, kind, x, y }) => ({ id, kind, x, y })),
  };
}

/** Counts the stickies of a kind whose id is absent from the start snapshot. */
export function newStickiesOfKind(
  current: CanvasSnapshot,
  start: CanvasSnapshot,
  kind: StickyKind,
): number {
  const known = new Set(start.stickies.map((sticky) => sticky.id));
  return current.stickies.filter((sticky) => sticky.kind === kind && !known.has(sticky.id)).length;
}

/** True when a sticky of the kind in both snapshots moved at least the distance. */
export function movedSticky(
  current: CanvasSnapshot,
  start: CanvasSnapshot,
  kind: StickyKind,
  distance: number,
): boolean {
  const before = new Map(start.stickies.map((sticky) => [sticky.id, sticky]));
  return current.stickies.some((sticky) => {
    const earlier = before.get(sticky.id);
    if (sticky.kind !== kind || !earlier) {
      return false;
    }
    return Math.hypot(sticky.x - earlier.x, sticky.y - earlier.y) >= distance;
  });
}

/** Runs the step check. A step with no check is never complete on its own. */
export function isStepComplete(
  step: TutorialStep,
  current: CanvasSnapshot,
  start: CanvasSnapshot,
): boolean {
  return step.check ? step.check(current, start) : false;
}

/** The canvas units a domain event must move for the timeline step. */
export const TIMELINE_MOVE_DISTANCE = 50;

const GROUP_NOTE = "Work by anyone on this canvas counts, so a group can do the steps together.";

/** The tutorial steps in order (REQ-002). Later rows add sections (ADR-0037). */
export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: "welcome",
    title: "Welcome to EventStorming",
    body:
      "EventStorming maps how a business process works with sticky notes on a shared board. " +
      "A Big Picture session starts with chaotic exploration. Everyone adds the events they know, with no discussion yet. " +
      "This tutorial runs on this canvas, so each step is real work.",
  },
  {
    id: "big-picture",
    title: "Choose the Big Picture phase",
    body:
      "Set the Phase control to Big Picture. The sticky palette then offers the Big Picture kinds. " +
      GROUP_NOTE,
    check: (current) => current.phase === "big-picture",
  },
  {
    id: "first-event",
    title: "Add your first domain event",
    body:
      "A domain event is something that happened in the business, written in the past tense, such as \"Order placed\". " +
      "Choose the Domain event kind, type the event, and add the sticky. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "domain-event") >= 1,
  },
  {
    id: "chaotic-exploration",
    title: "Explore without discussion",
    body:
      "Add four more domain events. Do not sort or debate them yet. Duplicates are fine at this stage. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "domain-event") >= 4,
  },
  {
    id: "timeline",
    title: "Start the timeline",
    body:
      "Move a domain event to start a timeline that runs from left to right. " +
      "Drag it on the canvas, or use its Move button and the arrow keys. " +
      GROUP_NOTE,
    check: (current, start) =>
      movedSticky(current, start, "domain-event", TIMELINE_MOVE_DISTANCE),
  },
  {
    id: "finish",
    title: "Chaotic exploration done",
    body:
      "The canvas now holds the first domain events of the process. " +
      "Later sections enforce the timeline, mark hotspots, and add people and systems. " +
      "They also cover sharing, presence, history, and proximity chat and voice.",
  },
];
