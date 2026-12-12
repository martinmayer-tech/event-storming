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
  /** True when the sticky holds a technology note. The snapshot never holds the note (ADR-0039). */
  note: boolean;
};

/** The phase and each sticky id, kind, and position at one moment. */
export type CanvasSnapshot = {
  phase: Phase;
  stickies: SnapshotSticky[];
};

/** A learner action outside the canvas document. It holds a name only, never an email or text (ADR-0040). */
export const TUTORIAL_EVENTS = ["invite-sent", "history-opened", "chat-sent"] as const;
export type TutorialEvent = (typeof TUTORIAL_EVENTS)[number];

/** True for a known tutorial event name. */
export function isTutorialEvent(value: unknown): value is TutorialEvent {
  return (TUTORIAL_EVENTS as readonly unknown[]).includes(value);
}

/** What a check reads beside the snapshots (ADR-0040). */
export type TutorialActivity = {
  /** The persons in the last presence push. Agents do not count. */
  people: number;
  /** The tutorial events since the step began, oldest first. */
  events: readonly TutorialEvent[];
  /** True once a nearby browser reported that it receives the learner's audio on this page (ADR-0043). */
  heard: boolean;
};

/** The activity of a page with no presence and no events. */
export const NO_ACTIVITY: TutorialActivity = Object.freeze({ people: 0, events: Object.freeze([]), heard: false });

/** Decides from the snapshots and the activity whether a step is complete. */
export type StepCheck = (
  current: CanvasSnapshot,
  start: CanvasSnapshot,
  activity: TutorialActivity,
) => boolean;

/** The session part a step belongs to (ADR-0039). */
export type TutorialSection =
  | "Big Picture"
  | "Process Modelling"
  | "Software Design"
  | "Technology"
  | "Collaboration"
  | "Proximity"
  | "Wrap-up";

/** One unit of the tutorial. A step with no check needs Next only. */
export type TutorialStep = {
  id: string;
  section: TutorialSection;
  title: string;
  body: string;
  check?: StepCheck;
};

/** Takes a canvas snapshot with no sticky text. */
export function snapshotCanvas(doc: Y.Doc): CanvasSnapshot {
  return {
    phase: phaseOf(doc),
    stickies: listStickies(doc).map(({ id, kind, x, y, note }) => ({
      id,
      kind,
      x,
      y,
      note: note !== undefined && note !== "",
    })),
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

/** Counts the stickies of a kind in both snapshots that moved at least the distance. */
export function movedStickies(
  current: CanvasSnapshot,
  start: CanvasSnapshot,
  kind: StickyKind,
  distance: number,
): number {
  const before = new Map(start.stickies.map((sticky) => [sticky.id, sticky]));
  return current.stickies.filter((sticky) => {
    const earlier = before.get(sticky.id);
    if (sticky.kind !== kind || !earlier) {
      return false;
    }
    return Math.hypot(sticky.x - earlier.x, sticky.y - earlier.y) >= distance;
  }).length;
}

/** True when a sticky of the kind in both snapshots moved at least the distance. */
export function movedSticky(
  current: CanvasSnapshot,
  start: CanvasSnapshot,
  kind: StickyKind,
  distance: number,
): boolean {
  return movedStickies(current, start, kind, distance) > 0;
}

/** Counts the stickies with a note that had none, or did not exist, at the start. */
export function notedStickies(current: CanvasSnapshot, start: CanvasSnapshot): number {
  const notedBefore = new Set(start.stickies.filter((sticky) => sticky.note).map((sticky) => sticky.id));
  return current.stickies.filter((sticky) => sticky.note && !notedBefore.has(sticky.id)).length;
}

/** Runs the step check. A step with no check is never complete on its own. */
export function isStepComplete(
  step: TutorialStep,
  current: CanvasSnapshot,
  start: CanvasSnapshot,
  activity: TutorialActivity = NO_ACTIVITY,
): boolean {
  return step.check ? step.check(current, start, activity) : false;
}

/** The canvas units a domain event must move for the timeline step. */
export const TIMELINE_MOVE_DISTANCE = 50;

const GROUP_NOTE = "Work by anyone on this canvas counts, so a group can do the steps together.";

/** The tutorial steps in order (REQ-002). Later rows add sections (ADR-0037). */
export const TUTORIAL_STEPS: readonly TutorialStep[] = [
  {
    id: "welcome",
    section: "Big Picture",
    title: "Welcome to EventStorming",
    body:
      "EventStorming maps how a business process works with sticky notes on a shared board. " +
      "A Big Picture session starts with chaotic exploration. Everyone adds the events they know, with no discussion yet. " +
      "This tutorial runs on this canvas, so each step is real work.",
  },
  {
    id: "big-picture",
    section: "Big Picture",
    title: "Choose the Big Picture phase",
    body:
      "Set the Phase control to Big Picture. The sticky palette then offers the Big Picture kinds. " +
      GROUP_NOTE,
    check: (current) => current.phase === "big-picture",
  },
  {
    id: "first-event",
    section: "Big Picture",
    title: "Add your first domain event",
    body:
      "A domain event is something that happened in the business, written in the past tense, such as \"Order placed\". " +
      "Choose the Domain event kind, type the event, and add the sticky. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "domain-event") >= 1,
  },
  {
    id: "chaotic-exploration",
    section: "Big Picture",
    title: "Explore without discussion",
    body:
      "Add four more domain events. Do not sort or debate them yet. Duplicates are fine at this stage. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "domain-event") >= 4,
  },
  {
    id: "timeline",
    section: "Big Picture",
    title: "Start the timeline",
    body:
      "Move a domain event to start a timeline that runs from left to right. " +
      "Drag it on the canvas, or use its Move button and the arrow keys. " +
      GROUP_NOTE,
    check: (current, start) =>
      movedSticky(current, start, "domain-event", TIMELINE_MOVE_DISTANCE),
  },
  {
    id: "arrange-timeline",
    section: "Big Picture",
    title: "Enforce the timeline",
    body:
      "Put the domain events in order from left to right, as they happen in time. " +
      "Move at least two more domain events into place. Parallel flows can run in rows. " +
      GROUP_NOTE,
    check: (current, start) =>
      movedStickies(current, start, "domain-event", TIMELINE_MOVE_DISTANCE) >= 2,
  },
  {
    id: "people-and-systems",
    section: "Big Picture",
    title: "Add people and systems",
    body:
      "Add an actor for a person who takes part, such as \"Customer\". " +
      "Add an external system the process depends on, such as \"Payment provider\". " +
      GROUP_NOTE,
    check: (current, start) =>
      newStickiesOfKind(current, start, "actor") >= 1 &&
      newStickiesOfKind(current, start, "external-system") >= 1,
  },
  {
    id: "hotspots",
    section: "Big Picture",
    title: "Mark hotspots",
    body:
      "Add a hotspot where the group finds a problem, a question, or a disagreement. " +
      "Walk the timeline aloud, or tell it backwards from the end, to find them. " +
      "The Pain points panel lists every hotspot. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "hotspot") >= 1,
  },
  {
    id: "process-modelling",
    section: "Process Modelling",
    title: "Move to Process Modelling",
    body:
      "Process Modelling explains how each event happens. Set the Phase control to Process Modelling. " +
      "The palette then offers commands, policies, and read models. " +
      GROUP_NOTE,
    check: (current) => current.phase === "process-modelling",
  },
  {
    id: "commands",
    section: "Process Modelling",
    title: "Add a command",
    body:
      "A command is a decision or an action that causes an event, such as \"Place order\". " +
      "Add a command before the event it causes. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "command") >= 1,
  },
  {
    id: "policies",
    section: "Process Modelling",
    title: "Add a policy",
    body:
      "A policy reacts to an event with a command: \"Whenever an order is placed, take payment\". " +
      "Add a policy between an event and the command it triggers. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "policy") >= 1,
  },
  {
    id: "read-models",
    section: "Process Modelling",
    title: "Add a read model",
    body:
      "A read model is the information a person needs to make a decision, such as \"Basket summary\". " +
      "Add a read model next to the command it supports. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "read-model") >= 1,
  },
  {
    id: "software-design",
    section: "Software Design",
    title: "Move to Software Design",
    body:
      "Software Design groups behaviour into aggregates. Set the Phase control to Software Design. " +
      "The palette then offers every sticky kind. " +
      GROUP_NOTE,
    check: (current) => current.phase === "software-design",
  },
  {
    id: "aggregates",
    section: "Software Design",
    title: "Add an aggregate",
    body:
      "An aggregate holds the rules that accept or refuse a command, such as \"Order\". " +
      "Add an aggregate between a command and the events it produces. " +
      GROUP_NOTE,
    check: (current, start) => newStickiesOfKind(current, start, "aggregate") >= 1,
  },
  {
    id: "technology-notes",
    section: "Technology",
    title: "Record the technology",
    body:
      "A technology note records how a part works, such as \"PostgreSQL 16\" or \"REST call to the bank\". " +
      "Select Edit on a sticky, fill in the Technology note field, and save. " +
      GROUP_NOTE,
    check: (current, start) => notedStickies(current, start) >= 1,
  },
  {
    id: "collaboration",
    section: "Collaboration",
    title: "Work together",
    body:
      "EventStorming works best with everyone who knows the process in one session. " +
      "Every change on this canvas reaches each person on it at once. " +
      "The next steps share the canvas, show who is here, and read who changed what.",
  },
  {
    id: "share-canvas",
    section: "Collaboration",
    title: "Share the canvas",
    body:
      "Open Share, type the email of a person, choose a role, and select Invite. " +
      "An editor can change stickies, and a viewer can only look. " +
      "Only the owner of the canvas can invite. If someone else owns it, skip this step.",
    check: (_current, _start, activity) => activity.events.includes("invite-sent"),
  },
  {
    id: "presence",
    section: "Collaboration",
    title: "See who is here",
    body:
      "Ask the person you invited to open this canvas. The list of people in the header shows each person on the canvas. " +
      "To try it alone, sign in as another person in a private browser window.",
    check: (_current, _start, activity) => activity.people >= 2,
  },
  {
    id: "history",
    section: "Collaboration",
    title: "Read the history",
    body:
      "Open History. It lists each change with the person who made it and when, newest first. " +
      "Use it to catch up after a break or to find who added a sticky.",
    check: (_current, _start, activity) => activity.events.includes("history-opened"),
  },
  {
    id: "proximity",
    section: "Proximity",
    title: "Talk to the people nearby",
    body:
      "A large canvas can hold several small groups at once. Chat and voice reach only the people near you. " +
      "Two people are near when the centres of their views lie within 1,000 canvas units. " +
      "Pan towards a group to join its conversation.",
  },
  {
    id: "chat-nearby",
    section: "Proximity",
    title: "Send a chat message",
    body:
      "Open Chat, type a message, and send it. " +
      "People whose view is near the centre of yours see it. People far away do not.",
    check: (_current, _start, activity) => activity.events.includes("chat-sent"),
  },
  {
    id: "voice-nearby",
    section: "Proximity",
    title: "Join voice",
    body:
      "Open Voice and select Join voice. Your browser asks for the microphone. " +
      "Ask a second person to join voice with their view near yours, and keep Mute off. " +
      "The step completes once their browser receives your voice. Select Leave voice when you finish. " +
      "If you are alone, select Skip step.",
    check: (_current, _start, activity) => activity.heard,
  },
  {
    id: "finish",
    section: "Wrap-up",
    title: "Session complete",
    body:
      "The canvas now maps the process from events to aggregates, with its people, systems, hotspots, and technology. " +
      "You can share it, see who is here, read its history, and chat or talk with the people near you.",
  },
];
