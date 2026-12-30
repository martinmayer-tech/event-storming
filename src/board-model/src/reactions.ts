import * as Y from "yjs";
import { stickiesOf } from "./index";
import { REACTIONS_ROOT, isSubject, reactionsHidden, readWorkshop } from "./workshop";

/**
 * Emoji reactions on stickies, as in Miro (ADR-0206). Each person's reactions live under their own
 * subject in the reactions root, as ballots and pins do (ADR-0191). The root stores short reaction
 * ids, so an emoji's variation selector never splits one reaction in two.
 */

/** The reactions a person picks from, in picker order. */
export const REACTIONS = [
  { id: "thumbs-up", emoji: "👍", name: "Thumbs up" },
  { id: "thumbs-down", emoji: "👎", name: "Thumbs down" },
  { id: "heart", emoji: "❤️", name: "Heart" },
  { id: "laugh", emoji: "😂", name: "Laughing" },
  { id: "surprise", emoji: "😮", name: "Surprised" },
  { id: "question", emoji: "❓", name: "Question" },
  { id: "fire", emoji: "🔥", name: "Fire" },
] as const;

export type ReactionId = (typeof REACTIONS)[number]["id"];
export type Reaction = (typeof REACTIONS)[number];

/** The most stickies one person may react to on one canvas. */
export const MAX_REACTED_EACH = 500;

/** One person's reactions: the reaction ids they gave each sticky, in the order they gave them. */
export type PersonReactions = Record<string, ReactionId[]>;

/** One reaction on one sticky: its emoji, how many people gave it, and who, in root order. */
export type ReactionCount = { reaction: ReactionId; emoji: string; count: number; subjects: string[] };

const REACTION_IDS: ReadonlySet<string> = new Set(REACTIONS.map((reaction) => reaction.id));
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isReactionId(value: unknown): value is ReactionId {
  return typeof value === "string" && REACTION_IDS.has(value);
}

/** The emoji and name of a reaction id. */
export function reactionOf(id: ReactionId): Reaction {
  return REACTIONS.find((reaction) => reaction.id === id)!;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * The check of one person's entry (ADR-0206): a map of at most MAX_REACTED_EACH sticky ids, each to a
 * list of distinct known reaction ids. Returns null for a pass, or the reason.
 */
export function reactionsReason(value: unknown): string | null {
  if (!isPlainObject(value)) return "reactions entry is not a map of sticky ids";
  const entries = Object.entries(value);
  if (entries.length > MAX_REACTED_EACH) return `reactions entry holds more than ${MAX_REACTED_EACH} stickies`;
  for (const [id, list] of entries) {
    if (!UUID_PATTERN.test(id)) return "reactions entry holds a key that is not a sticky id";
    if (!Array.isArray(list) || list.length === 0 || list.length > REACTIONS.length) {
      return "reactions entry holds a value that is not a list of reactions";
    }
    if (!list.every(isReactionId)) return "reactions entry holds an unknown reaction";
    if (new Set(list).size !== list.length) return "reactions entry holds a reaction twice";
  }
  return null;
}

/** Reads one stored entry, keeping only the known reactions of each sticky. */
export function personReactions(value: unknown): PersonReactions {
  const out: PersonReactions = {};
  if (!isPlainObject(value)) return out;
  for (const [id, list] of Object.entries(value)) {
    if (!Array.isArray(list)) continue;
    const kept = [...new Set(list.filter(isReactionId))];
    if (kept.length > 0) out[id] = kept;
  }
  return out;
}

/** The reactions a person gave, by sticky id. Never creates the root. */
export function reactionsOf(doc: Y.Doc, subject: string): PersonReactions {
  if (!doc.share.has(REACTIONS_ROOT)) return {};
  return personReactions(doc.getMap<unknown>(REACTIONS_ROOT).get(subject));
}

/**
 * Gives the sticky the reaction for the person, or takes it back. Returns whether the person holds
 * the reaction after the call. Throws a RangeError for a bad subject, an unknown reaction, or a new
 * sticky past MAX_REACTED_EACH.
 */
export function toggleReaction(doc: Y.Doc, subject: string, stickyId: string, reaction: ReactionId): boolean {
  if (!isSubject(subject)) throw new RangeError("Person is not a subject");
  if (!isReactionId(reaction)) throw new RangeError("Reaction is not one of REACTIONS");
  const mine = reactionsOf(doc, subject);
  const root = doc.getMap<unknown>(REACTIONS_ROOT);
  const given = mine[stickyId] ?? [];
  if (given.includes(reaction)) {
    const rest = given.filter((id) => id !== reaction);
    if (rest.length === 0) delete mine[stickyId];
    else mine[stickyId] = rest;
    if (Object.keys(mine).length === 0) root.delete(subject);
    else root.set(subject, mine);
    return false;
  }
  if (given.length === 0 && Object.keys(mine).length >= MAX_REACTED_EACH) {
    throw new RangeError(`A person reacts to at most ${MAX_REACTED_EACH} stickies`);
  }
  mine[stickyId] = [...given, reaction];
  root.set(subject, mine);
  return true;
}

/**
 * Counts each reaction on each sticky from every person's entry: most first, then picker order. The
 * page and the server share it. `live` leaves out the reactions of a deleted sticky.
 */
export function tallyReactions(
  people: Iterable<readonly [string, PersonReactions]>,
  live: (stickyId: string) => boolean = () => true,
): Map<string, ReactionCount[]> {
  const bySticky = new Map<string, Map<ReactionId, string[]>>();
  for (const [subject, given] of people) {
    for (const [id, reactions] of Object.entries(given)) {
      if (!live(id)) continue;
      let counts = bySticky.get(id);
      if (!counts) bySticky.set(id, (counts = new Map()));
      for (const reaction of reactions) counts.set(reaction, [...(counts.get(reaction) ?? []), subject]);
    }
  }
  const order = (id: ReactionId) => REACTIONS.findIndex((reaction) => reaction.id === id);
  const tally = new Map<string, ReactionCount[]>();
  for (const [id, counts] of bySticky) {
    const rows = [...counts]
      .map(([reaction, subjects]) => ({ reaction, emoji: reactionOf(reaction).emoji, count: subjects.length, subjects }))
      .sort((a, b) => b.count - a.count || order(a.reaction) - order(b.reaction));
    tally.set(id, rows);
  }
  return tally;
}

/** Every person's entry in the reactions root. Never creates the root. */
export function allReactions(doc: Y.Doc): Map<string, PersonReactions> {
  const people = new Map<string, PersonReactions>();
  if (!doc.share.has(REACTIONS_ROOT)) return people;
  for (const [subject, value] of doc.getMap<unknown>(REACTIONS_ROOT)) people.set(subject, personReactions(value));
  return people;
}

/** The reactions on each live sticky, whether or not the board hides them now. */
export function reactionTally(doc: Y.Doc): Map<string, ReactionCount[]> {
  const stickies = stickiesOf(doc);
  return tallyReactions(allReactions(doc), (id) => stickies.has(id));
}

/**
 * The count of each emoji on each live sticky, as agents read it (ADR-0206). It is empty while the
 * facilitator hides the reactions during a vote, so no reader sees them then.
 */
export function reactionCounts(doc: Y.Doc): Map<string, Record<string, number>> {
  const counts = new Map<string, Record<string, number>>();
  if (reactionsHidden(readWorkshop(doc))) return counts;
  for (const [id, rows] of reactionTally(doc)) {
    counts.set(id, Object.fromEntries(rows.map((row) => [row.emoji, row.count])));
  }
  return counts;
}
