import * as Y from "yjs";
import { listStickies, stickiesOf, type StickyKind } from "./index";

/**
 * The state a facilitator needs to run a Big Picture workshop (ADR-0191). The workshop root holds
 * the step, the timer, the hotspot hold, the narrator, and the vote. Ballots, interest pins, and
 * display names each live in a root keyed by the subject of a person or agent.
 */

/** The root of the facilitator state. Only an owner changes it. */
export const WORKSHOP_ROOT = "workshop";
/** The root of the ballots: one list of sticky ids per subject. */
export const VOTES_ROOT = "votes";
/** The root of the interest pins: one list of sticky ids per subject. */
export const PINS_ROOT = "pins";
/** The root of the display names that the server verified: one name per subject. */
export const PEOPLE_ROOT = "people";
/** The root of the emoji reactions: one map of sticky ids to reaction ids per subject (ADR-0206). */
export const REACTIONS_ROOT = "reactions";

/** The roots of ADR-0191 and the reactions root of ADR-0206, in the order the update check reads them. */
export const WORKSHOP_ROOTS = [WORKSHOP_ROOT, VOTES_ROOT, PINS_ROOT, PEOPLE_ROOT, REACTIONS_ROOT] as const;

/** The Big Picture steps in workshop order, each with a hint in our own words. */
export const WORKSHOP_STEPS = [
  { id: "kick-off", name: "Kick-off", hint: "Introduce the people and the goal, then warn that the next part gets busy." },
  { id: "chaotic-exploration", name: "Chaotic exploration", hint: "Everyone adds orange past-tense events at once, in rough time order." },
  { id: "enforce-timeline", name: "Enforce the timeline", hint: "Sort the events into one line. Mark pivotal events and add lanes where flows run side by side." },
  { id: "people-systems", name: "People and systems", hint: "Add the people who act and the outside systems the flow depends on." },
  { id: "walk-through", name: "Walk-through", hint: "A narrator tells the story along the line. Tick each event the group agrees on." },
  { id: "reverse-narrative", name: "Reverse narrative", hint: "Start from the end and ask what had to happen first. Add what is missing." },
  { id: "problems-opportunities", name: "Problems and opportunities", hint: "Everyone adds hotspots for problems and green stickies for opportunities." },
  { id: "vote", name: "Vote", hint: "Each person casts their votes on the problems and opportunities that matter most." },
  { id: "wrap-up", name: "Wrap-up", hint: "Look at the ranked results, agree the next step, and ask what is missing." },
] as const;

export type WorkshopStep = (typeof WORKSHOP_STEPS)[number]["id"];

/**
 * The workshop steps that the Big Picture guide lists, since board data can check each one (ADR-0207).
 * Kick-off, the reverse narrative, and the wrap-up leave no mark on the board, so the guide leaves them out.
 */
export const BIG_PICTURE_GUIDE_STEPS = [
  "chaotic-exploration",
  "enforce-timeline",
  "people-systems",
  "walk-through",
  "problems-opportunities",
  "vote",
] as const satisfies readonly WorkshopStep[];

/** The Process Modelling guide's steps, each with a hint in our own words (ADR-0207). */
export const PROCESS_STEPS = [
  { id: "pm-pick-flow", name: "Pick a flow", hint: "Choose one flow, such as the span between two pivotal events, and start it with its first command." },
  { id: "pm-commands", name: "Command before each event", hint: "Put the blue command that causes each event just before it." },
  { id: "pm-triggers", name: "Who or what acts", hint: "Put the actor, system, or policy that issues each command beside it." },
  { id: "pm-read-models", name: "Read models", hint: "Add the read model a person reads before they issue each command." },
  { id: "pm-policies", name: "Policies", hint: "Add the policy that reacts to an event, then the command it leads to." },
] as const;

/** The Software Design guide's steps, each with a hint in our own words (ADR-0207). */
export const DESIGN_STEPS = [
  { id: "sd-aggregates", name: "Find aggregates", hint: "Group the commands and events around the aggregate that takes them." },
  { id: "sd-contexts", name: "Bounded contexts", hint: "Draw a frame around each bounded context and name it." },
  { id: "sd-rules", name: "Aggregate rules", hint: "Check that each aggregate takes a command and keeps its rules. Mark doubts as hotspots." },
] as const;

/** Every step id of the three format guides, in format order (ADR-0207). */
export const GUIDE_STEP_IDS = [
  ...BIG_PICTURE_GUIDE_STEPS,
  ...PROCESS_STEPS.map((step) => step.id),
  ...DESIGN_STEPS.map((step) => step.id),
] as const;

export type GuideStepId = (typeof BIG_PICTURE_GUIDE_STEPS)[number] | (typeof PROCESS_STEPS)[number]["id"] | (typeof DESIGN_STEPS)[number]["id"];

/** Holds for the id of a step in one of the format guides. */
export function isGuideStepId(value: unknown): value is GuideStepId {
  return (GUIDE_STEP_IDS as readonly unknown[]).includes(value);
}

/** Holds for a list of distinct guide step ids, as the guideDone workshop key stores them (ADR-0207). */
export function isGuideDoneList(value: unknown): value is GuideStepId[] {
  return (
    Array.isArray(value) &&
    value.length <= GUIDE_STEP_IDS.length &&
    value.every(isGuideStepId) &&
    new Set(value).size === value.length
  );
}

/** The step from which anyone may add hotspots when the facilitator holds them back. */
export const PROBLEMS_STEP: WorkshopStep = "problems-opportunities";

/** The votes each person gets when the facilitator names no number, as the book suggests. */
export const DEFAULT_VOTES_EACH = 2;
/** The most votes a facilitator may give each person. */
export const MAX_VOTES_EACH = 10;
/** The most stickies one person may pin. */
export const MAX_PINS_EACH = 100;
/** The longest timer, two hours, in seconds. */
export const MAX_TIMER_SECONDS = 7200;
/** The longest subject a ballot, pin list, person, author, or narrator may name. */
export const MAX_SUBJECT_LENGTH = 200;
/** The most entries each of the votes, pins, and people roots may hold. */
export const MAX_CANVAS_PEOPLE = 1000;

export type VoteState = "open" | "revealed";

export type WorkshopState = {
  step: WorkshopStep | null;
  timer: { endsAt: number; seconds: number } | null;
  holdHotspots: boolean;
  narrator: string | null;
  vote: { state: VoteState; votesEach: number } | null;
  /** True once the owner ticked that someone asked "what is missing?" (ADR-0193). */
  askedMissing: boolean;
  /** True while the owner hides the reactions during an open vote (ADR-0206). */
  hideReactions: boolean;
  /** The guide steps the owner ticked done, in the order they ticked them (ADR-0207). */
  guideDone: GuideStepId[];
};

/** One ranked row of a vote. */
export type VoteResult = { id: string; kind: StickyKind; text: string; votes: number };

/** The walk-through counts: events and how many the group validated, and hotspots open or resolved. */
export type WorkshopProgress = { events: number; validated: number; hotspots: number; resolved: number; open: number };

/** The kinds a person may vote on: problems and opportunities, as the book pairs them. */
export const VOTABLE_KINDS: readonly StickyKind[] = ["hotspot", "opportunity"];

/** Control, separator, and bidi characters, which can hide or reorder text. */
const SUBJECT_FORBIDDEN = /[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u;

/** Holds for a subject: 1 to 200 characters with no control, separator, or bidi character. */
export function isSubject(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length >= 1 &&
    value.length <= MAX_SUBJECT_LENGTH &&
    !SUBJECT_FORBIDDEN.test(value)
  );
}

export function isWorkshopStep(value: unknown): value is WorkshopStep {
  return WORKSHOP_STEPS.some((step) => step.id === value);
}

/** Holds for a whole number from 1 to MAX_VOTES_EACH. */
export function isVotesEach(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_VOTES_EACH;
}

/** Holds for a whole number of seconds from 1 to MAX_TIMER_SECONDS. */
export function isTimerSeconds(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_TIMER_SECONDS;
}

function workshopOf(doc: Y.Doc): Y.Map<unknown> {
  return doc.getMap<unknown>(WORKSHOP_ROOT);
}

function listRoot(doc: Y.Doc, name: string): Y.Map<unknown> {
  return doc.getMap<unknown>(name);
}

/** Reads the facilitator state. A missing root reads as an empty state. Never creates the root. */
export function readWorkshop(doc: Y.Doc): WorkshopState {
  const state: WorkshopState = {
    step: null,
    timer: null,
    holdHotspots: false,
    narrator: null,
    vote: null,
    askedMissing: false,
    hideReactions: false,
    guideDone: [],
  };
  if (!doc.share.has(WORKSHOP_ROOT)) return state;
  const root = workshopOf(doc);
  const step = root.get("step");
  if (isWorkshopStep(step)) state.step = step;
  const endsAt = root.get("timerEndsAt");
  const seconds = root.get("timerSeconds");
  if (typeof endsAt === "number" && Number.isFinite(endsAt) && isTimerSeconds(seconds)) {
    state.timer = { endsAt, seconds };
  }
  state.holdHotspots = root.get("holdHotspots") === true;
  state.askedMissing = root.get("askedMissing") === true;
  state.hideReactions = root.get("hideReactions") === true;
  const guideDone = root.get("guideDone");
  if (isGuideDoneList(guideDone)) state.guideDone = [...guideDone];
  const narrator = root.get("narrator");
  if (isSubject(narrator)) state.narrator = narrator;
  const voteState = root.get("voteState");
  if (voteState === "open" || voteState === "revealed") {
    const votesEach = root.get("votesEach");
    state.vote = { state: voteState, votesEach: isVotesEach(votesEach) ? votesEach : DEFAULT_VOTES_EACH };
  }
  return state;
}

/** Holds while the facilitator holds hotspots back and the workshop has not reached the problems step. */
export function hotspotsHeld(state: WorkshopState): boolean {
  if (!state.holdHotspots) return false;
  const problems = WORKSHOP_STEPS.findIndex((step) => step.id === PROBLEMS_STEP);
  const current = state.step === null ? -1 : WORKSHOP_STEPS.findIndex((step) => step.id === state.step);
  return current < problems;
}

/** Sets or deletes each given key in one transaction, writing only what differs. */
function writeWorkshop(doc: Y.Doc, values: Record<string, unknown>): void {
  const root = workshopOf(doc);
  const changed = Object.entries(values).filter(([key, value]) =>
    value === undefined ? root.has(key) : root.get(key) !== value,
  );
  if (changed.length === 0) return;
  doc.transact(() => {
    for (const [key, value] of changed) {
      if (value === undefined) root.delete(key);
      else root.set(key, value);
    }
  });
}

/** Moves the workshop to a step, or clears it with null. Throws a RangeError for an unknown step. */
export function setStep(doc: Y.Doc, step: WorkshopStep | null): void {
  if (step !== null && !isWorkshopStep(step)) throw new RangeError("Step is not one of WORKSHOP_STEPS");
  writeWorkshop(doc, { step: step ?? undefined });
}

/** Starts a timer of `seconds` from `now`, in epoch milliseconds. */
export function startTimer(doc: Y.Doc, seconds: number, now: number = Date.now()): void {
  if (!isTimerSeconds(seconds)) throw new RangeError(`Timer is not 1 to ${MAX_TIMER_SECONDS} seconds`);
  writeWorkshop(doc, { timerEndsAt: now + seconds * 1000, timerSeconds: seconds });
}

/** Adds `seconds` to the timer. A finished or missing timer runs again from `now` for the added time. */
export function extendTimer(doc: Y.Doc, seconds: number, now: number = Date.now()): void {
  if (!isTimerSeconds(seconds)) throw new RangeError(`Timer is not 1 to ${MAX_TIMER_SECONDS} seconds`);
  const timer = readWorkshop(doc).timer;
  const total = Math.min(MAX_TIMER_SECONDS, (timer?.seconds ?? 0) + seconds);
  const endsAt = timer === null || timer.endsAt <= now ? now + seconds * 1000 : timer.endsAt + (total - timer.seconds) * 1000;
  writeWorkshop(doc, { timerEndsAt: endsAt, timerSeconds: total });
}

export function stopTimer(doc: Y.Doc): void {
  writeWorkshop(doc, { timerEndsAt: undefined, timerSeconds: undefined });
}

/** Holds hotspots back until the problems step, or lets anyone add them. */
export function setHoldHotspots(doc: Y.Doc, hold: boolean): void {
  writeWorkshop(doc, { holdHotspots: hold ? true : undefined });
}

/** Ticks or clears the wrap-up check that someone asked "what is missing?" (ADR-0193). */
export function setAskedMissing(doc: Y.Doc, asked: boolean): void {
  writeWorkshop(doc, { askedMissing: asked ? true : undefined });
}

/** Hides the reactions while a vote is open, or shows them at all times (ADR-0206). */
export function setHideReactions(doc: Y.Doc, hide: boolean): void {
  writeWorkshop(doc, { hideReactions: hide ? true : undefined });
}

/** Ticks a guide step done, or clears the tick (ADR-0207). Throws a RangeError for an unknown step. */
export function setGuideStepDone(doc: Y.Doc, step: GuideStepId, done: boolean): void {
  if (!isGuideStepId(step)) throw new RangeError("Step is not one of GUIDE_STEP_IDS");
  const ticked = readWorkshop(doc).guideDone;
  const next = done ? (ticked.includes(step) ? ticked : [...ticked, step]) : ticked.filter((id) => id !== step);
  if (next.length === ticked.length && next.every((id, index) => id === ticked[index])) return;
  writeWorkshop(doc, { guideDone: next.length === 0 ? undefined : next });
}

/**
 * Holds while the board hides every reaction: the owner asked for it, and a vote is open (ADR-0206).
 * The reveal shows them again, since no vote is left to sway.
 */
export function reactionsHidden(state: WorkshopState): boolean {
  return state.hideReactions && state.vote?.state === "open";
}

/** Names the narrator that every other page follows, or ends follow-me with null. */
export function setNarrator(doc: Y.Doc, subject: string | null): void {
  if (subject !== null && !isSubject(subject)) throw new RangeError("Narrator is not a subject");
  writeWorkshop(doc, { narrator: subject ?? undefined });
}

function clearBallots(doc: Y.Doc): void {
  if (!doc.share.has(VOTES_ROOT)) return;
  const votes = listRoot(doc, VOTES_ROOT);
  for (const key of [...votes.keys()]) votes.delete(key);
}

/** Starts a fresh vote with empty ballots. Throws a RangeError for a number outside 1 to 10. */
export function startVote(doc: Y.Doc, votesEach: number = DEFAULT_VOTES_EACH): void {
  if (!isVotesEach(votesEach)) throw new RangeError(`Votes each is not 1 to ${MAX_VOTES_EACH}`);
  doc.transact(() => {
    clearBallots(doc);
    writeWorkshop(doc, { voteState: "open", votesEach });
  });
}

/** Shows every ballot, so the page ranks the results. */
export function revealVote(doc: Y.Doc): void {
  if (readWorkshop(doc).vote === null) throw new RangeError("No vote is running");
  writeWorkshop(doc, { voteState: "revealed" });
}

/** Ends the vote and clears every ballot. */
export function endVote(doc: Y.Doc): void {
  doc.transact(() => {
    clearBallots(doc);
    writeWorkshop(doc, { voteState: undefined, votesEach: undefined });
  });
}

function idList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
}

/** The sticky ids a person voted for, one entry per vote. Never creates the root. */
export function ballotOf(doc: Y.Doc, subject: string): string[] {
  if (!doc.share.has(VOTES_ROOT)) return [];
  return idList(listRoot(doc, VOTES_ROOT).get(subject));
}

/** Casts one vote. Throws a RangeError with no open vote, no vote left, or a sticky that takes no votes. */
export function castVote(doc: Y.Doc, subject: string, stickyId: string): void {
  if (!isSubject(subject)) throw new RangeError("Voter is not a subject");
  const vote = readWorkshop(doc).vote;
  if (vote?.state !== "open") throw new RangeError("No vote is open");
  const kind = stickiesOf(doc).get(stickyId)?.get("kind");
  if (!VOTABLE_KINDS.includes(kind as StickyKind)) throw new RangeError("Only a hotspot or an opportunity takes votes");
  const ballot = ballotOf(doc, subject);
  if (ballot.length >= vote.votesEach) throw new RangeError("No votes left");
  listRoot(doc, VOTES_ROOT).set(subject, [...ballot, stickyId]);
}

/** Takes back one vote on the sticky. Does nothing when the person holds none on it. */
export function retractVote(doc: Y.Doc, subject: string, stickyId: string): void {
  const ballot = ballotOf(doc, subject);
  const at = ballot.lastIndexOf(stickyId);
  if (at < 0) return;
  ballot.splice(at, 1);
  const votes = listRoot(doc, VOTES_ROOT);
  if (ballot.length === 0) votes.delete(subject);
  else votes.set(subject, ballot);
}

/** The number of people who cast at least one vote. */
export function voterCount(doc: Y.Doc): number {
  if (!doc.share.has(VOTES_ROOT)) return 0;
  let count = 0;
  for (const value of listRoot(doc, VOTES_ROOT).values()) if (idList(value).length > 0) count += 1;
  return count;
}

/** The votes on each sticky id, from every ballot. */
export function voteCounts(doc: Y.Doc): Map<string, number> {
  const counts = new Map<string, number>();
  if (!doc.share.has(VOTES_ROOT)) return counts;
  for (const value of listRoot(doc, VOTES_ROOT).values()) {
    for (const id of idList(value)) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

/** Ranks the live hotspots and opportunities that hold votes: most votes first, then reading order. */
export function tallyVotes(doc: Y.Doc): VoteResult[] {
  const counts = voteCounts(doc);
  const votes = (id: string) => counts.get(id) ?? 0;
  return listStickies(doc)
    .filter((sticky) => VOTABLE_KINDS.includes(sticky.kind) && votes(sticky.id) > 0)
    .sort((a, b) => votes(b.id) - votes(a.id) || a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : 1))
    .map((sticky) => ({ id: sticky.id, kind: sticky.kind, text: sticky.text, votes: votes(sticky.id) }));
}

/** Counts the events and validated events, and the hotspots open and resolved. */
export function workshopProgress(doc: Y.Doc): WorkshopProgress {
  const progress: WorkshopProgress = { events: 0, validated: 0, hotspots: 0, resolved: 0, open: 0 };
  for (const sticky of listStickies(doc)) {
    if (sticky.kind === "domain-event") {
      progress.events += 1;
      if (sticky.validated) progress.validated += 1;
    } else if (sticky.kind === "hotspot") {
      progress.hotspots += 1;
      if (sticky.resolved) progress.resolved += 1;
    }
  }
  progress.open = progress.hotspots - progress.resolved;
  return progress;
}

/** The sticky ids a person pinned. Never creates the root. */
export function pinsOf(doc: Y.Doc, subject: string): string[] {
  if (!doc.share.has(PINS_ROOT)) return [];
  return idList(listRoot(doc, PINS_ROOT).get(subject));
}

/** Pins the sticky for the person, or unpins it. Returns whether it is pinned after the call. */
export function togglePin(doc: Y.Doc, subject: string, stickyId: string): boolean {
  if (!isSubject(subject)) throw new RangeError("Person is not a subject");
  const pins = pinsOf(doc, subject);
  const root = listRoot(doc, PINS_ROOT);
  if (pins.includes(stickyId)) {
    const rest = pins.filter((id) => id !== stickyId);
    if (rest.length === 0) root.delete(subject);
    else root.set(subject, rest);
    return false;
  }
  if (pins.length >= MAX_PINS_EACH) throw new RangeError(`A person pins at most ${MAX_PINS_EACH} stickies`);
  root.set(subject, [...pins, stickyId]);
  return true;
}

/** The subjects that pinned each live sticky, in the order the pins root lists them. */
export function pinnersOf(doc: Y.Doc): Map<string, string[]> {
  const pinners = new Map<string, string[]>();
  if (!doc.share.has(PINS_ROOT)) return pinners;
  const stickies = stickiesOf(doc);
  for (const [subject, value] of listRoot(doc, PINS_ROOT)) {
    for (const id of new Set(idList(value))) {
      if (!stickies.has(id)) continue;
      const list = pinners.get(id);
      if (list) list.push(subject);
      else pinners.set(id, [subject]);
    }
  }
  return pinners;
}

/** The display name of each subject that the server recorded. Never creates the root. */
export function peopleOf(doc: Y.Doc): Map<string, string> {
  const people = new Map<string, string>();
  if (!doc.share.has(PEOPLE_ROOT)) return people;
  for (const [subject, name] of listRoot(doc, PEOPLE_ROOT)) if (typeof name === "string") people.set(subject, name);
  return people;
}

/** Records the display name of a subject. Writes nothing when it matches. The server alone calls it. */
export function setPersonName(doc: Y.Doc, subject: string, name: string): void {
  if (!isSubject(subject)) throw new RangeError("Person is not a subject");
  const people = listRoot(doc, PEOPLE_ROOT);
  if (people.get(subject) !== name) people.set(subject, name);
}

/**
 * Gives a subject that the people map already names a new display name (ADR-0215). Returns true when it
 * wrote. A subject the board never named stays out, so a rename adds no one. The server alone calls it.
 */
export function renamePerson(doc: Y.Doc, subject: string, name: string): boolean {
  if (!isSubject(subject) || !doc.share.has(PEOPLE_ROOT)) return false;
  const people = listRoot(doc, PEOPLE_ROOT);
  const known = people.get(subject);
  if (typeof known !== "string" || known === name) return false;
  people.set(subject, name);
  return true;
}

/** The fewest events the wrap-up check expects of a two-hour Big Picture session (ADR-0193). */
export const WRAP_UP_EVENTS_MIN = 100;
/** The most events the wrap-up check expects of a two-hour Big Picture session (ADR-0193). */
export const WRAP_UP_EVENTS_MAX = 200;

/** The book's visual checklist for the end of a Big Picture session, in our own words (ADR-0193). */
export type WrapUpChecks = {
  events: number;
  eventsMet: boolean;
  hotspots: number;
  hotspotsMet: boolean;
  systems: number;
  systemsMet: boolean;
  askedMissing: boolean;
};

/** Counts the events, hotspots, and external systems, and reads the what-is-missing tick. */
export function wrapUpChecks(doc: Y.Doc): WrapUpChecks {
  let events = 0;
  let hotspots = 0;
  let systems = 0;
  for (const sticky of listStickies(doc)) {
    if (sticky.kind === "domain-event") events += 1;
    else if (sticky.kind === "hotspot") hotspots += 1;
    else if (sticky.kind === "external-system") systems += 1;
  }
  return {
    events,
    eventsMet: events >= WRAP_UP_EVENTS_MIN && events <= WRAP_UP_EVENTS_MAX,
    hotspots,
    hotspotsMet: hotspots > 0,
    systems,
    systemsMet: systems > 0,
    askedMissing: readWorkshop(doc).askedMissing,
  };
}
