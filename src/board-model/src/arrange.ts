import * as Y from "yjs";
import {
  BATCH_EVENT_GAP,
  BATCH_FRAME_PADDING,
  BATCH_LANE_GAP,
  BATCH_LANE_PADDING,
  BATCH_ROW_GAP,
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
 * Tidy up (ADR-0197). One pure plan places the whole board on the grid of the agent batch layout, so a
 * batch and a tidy look the same. Events take one column each in x order across every lane. Each lane
 * is a row, with people and systems above their event and every other kind below.
 */

/** The drawn size of each kind in px. The board draws the same sizes (stickyStyles.ts). */
export const STICKY_SIZES: Readonly<Record<StickyKind, { width: number; height: number }>> = {
  "domain-event": { width: 160, height: 100 },
  command: { width: 160, height: 100 },
  actor: { width: 100, height: 80 },
  policy: { width: 220, height: 100 },
  "read-model": { width: 160, height: 100 },
  "external-system": { width: 220, height: 100 },
  aggregate: { width: 220, height: 160 },
  hotspot: { width: 120, height: 120 },
  opportunity: { width: 120, height: 120 },
  "value-created": { width: 140, height: 80 },
  "value-destroyed": { width: 140, height: 80 },
  label: { width: 240, height: 56 },
  glossary: { width: 240, height: 120 },
};

/** A label or a term further than this from every event in its band goes to the loose row. */
const FAR = 2 * BATCH_EVENT_GAP;
/** The loose row sits at least this many rows below the event row, further than FAR, so a second tidy keeps it loose. */
const LOOSE_ROW = 4;
/** Kinds that stack above their event: the people and systems that take part. */
const ABOVE_KINDS: ReadonlySet<StickyKind> = new Set<StickyKind>(["actor", "external-system"]);
/** Kinds that join an event only when they sit near one. */
const LOOSE_KINDS: ReadonlySet<StickyKind> = new Set<StickyKind>(["label", "glossary"]);

type PlanSticky = Pick<Sticky, "id" | "kind" | "x" | "y" | "createdAt"> & Partial<Pick<Sticky, "pivotal" | "pivotalLabel">>;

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
  return sticky.pivotal === true || sticky.pivotalLabel !== undefined;
}

type Band = { events: PlanSticky[]; loose: PlanSticky[]; rowsAbove: number; rowsBelow: number };

/**
 * Plans the tidy of a board (ADR-0197). Each sticky belongs to the lane that holds its centre, or to the
 * main row above the lanes. A sticky that is not an event joins the event it shares a connector with,
 * else the nearest event of its band. A pivotal event takes an empty column after it, and its stickies
 * below go there. Frames fit the stickies whose centres they held. The plan is pure and deterministic.
 */
export function planArrangement(input: ArrangeInput): ArrangePlan {
  const stickies = [...input.stickies].sort(byPlace);
  const events = stickies.filter((sticky) => sticky.kind === "domain-event");
  if (events.length === 0) return { stickies: [], lanes: [], frames: [] };

  const lanes = [...input.lanes].sort((a, b) => a.y - b.y || a.createdAt - b.createdAt || byId(a, b));
  const sizeOf = (sticky: PlanSticky) => STICKY_SIZES[sticky.kind] ?? STICKY_SIZES["domain-event"];
  /** The lane index that holds the sticky's centre, or -1 for the main row. */
  const bandIndex = (sticky: PlanSticky): number => {
    const centre = sticky.y + sizeOf(sticky).height / 2;
    return lanes.findIndex((lane) => centre >= lane.y && centre < lane.y + lane.height);
  };
  const bands = new Map<number, Band>();
  const bandOf = (index: number): Band => {
    let band = bands.get(index);
    if (!band) {
      band = { events: [], loose: [], rowsAbove: 0, rowsBelow: 0 };
      bands.set(index, band);
    }
    return band;
  };
  lanes.forEach((_, index) => bandOf(index));

  const home = new Map<string, number>();
  const column = new Map<string, number>();
  let next = 0;
  for (const event of events) {
    const index = bandIndex(event);
    home.set(event.id, index);
    bandOf(index).events.push(event);
    column.set(event.id, next);
    next += isPivotal(event) ? 2 : 1;
  }

  const eventIds = new Set(events.map((event) => event.id));
  const linked = new Map<string, Set<string>>();
  for (const connector of input.connectors) {
    for (const [a, b] of [[connector.from, connector.to], [connector.to, connector.from]] as const) {
      if (!eventIds.has(b)) continue;
      const set = linked.get(a) ?? new Set<string>();
      set.add(b);
      linked.set(a, set);
    }
  }
  /** The nearest event by top-left distance. A tie goes to the event on the left. */
  const nearest = (sticky: PlanSticky, among: readonly PlanSticky[]): { event: PlanSticky; distance: number } | null => {
    let best: { event: PlanSticky; distance: number } | null = null;
    for (const event of among) {
      const distance = Math.hypot(event.x - sticky.x, event.y - sticky.y);
      if (best === null || distance < best.distance || (distance === best.distance && byPlace(event, best.event) < 0)) {
        best = { event, distance };
      }
    }
    return best;
  };

  const above = new Map<string, PlanSticky[]>();
  const below = new Map<string, PlanSticky[]>();
  for (const sticky of stickies) {
    if (sticky.kind === "domain-event") continue;
    const ownBand = bandIndex(sticky);
    const partners = events.filter((event) => linked.get(sticky.id)?.has(event.id));
    let anchor: PlanSticky | null = null;
    if (partners.length > 0) anchor = nearest(sticky, partners)!.event;
    else {
      const found = nearest(sticky, bandOf(ownBand).events);
      if (found && !(LOOSE_KINDS.has(sticky.kind) && found.distance > FAR)) anchor = found.event;
    }
    if (anchor === null) {
      bandOf(ownBand).loose.push(sticky);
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
  for (const event of events) {
    const band = bandOf(home.get(event.id)!);
    band.rowsAbove = Math.max(band.rowsAbove, above.get(event.id)?.length ?? 0);
    band.rowsBelow = Math.max(band.rowsBelow, below.get(event.id)?.length ?? 0);
  }

  // Place every sticky relative to its band's event row, then stack the bands.
  const startX = events[0]!.x;
  const relative = new Map<string, { x: number; y: number; band: number }>();
  for (const [index, band] of bands) {
    for (const event of band.events) {
      const x = startX + column.get(event.id)! * BATCH_EVENT_GAP;
      relative.set(event.id, { x, y: 0, band: index });
      above.get(event.id)?.forEach((sticky, step) => relative.set(sticky.id, { x, y: -(step + 1) * BATCH_ROW_GAP, band: index }));
      const belowX = isPivotal(event) ? x + BATCH_EVENT_GAP : x;
      below.get(event.id)?.forEach((sticky, step) => relative.set(sticky.id, { x: belowX, y: (step + 1) * BATCH_ROW_GAP, band: index }));
    }
    const looseRow = band.events.length === 0 ? 0 : Math.max(LOOSE_ROW, band.rowsBelow + 1);
    band.loose.forEach((sticky, i) => relative.set(sticky.id, { x: startX + i * BATCH_EVENT_GAP, y: looseRow * BATCH_ROW_GAP, band: index }));
  }
  const extent = new Map<number, { top: number; bottom: number }>();
  for (const sticky of stickies) {
    const spot = relative.get(sticky.id)!;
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
    const height = Math.max(DEFAULT_LANE_HEIGHT, 2 * BATCH_LANE_PADDING + span.bottom - span.top);
    eventY.set(index, top + BATCH_LANE_PADDING - span.top);
    lanePlan.push({ id: lane.id, y: top, height });
    top += height + BATCH_LANE_GAP;
  });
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
 * how many stickies, lanes, and frames it changed. A tidy board takes no write at all.
 */
export function arrangeBoard(doc: Y.Doc): { moved: number; lanes: number; frames: number } {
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
  const result = { moved: stickyChanges.length, lanes: laneChanges.length, frames: frameChanges.length };
  if (result.moved + result.lanes + result.frames === 0) return result;
  doc.transact(() => {
    for (const { id, x, y } of stickyChanges) setChanged(stickyRoot.get(id), { x, y });
    for (const { id, y, height } of laneChanges) setChanged(laneRoot.get(id), { y, height });
    for (const { id, x, y, width, height } of frameChanges) setChanged(frameRoot.get(id), { x, y, width, height });
  });
  return result;
}
