import * as Y from "yjs";
import { recordMoves, type MovePlace } from "./batchMoves";
import { BATCH_FRAME_PADDING, BATCH_LANE_GAP, BATCH_LANE_PADDING, STICKY_SIZES, TIDY_GAP, eventLinkHolds, stickySize } from "./denseLayout";
import {
  DEFAULT_LANE_HEIGHT,
  framesOf,
  lanesOf,
  listConnectors,
  listFrames,
  listLanes,
  listStickies,
  stickiesOf,
  type Connector,
  type Frame,
  type Lane,
  type Sticky,
  type StickyKind,
} from "./index";

/**
 * Tidy up (ADR-0197, ADR-0200). One pure plan places the whole board on a strict grid that follows
 * the agent batch layout with no offsets. Events take one column each in x order across every lane,
 * as wide as the column's widest sticky plus TIDY_GAP. Each lane is a row, with people and systems
 * above their event and every other kind below, each by its own height plus TIDY_GAP.
 */

/** A domain event's column with its gap, the step the tidy's reach counts in. */
const COLUMN = STICKY_SIZES["domain-event"].width + TIDY_GAP;
/** A label or a term further than this from every event in its band goes to the loose row. */
const FAR = 2 * COLUMN;
/** The loose row sits at least this far below the event row, further than FAR, so a second tidy keeps it loose. */
const LOOSE_OFFSET = 4 * (STICKY_SIZES["domain-event"].height + TIDY_GAP);
/** The least height of a lane the tidy fits: one row and its padding. */
const FITTED_LANE_HEIGHT = 2 * BATCH_LANE_PADDING + STICKY_SIZES["domain-event"].height;
/** Kinds that stack above their event: the people and systems that take part. */
const ABOVE_KINDS: ReadonlySet<StickyKind> = new Set<StickyKind>(["actor", "external-system"]);
/** Kinds that join an event only when they sit near one. */
const LOOSE_KINDS: ReadonlySet<StickyKind> = new Set<StickyKind>(["label"]);
/** A term joins an event only by a connector or a batch link. Else it goes below the flow (ADR-0202). */
const TERM_KIND: StickyKind = "glossary";
/** The band id of the glossary row below the lowest lane. */
const FOOT_BAND = -2;

type PlanSticky = Pick<Sticky, "id" | "kind" | "x" | "y" | "createdAt"> & Partial<Pick<Sticky, "pivotal" | "event">>;

export type ArrangeInput = {
  stickies: readonly PlanSticky[];
  lanes: readonly Pick<Lane, "id" | "y" | "height" | "createdAt">[];
  frames: readonly Pick<Frame, "id" | "x" | "y" | "width" | "height">[];
  connectors: readonly Pick<Connector, "from" | "to">[];
};

/** The new place of each sticky, lane, and frame that the tidy places, each list in id order. */
export type ArrangePlan = {
  stickies: { id: string; x: number; y: number }[];
  lanes: { id: string; y: number; height: number }[];
  frames: { id: string; x: number; y: number; width: number; height: number }[];
};

function byId(a: { id: string }, b: { id: string }): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Orders by x, then y, then creation, then id. */
function byPlace(a: PlanSticky, b: PlanSticky): number {
  return a.x - b.x || a.y - b.y || a.createdAt - b.createdAt || byId(a, b);
}

function isPivotal(sticky: PlanSticky): boolean {
  return sticky.pivotal === true;
}

type Band = { events: PlanSticky[]; loose: PlanSticky[] };

/**
 * Plans the tidy of a board (ADR-0197). Each sticky belongs to the lane that holds its centre, or to the
 * main row above the lanes. A sticky that is not an event joins the event it shares a connector with,
 * else the event its batch linked it to while it stays in that column, else the nearest event of its band. A pivotal event's stickies below go into a clear column after it.
 * Frames fit the stickies whose centres they held. The plan is pure and deterministic (ADR-0200).
 */
export function planArrangement(input: ArrangeInput): ArrangePlan {
  const stickies = [...input.stickies].sort(byPlace);
  const events = stickies.filter((sticky) => sticky.kind === "domain-event");
  if (events.length === 0) return { stickies: [], lanes: [], frames: [] };

  const lanes = [...input.lanes].sort((a, b) => a.y - b.y || a.createdAt - b.createdAt || byId(a, b));
  const sizeOf = (sticky: PlanSticky) => stickySize(sticky);
  /** The lane index that holds the sticky's centre, or -1 for the main row. */
  const bandIndex = (sticky: PlanSticky): number => {
    const centre = sticky.y + sizeOf(sticky).height / 2;
    return lanes.findIndex((lane) => centre >= lane.y && centre < lane.y + lane.height);
  };
  const bands = new Map<number, Band>();
  const bandOf = (index: number): Band => {
    let band = bands.get(index);
    if (!band) {
      band = { events: [], loose: [] };
      bands.set(index, band);
    }
    return band;
  };
  lanes.forEach((_, index) => bandOf(index));

  const home = new Map<string, number>();
  for (const event of events) {
    const index = bandIndex(event);
    home.set(event.id, index);
    bandOf(index).events.push(event);
  }

  const eventIds = new Set(events.map((event) => event.id));
  const eventById = new Map(events.map((event) => [event.id, event] as const));
  const linked = new Map<string, Set<string>>();
  for (const connector of input.connectors) {
    for (const [a, b] of [[connector.from, connector.to], [connector.to, connector.from]] as const) {
      if (!eventIds.has(b)) continue;
      const set = linked.get(a) ?? new Set<string>();
      set.add(b);
      linked.set(a, set);
    }
  }
  /**
   * The nearest event by top-left distance. A pivotal event reaches across to the start of its clear
   * column, so its stickies below stay with it on a second tidy (ADR-0200). A tie goes to the event on the left.
   */
  const nearest = (sticky: PlanSticky, among: readonly PlanSticky[]): { event: PlanSticky; distance: number } | null => {
    let best: { event: PlanSticky; distance: number } | null = null;
    for (const event of among) {
      const reach = isPivotal(event) ? sizeOf(event).width + TIDY_GAP : 0;
      const dx = sticky.x < event.x ? event.x - sticky.x : Math.max(0, sticky.x - event.x - reach);
      const distance = Math.hypot(dx, event.y - sticky.y);
      if (best === null || distance < best.distance || (distance === best.distance && byPlace(event, best.event) < 0)) {
        best = { event, distance };
      }
    }
    return best;
  };

  const above = new Map<string, PlanSticky[]>();
  const below = new Map<string, PlanSticky[]>();
  const foot: PlanSticky[] = [];
  for (const sticky of stickies) {
    if (sticky.kind === "domain-event") continue;
    const ownBand = bandIndex(sticky);
    const partners = events.filter((event) => linked.get(sticky.id)?.has(event.id));
    // A batch link counts while the sticky stays in its event's column (ADR-0202).
    const link = sticky.event === undefined ? undefined : eventById.get(sticky.event);
    let anchor: PlanSticky | null = null;
    if (partners.length > 0) anchor = nearest(sticky, partners)!.event;
    else if (link !== undefined && eventLinkHolds(sticky, link)) anchor = link;
    else if (sticky.kind !== TERM_KIND) {
      const found = nearest(sticky, bandOf(ownBand).events);
      if (found && !(LOOSE_KINDS.has(sticky.kind) && found.distance > FAR)) anchor = found.event;
    }
    if (anchor === null) {
      // With lanes, a loose term of the main row goes below the lowest lane (ADR-0202).
      if (sticky.kind === TERM_KIND && ownBand === -1 && lanes.length > 0) foot.push(sticky);
      else bandOf(ownBand).loose.push(sticky);
      continue;
    }
    const side = ABOVE_KINDS.has(sticky.kind) ? above : below;
    const list = side.get(anchor.id) ?? [];
    list.push(sticky);
    side.set(anchor.id, list);
  }
  // The sticky nearest its event takes the first row on each side.
  for (const list of above.values()) list.sort((a, b) => b.y - a.y || a.x - b.x || a.createdAt - b.createdAt || byId(a, b));
  for (const list of below.values()) list.sort(byPlace);
  // Columns: each event takes the width of its widest sticky. A pivotal event with stickies below
  // takes a clear column for them after its own, so its line runs clear.
  const startX = events[0]!.x;
  const eventX = new Map<string, number>();
  let cursor = startX;
  for (const event of events) {
    const widest = (list: PlanSticky[] | undefined) => Math.max(0, ...(list ?? []).map((sticky) => sizeOf(sticky).width));
    eventX.set(event.id, cursor);
    const belowWidth = widest(below.get(event.id));
    cursor += Math.max(sizeOf(event).width, widest(above.get(event.id)), isPivotal(event) ? 0 : belowWidth) + TIDY_GAP;
    if (isPivotal(event) && belowWidth > 0) cursor += belowWidth + TIDY_GAP;
  }

  // Place every sticky relative to its band's event row, then stack the bands.
  const relative = new Map<string, { x: number; y: number; band: number }>();
  for (const [index, band] of bands) {
    let foot = 0;
    for (const event of band.events) {
      const x = eventX.get(event.id)!;
      const size = sizeOf(event);
      relative.set(event.id, { x, y: 0, band: index });
      foot = Math.max(foot, size.height);
      let up = 0;
      for (const sticky of above.get(event.id) ?? []) {
        up += sizeOf(sticky).height + TIDY_GAP;
        relative.set(sticky.id, { x, y: -up, band: index });
      }
      const belowX = isPivotal(event) ? x + size.width + TIDY_GAP : x;
      let down = size.height + TIDY_GAP;
      for (const sticky of below.get(event.id) ?? []) {
        relative.set(sticky.id, { x: belowX, y: down, band: index });
        foot = Math.max(foot, down + sizeOf(sticky).height);
        down += sizeOf(sticky).height + TIDY_GAP;
      }
    }
    const looseY = band.events.length === 0 ? 0 : Math.max(LOOSE_OFFSET, foot + TIDY_GAP);
    let looseX = startX;
    for (const sticky of band.loose) {
      relative.set(sticky.id, { x: looseX, y: looseY, band: index });
      looseX += sizeOf(sticky).width + TIDY_GAP;
    }
  }
  let footX = startX;
  for (const sticky of foot) {
    relative.set(sticky.id, { x: footX, y: 0, band: FOOT_BAND });
    footX += sizeOf(sticky).width + TIDY_GAP;
  }
  const extent = new Map<number, { top: number; bottom: number }>();
  for (const sticky of stickies) {
    const spot = relative.get(sticky.id)!;
    if (spot.band === FOOT_BAND) continue;
    const span = extent.get(spot.band) ?? { top: 0, bottom: 0 };
    span.top = Math.min(span.top, spot.y);
    span.bottom = Math.max(span.bottom, spot.y + sizeOf(sticky).height);
    extent.set(spot.band, span);
  }

  const eventY = new Map<number, number>();
  const lanePlan: ArrangePlan["lanes"] = [];
  let top = lanes[0]?.y ?? 0;
  lanes.forEach((lane, index) => {
    const span = extent.get(index) ?? { top: 0, bottom: 0 };
    const room = span.bottom - span.top;
    const height = room === 0 ? DEFAULT_LANE_HEIGHT : Math.max(FITTED_LANE_HEIGHT, 2 * BATCH_LANE_PADDING + room);
    eventY.set(index, top + BATCH_LANE_PADDING - span.top);
    lanePlan.push({ id: lane.id, y: top, height });
    top += height + BATCH_LANE_GAP;
  });
  // The glossary row sits below the lowest lane, outside every lane.
  eventY.set(FOOT_BAND, top - BATCH_LANE_GAP + TIDY_GAP);
  const main = bands.get(-1);
  if (main) {
    const span = extent.get(-1) ?? { top: 0, bottom: 0 };
    if (lanes.length === 0) eventY.set(-1, main.events[0]?.y ?? main.loose[0]?.y ?? 0);
    // The main row sits above the lanes, clear of the first one.
    else eventY.set(-1, lanes[0]!.y - BATCH_LANE_GAP - BATCH_LANE_PADDING - span.bottom);
  }

  const placed = new Map<string, { x: number; y: number }>();
  for (const sticky of stickies) {
    const spot = relative.get(sticky.id)!;
    placed.set(sticky.id, { x: spot.x, y: eventY.get(spot.band)! + spot.y });
  }

  const framePlan: ArrangePlan["frames"] = [];
  for (const frame of input.frames) {
    const held = stickies.filter((sticky) => {
      const size = sizeOf(sticky);
      const cx = sticky.x + size.width / 2;
      const cy = sticky.y + size.height / 2;
      return cx >= frame.x && cx < frame.x + frame.width && cy >= frame.y && cy < frame.y + frame.height;
    });
    if (held.length === 0) continue;
    let left = Infinity;
    let upper = Infinity;
    let right = -Infinity;
    let lower = -Infinity;
    for (const sticky of held) {
      const spot = placed.get(sticky.id)!;
      const size = sizeOf(sticky);
      left = Math.min(left, spot.x);
      upper = Math.min(upper, spot.y);
      right = Math.max(right, spot.x + size.width);
      lower = Math.max(lower, spot.y + size.height);
    }
    const x = left - BATCH_FRAME_PADDING;
    const y = upper - BATCH_FRAME_PADDING;
    framePlan.push({ id: frame.id, x, y, width: right + BATCH_FRAME_PADDING - x, height: lower + BATCH_FRAME_PADDING - y });
  }

  return {
    stickies: Array.from(placed, ([id, spot]) => ({ id, ...spot })).sort(byId),
    lanes: lanePlan.sort(byId),
    frames: framePlan.sort(byId),
  };
}

/** Sets each given field that differs. Answers true when it wrote one. */
function setChanged(entry: Y.Map<unknown> | undefined, values: Record<string, number>): boolean {
  if (!entry) return false;
  let changed = false;
  for (const [key, value] of Object.entries(values)) {
    if (entry.get(key) === value) continue;
    entry.set(key, value);
    changed = true;
  }
  return changed;
}

/**
 * Tidies the board in one transaction (ADR-0197). It writes only the values that change, and answers
 * how many stickies, lanes, and frames it changed. A tidy board takes no write at all. With marks, it
 * also records each move under the batch id, so the History panel can undo the tidy (ADR-0202).
 */
export function arrangeBoard(
  doc: Y.Doc,
  marks?: { author: string; batch: string },
): { moved: number; lanes: number; frames: number; batch?: string } {
  const plan = planArrangement({
    stickies: listStickies(doc),
    lanes: listLanes(doc),
    frames: listFrames(doc),
    connectors: listConnectors(doc),
  });
  const stickyRoot = stickiesOf(doc);
  const laneRoot = lanesOf(doc);
  const frameRoot = framesOf(doc);
  const differs = (entry: Y.Map<unknown> | undefined, values: Record<string, number>) =>
    entry !== undefined && Object.entries(values).some(([key, value]) => entry.get(key) !== value);
  const stickyChanges = plan.stickies.filter(({ id, x, y }) => differs(stickyRoot.get(id), { x, y }));
  const laneChanges = plan.lanes.filter(({ id, y, height }) => differs(laneRoot.get(id), { y, height }));
  const frameChanges = plan.frames.filter(({ id, x, y, width, height }) => differs(frameRoot.get(id), { x, y, width, height }));
  const result: { moved: number; lanes: number; frames: number; batch?: string } = {
    moved: stickyChanges.length,
    lanes: laneChanges.length,
    frames: frameChanges.length,
  };
  if (result.moved + result.lanes + result.frames === 0) return result;
  const pick = (entry: Y.Map<unknown> | undefined, fields: readonly string[]) =>
    Object.fromEntries(fields.map((field) => [field, entry?.get(field) as number]));
  const places: MovePlace[] = [
    ...stickyChanges.map(({ id, x, y }) => ({ root: "stickies" as const, id, from: pick(stickyRoot.get(id), ["x", "y"]), to: { x, y } })),
    ...laneChanges.map(({ id, y, height }) => ({ root: "lanes" as const, id, from: pick(laneRoot.get(id), ["y", "height"]), to: { y, height } })),
    ...frameChanges.map(({ id, x, y, width, height }) => ({
      root: "frames" as const,
      id,
      from: pick(frameRoot.get(id), ["x", "y", "width", "height"]),
      to: { x, y, width, height },
    })),
  ];
  if (marks) result.batch = marks.batch;
  doc.transact(() => {
    if (marks) recordMoves(doc, marks, places);
    for (const { id, x, y } of stickyChanges) setChanged(stickyRoot.get(id), { x, y });
    for (const { id, y, height } of laneChanges) setChanged(laneRoot.get(id), { y, height });
    for (const { id, x, y, width, height } of frameChanges) setChanged(frameRoot.get(id), { x, y, width, height });
  });
  return result;
}
