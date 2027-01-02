import type * as Y from "yjs";
import { FORMATS, FORMAT_KINDS, FORMAT_LABELS, formatOf, listStickies, type Format, type StickyKind } from "./index";
import { listFrames, listStickyConnectors } from "./boardObjects";
import { eventLinkHolds } from "./denseLayout";
import {
  BIG_PICTURE_GUIDE_STEPS,
  DESIGN_STEPS,
  PROCESS_STEPS,
  WORKSHOP_STEPS,
  readWorkshop,
  type GuideStepId,
  type VoteState,
} from "./workshop";

/**
 * The format guides (ADR-0207). Each workshop format has a short list of steps, a grammar of the
 * kinds it uses, and hints that count what the board still lacks. The app, the board summary, and
 * the MCP server read the same guide, so people and agents follow one method. The text is our own.
 */

/** The events a first wall holds before the guide calls chaotic exploration met (ADR-0207). */
export const GUIDE_FIRST_EVENTS = 10;
/** How far apart two stickies may sit and still pair, in canvas pixels, as the board summary reads it. */
export const GUIDE_NEAR_RADIUS = 400;

/** One step of a format guide. */
export type GuideStep = { id: GuideStepId; name: string; hint: string };

/** A step with its state: met by its board check, ticked by the owner, and done when either holds. */
export type GuideStepState = GuideStep & { met: boolean; ticked: boolean; done: boolean };

export type GuideHintId =
  | "no-pivotal"
  | "events-unvalidated"
  | "hotspots-open"
  | "events-no-command"
  | "commands-no-trigger"
  | "commands-no-read-model"
  | "policies-no-command"
  | "commands-no-aggregate"
  | "events-no-aggregate"
  | "aggregates-no-frame"
  | "aggregates-no-command"
  | "outside-format";

/** One gap in the board data, such as "12 events have no command". */
export type GuideHint = { id: GuideHintId; count: number; text: string };

/** What a guide reads from a board. The app reads a document, and the MCP server reads the REST routes. */
export type GuideInput = {
  stickies: readonly { id: string; kind: StickyKind; x: number; y: number; pivotal?: boolean; validated?: boolean; resolved?: boolean; event?: string }[];
  connectors: readonly { from: string; to: string }[];
  frames: readonly { x: number; y: number; width: number; height: number }[];
  vote: VoteState | null;
  guideDone: readonly string[];
};

export type FormatGuide = {
  format: Format;
  label: string;
  steps: GuideStepState[];
  /** The steps done, met or ticked. */
  done: number;
  /** True once every step is done. */
  complete: boolean;
  /** The gaps with a count above zero, in guide order. */
  hints: GuideHint[];
  /** The stickies of a kind outside the format. A label never counts. */
  outside: number;
  /** The format the guide suggests once every step is done. Null before that, and after Software Design. */
  next: Format | null;
};

const BIG_PICTURE: readonly GuideStep[] = BIG_PICTURE_GUIDE_STEPS.map((id) => {
  const step = WORKSHOP_STEPS.find((candidate) => candidate.id === id);
  return { id, name: step?.name ?? id, hint: step?.hint ?? "" };
});

const STEPS: Readonly<Record<Format, readonly GuideStep[]>> = {
  "big-picture": BIG_PICTURE,
  "process-modelling": PROCESS_STEPS,
  "software-design": DESIGN_STEPS,
};

/** The steps of a format guide, in order. */
export function formatSteps(format: Format): readonly GuideStep[] {
  return STEPS[format];
}

/**
 * The grammar of each format: groups of kinds in reading order, where a group of two reads "or".
 * Big Picture tells a story of events. Process Modelling and Software Design read as one sentence.
 */
export const FORMAT_GRAMMAR: Readonly<Record<Format, readonly (readonly StickyKind[])[]>> = {
  "big-picture": [["actor", "external-system"], ["domain-event"], ["hotspot", "opportunity"]],
  "process-modelling": [["read-model"], ["actor"], ["command"], ["external-system"], ["domain-event"], ["policy"]],
  "software-design": [["actor"], ["command"], ["aggregate"], ["domain-event"], ["policy"]],
};

/** One sentence that reads the grammar of each format. */
export const FORMAT_GRAMMAR_TEXT: Readonly<Record<Format, string>> = {
  "big-picture": "People and systems take part in events along one timeline. Hotspots and opportunities sit by the events they concern.",
  "process-modelling":
    "A person reads a read model and issues a command. A system handles it, and an event follows. A policy reacts with the next command.",
  "software-design":
    "An actor issues a command to an aggregate, which keeps its rules and emits an event. A policy reacts. Frames mark bounded contexts.",
};

/** The grammar of a format as kind ids, such as "actor -> command -> aggregate -> domain-event -> policy". */
export function grammarLine(format: Format): string {
  return FORMAT_GRAMMAR[format].map((group) => group.join(" or ")).join(" -> ");
}

/** Holds when the format offers the kind. A label is board structure, so it fits every format (ADR-0190). */
export function kindInFormat(kind: StickyKind, format: Format): boolean {
  return kind === "label" || FORMAT_KINDS[format].includes(kind);
}

/** The format after this one in method order, or null after Software Design. */
export function nextFormat(format: Format): Format | null {
  return FORMATS[FORMATS.indexOf(format) + 1] ?? null;
}

type GuideSticky = GuideInput["stickies"][number];

/** Finds, for a sticky, whether a sticky of a wanted kind pairs with it: by connector, event link, or distance. */
function pairing(input: GuideInput) {
  const cell = (value: number) => Math.floor(value / GUIDE_NEAR_RADIUS);
  const grid = new Map<string, GuideSticky[]>();
  const byId = new Map<string, GuideSticky>();
  for (const sticky of input.stickies) {
    byId.set(sticky.id, sticky);
    const key = `${cell(sticky.x)}:${cell(sticky.y)}`;
    const list = grid.get(key);
    if (list) list.push(sticky);
    else grid.set(key, [sticky]);
  }
  const joined = new Map<string, GuideSticky[]>();
  const join = (a: GuideSticky | undefined, b: GuideSticky | undefined) => {
    if (!a || !b) return;
    joined.set(a.id, [...(joined.get(a.id) ?? []), b]);
    joined.set(b.id, [...(joined.get(b.id) ?? []), a]);
  };
  for (const connector of input.connectors) join(byId.get(connector.from), byId.get(connector.to));
  // An event link pairs a sticky with its event while it stays in that event's column (ADR-0202).
  for (const sticky of input.stickies) {
    const event = sticky.event === undefined ? undefined : byId.get(sticky.event);
    if (event?.kind === "domain-event" && eventLinkHolds(sticky, event)) join(sticky, event);
  }
  return (sticky: GuideSticky, kinds: readonly StickyKind[]): boolean => {
    if ((joined.get(sticky.id) ?? []).some((other) => kinds.includes(other.kind))) return true;
    const cx = cell(sticky.x);
    const cy = cell(sticky.y);
    for (let dx = -1; dx <= 1; dx += 1) {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (const other of grid.get(`${cx + dx}:${cy + dy}`) ?? []) {
          if (other.id === sticky.id || !kinds.includes(other.kind)) continue;
          if (Math.hypot(other.x - sticky.x, other.y - sticky.y) <= GUIDE_NEAR_RADIUS) return true;
        }
      }
    }
    return false;
  };
}

/** "1 event has" or "12 events have". */
function counted(count: number, one: string, many: string, verbOne: string, verbMany: string): string {
  return `${count} ${count === 1 ? `${one} ${verbOne}` : `${many} ${verbMany}`}`;
}

/** Builds the guide of one format from board data (ADR-0207). It never changes the board. */
export function buildFormatGuide(format: Format, input: GuideInput): FormatGuide {
  const of = (kind: StickyKind) => input.stickies.filter((sticky) => sticky.kind === kind);
  const events = of("domain-event");
  const commands = of("command");
  const policies = of("policy");
  const aggregates = of("aggregate");
  const near = pairing(input);
  const lacking = (list: readonly GuideSticky[], kinds: readonly StickyKind[]) =>
    list.filter((sticky) => !near(sticky, kinds)).length;
  const inFrame = (sticky: GuideSticky) =>
    input.frames.some((frame) => sticky.x >= frame.x && sticky.x <= frame.x + frame.width && sticky.y >= frame.y && sticky.y <= frame.y + frame.height);

  const outside = input.stickies.filter((sticky) => !kindInFormat(sticky.kind, format)).length;
  const pivotal = events.filter((event) => event.pivotal === true).length;
  const unvalidated = events.filter((event) => event.validated !== true).length;
  const openHotspots = of("hotspot").filter((hotspot) => hotspot.resolved !== true).length;

  const hints: GuideHint[] = [];
  const add = (id: GuideHintId, count: number, text: string) => {
    if (count > 0) hints.push({ id, count, text });
  };
  const met = new Map<GuideStepId, boolean>();

  if (format === "big-picture") {
    add("no-pivotal", events.length > 0 && pivotal === 0 ? 1 : 0, "No pivotal event marks a phase yet");
    add("events-unvalidated", unvalidated, counted(unvalidated, "event", "events", "is not validated yet", "are not validated yet"));
    add("hotspots-open", openHotspots, counted(openHotspots, "hotspot", "hotspots", "is still open", "are still open"));
    met.set("chaotic-exploration", events.length >= GUIDE_FIRST_EVENTS);
    met.set("enforce-timeline", pivotal > 0);
    met.set("people-systems", of("actor").length > 0 && of("external-system").length > 0);
    met.set("walk-through", events.length > 0 && unvalidated === 0);
    met.set("problems-opportunities", of("hotspot").length + of("opportunity").length > 0);
    met.set("vote", input.vote === "revealed");
  } else if (format === "process-modelling") {
    const noCommand = lacking(events, ["command"]);
    const noTrigger = lacking(commands, ["actor", "external-system", "policy"]);
    const noReadModel = lacking(commands, ["read-model"]);
    const policyNoCommand = lacking(policies, ["command"]);
    add("events-no-command", noCommand, counted(noCommand, "event", "events", "has no command", "have no command"));
    add("commands-no-trigger", noTrigger, counted(noTrigger, "command", "commands", "has no actor, system, or policy", "have no actor, system, or policy"));
    add("commands-no-read-model", noReadModel, counted(noReadModel, "command", "commands", "has no read model", "have no read model"));
    add("policies-no-command", policyNoCommand, counted(policyNoCommand, "policy", "policies", "leads to no command", "lead to no command"));
    met.set("pm-pick-flow", commands.length > 0);
    met.set("pm-commands", commands.length > 0 && events.length > 0 && noCommand === 0);
    met.set("pm-triggers", commands.length > 0 && noTrigger === 0);
    met.set("pm-read-models", of("read-model").length > 0 && noReadModel === 0);
    met.set("pm-policies", policies.length > 0 && policyNoCommand === 0);
  } else {
    const commandNoAggregate = lacking(commands, ["aggregate"]);
    const eventNoAggregate = lacking(events, ["aggregate"]);
    const aggregateNoFrame = aggregates.filter((aggregate) => !inFrame(aggregate)).length;
    const aggregateNoCommand = lacking(aggregates, ["command"]);
    add("commands-no-aggregate", commandNoAggregate, counted(commandNoAggregate, "command", "commands", "has no aggregate", "have no aggregate"));
    add("events-no-aggregate", eventNoAggregate, counted(eventNoAggregate, "event", "events", "has no aggregate", "have no aggregate"));
    add("aggregates-no-frame", aggregateNoFrame, counted(aggregateNoFrame, "aggregate", "aggregates", "sits in no frame", "sit in no frame"));
    add("aggregates-no-command", aggregateNoCommand, counted(aggregateNoCommand, "aggregate", "aggregates", "takes no command", "take no command"));
    met.set("sd-aggregates", aggregates.length > 0 && commandNoAggregate === 0 && eventNoAggregate === 0);
    met.set("sd-contexts", aggregates.length > 0 && input.frames.length > 0 && aggregateNoFrame === 0);
    met.set("sd-rules", aggregates.length > 0 && aggregateNoCommand === 0);
  }
  add(
    "outside-format",
    outside,
    counted(outside, "sticky", "stickies", `is outside the ${FORMAT_LABELS[format]} kinds`, `are outside the ${FORMAT_LABELS[format]} kinds`),
  );

  const steps = STEPS[format].map((step) => {
    const isMet = met.get(step.id) === true;
    const ticked = input.guideDone.includes(step.id);
    return { ...step, met: isMet, ticked, done: isMet || ticked };
  });
  const done = steps.filter((step) => step.done).length;
  const complete = done === steps.length;
  return {
    format,
    label: FORMAT_LABELS[format],
    steps,
    done,
    complete,
    hints,
    outside,
    next: complete ? nextFormat(format) : null,
  };
}

/** Builds the guide of the document's current format. */
export function formatGuideOf(doc: Y.Doc): FormatGuide {
  const workshop = readWorkshop(doc);
  return buildFormatGuide(formatOf(doc), {
    stickies: listStickies(doc),
    connectors: listStickyConnectors(doc),
    frames: listFrames(doc),
    vote: workshop.vote?.state ?? null,
    guideDone: workshop.guideDone,
  });
}
