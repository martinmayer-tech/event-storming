import * as Y from "yjs";
import { recordMoves, type MovePlace } from "./batchMoves";
import { BATCH_GAP, BATCH_JITTER_X, PIVOTAL_SIZE, eventLinkHolds, stickySize } from "./denseLayout";
import { isObjectSize } from "./boardObjects";
import { addSticky, framesOf, getSticky, isStickyCoordinate, listFrames, listStickies, stickiesOf, type Sticky } from "./index";
import { StickyInputError, parseStickyInput } from "./schema";

/**
 * A new pivotal event in a free column (ADR-0202). Each pivotal event draws a dashed line across the
 * whole board (ADR-0199), so a new one after an event needs a column that no sticky of any lane holds.
 * When later stickies block that column, they and the frames past it move right in the same write.
 * The new event and the moves form one batch, so a person undoes both as one step.
 */

/** The body of `POST /pivotal-events`: the text, an optional note, and after or x (and y). */
export type PivotalInput = { text: string; note?: string; after?: string; x?: number; y?: number };

/** Signals an after that names no sticky, or a sticky that is not a domain event. */
export class PivotalPlaceError extends Error {
  readonly code: "sticky-not-found" | "after-not-event";

  constructor(code: "sticky-not-found" | "after-not-event") {
    super(code);
    this.name = "PivotalPlaceError";
    this.code = code;
  }
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = ["text", "note", "after", "x", "y"];

/** Parses the route body. It throws a StickyInputError, which the route answers with 400 invalid-sticky. */
export function parsePivotalInput(body: unknown): PivotalInput {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new StickyInputError("body is not an object");
  const raw = body as Record<string, unknown>;
  for (const key of Object.keys(raw)) {
    if (!FIELDS.includes(key)) throw new StickyInputError(`unknown field ${key.slice(0, 64)}`);
  }
  const checked = parseStickyInput({ text: raw.text, ...("note" in raw ? { note: raw.note } : {}), x: 0, y: 0 });
  const input: PivotalInput = { text: checked.text };
  if (checked.note !== undefined) input.note = checked.note;
  if ("after" in raw) {
    if (typeof raw.after !== "string" || !UUID_PATTERN.test(raw.after)) throw new StickyInputError("after is not a sticky id");
    if ("x" in raw || "y" in raw) throw new StickyInputError("give after or x, not both");
    input.after = raw.after.toLowerCase();
  }
  if ("y" in raw && !("x" in raw)) throw new StickyInputError("y needs x");
  for (const name of ["x", "y"] as const) {
    if (!(name in raw)) continue;
    if (!isStickyCoordinate(raw[name])) throw new StickyInputError(`${name} is outside the range`);
    input[name] = raw[name] as number;
  }
  return input;
}

type Plan = { x: number; y: number; shift: number; from: number };

/**
 * Plans the place of the new event. After an event, the column starts past that event's own column:
 * its stacks, which a pivotal event holds in its own column too. Stickies that start at or past that point,
 * less two offsets, count as later in time. They move right just enough to free a pivotal event's
 * width plus BATCH_GAP. A sticky of another lane that reaches into the column pushes the column past it.
 */
function planPlace(stickies: readonly Sticky[], input: PivotalInput): Plan {
  if (input.after !== undefined) {
    const after = stickies.find((sticky) => sticky.id === input.after);
    if (!after) throw new PivotalPlaceError("sticky-not-found");
    if (after.kind !== "domain-event") throw new PivotalPlaceError("after-not-event");
    const column = stickies.filter((sticky) => sticky.id !== after.id && sticky.kind !== "domain-event" && eventLinkHolds(sticky, after));
    const columnRight = Math.max(after.x + stickySize(after).width, ...column.map((sticky) => sticky.x + stickySize(sticky).width));
    const start = columnRight + BATCH_GAP;
    const from = start - 2 * BATCH_JITTER_X;
    const inColumn = new Set(column.map((sticky) => sticky.id));
    const later = stickies.filter((sticky) => sticky.id !== after.id && !inColumn.has(sticky.id) && sticky.x >= from);
    let x = start;
    for (const sticky of stickies) {
      if (sticky.id === after.id || inColumn.has(sticky.id) || sticky.x >= from) continue;
      const right = sticky.x + stickySize(sticky).width;
      if (right > start) x = Math.max(x, right + BATCH_GAP);
    }
    const nearest = Math.min(...later.map((sticky) => sticky.x));
    const shift = later.length === 0 ? 0 : Math.max(0, x + PIVOTAL_SIZE.width + BATCH_GAP - nearest);
    return { x, y: after.y, shift, from };
  }
  const events = stickies.filter((sticky) => sticky.kind === "domain-event");
  if (input.x !== undefined) {
    const x = input.x;
    const nearest = events.reduce<Sticky | null>((best, event) => (best === null || Math.abs(event.x - x) < Math.abs(best.x - x) ? event : best), null);
    return { x, y: input.y ?? nearest?.y ?? 0, shift: 0, from: Number.POSITIVE_INFINITY };
  }
  if (events.length === 0) return { x: 0, y: 0, shift: 0, from: Number.POSITIVE_INFINITY };
  const rightmost = events.reduce((best, event) => (event.x > best.x ? event : best));
  const right = Math.max(...events.map((event) => event.x + stickySize(event).width));
  return { x: right + BATCH_GAP, y: rightmost.y, shift: 0, from: Number.POSITIVE_INFINITY };
}

/**
 * Adds a pivotal event with the batch marks, and makes room for it in the same transaction. Answers
 * the new sticky and how many stickies and frames moved.
 */
export function addPivotalEvent(
  doc: Y.Doc,
  input: PivotalInput,
  marks: { author: string; batch: string },
): { sticky: Sticky; moved: { stickies: number; frames: number } } {
  const stickies = listStickies(doc);
  const plan = planPlace(stickies, input);
  const places: MovePlace[] = [];
  const moved = { stickies: 0, frames: 0 };
  let id = "";
  doc.transact(() => {
    if (plan.shift > 0) {
      const root = stickiesOf(doc);
      for (const sticky of stickies) {
        if (sticky.x < plan.from || sticky.id === input.after) continue;
        if (input.after !== undefined && sticky.kind !== "domain-event") {
          const after = stickies.find((entry) => entry.id === input.after)!;
          if (eventLinkHolds(sticky, after)) continue;
        }
        const to = { x: sticky.x + plan.shift, y: sticky.y };
        root.get(sticky.id)?.set("x", to.x);
        places.push({ root: "stickies", id: sticky.id, from: { x: sticky.x, y: sticky.y }, to });
        moved.stickies += 1;
      }
      const frames = framesOf(doc);
      for (const frame of listFrames(doc)) {
        const box = { x: frame.x, y: frame.y, width: frame.width, height: frame.height };
        let to: typeof box | null = null;
        if (frame.x >= plan.from) to = { ...box, x: frame.x + plan.shift };
        // A frame across the new column grows, unless it would pass the largest frame size.
        else if (frame.x + frame.width > plan.x && isObjectSize(frame.width + plan.shift)) to = { ...box, width: frame.width + plan.shift };
        if (to === null) continue;
        const entry = frames.get(frame.id);
        entry?.set("x", to.x);
        entry?.set("width", to.width);
        places.push({ root: "frames", id: frame.id, from: box, to });
        moved.frames += 1;
      }
    }
    const sticky = addSticky(doc, {
      text: input.text,
      kind: "domain-event",
      pivotal: true,
      ...(input.note === undefined ? {} : { note: input.note }),
      x: plan.x,
      y: plan.y,
      author: marks.author,
    });
    stickiesOf(doc).get(sticky.id)?.set("batch", marks.batch);
    id = sticky.id;
    recordMoves(doc, marks, places);
  });
  return { sticky: getSticky(doc, id)!, moved };
}
