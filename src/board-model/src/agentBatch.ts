import * as Y from "yjs";
import {
  BoardObjectsFullError,
  CanvasFullError,
  DEFAULT_LANE_HEIGHT,
  DEFAULT_STICKY_KIND,
  MAX_CANVAS_CONNECTORS,
  MAX_CANVAS_FRAMES,
  MAX_CANVAS_LANES,
  addConnector,
  addFrame,
  addLane,
  addSticky,
  connectorsOf,
  deleteSticky,
  exceedsCanvasCap,
  framesOf,
  isObjectName,
  isObjectSize,
  isStickyCoordinate,
  lanesOf,
  listLanes,
  listStickies,
  stickiesOf,
  type Connector,
  type Frame,
  type Lane,
  type Sticky,
  type StickyInput,
  type StickyKind,
} from "./index";
import {
  BATCH_FRAME_PADDING,
  BATCH_GAP,
  BATCH_LANE_GAP,
  BATCH_JITTER_Y,
  BATCH_LANE_PADDING,
  STICKY_SIZES,
  seededOffset,
  stickySize,
} from "./denseLayout";
import { parseStickyInput } from "./schema";
import { listMoveRecords, restoreMoves } from "./batchMoves";

/**
 * Agent batches (ADR-0194, ADR-0197). An agent adds stickies, lanes, frames, and connectors in one
 * call. Every object of the call carries the same batch id for good, so the history panel can undo
 * the whole batch as one step. A batch lands as finished work: nobody keeps it.
 */

/** The most stickies one batch call may add. */
export const MAX_BATCH_STICKIES = 200;
/** The most lanes one batch call may add. */
export const MAX_BATCH_LANES = 20;
/** The most frames one batch call may add. */
export const MAX_BATCH_FRAMES = 50;
/** The most connectors one batch call may add, two per sticky. */
export const MAX_BATCH_CONNECTORS = 400;
/** The main row's loose stickies sit at least this far below its event row, past the tidy's reach (ADR-0200). */
const MAIN_LOOSE_OFFSET = 4 * (STICKY_SIZES["domain-event"].height + BATCH_GAP);
/** The least height of a lane that a batch fits to its stickies: one row and its padding. */
const FITTED_LANE_HEIGHT = 2 * BATCH_LANE_PADDING + STICKY_SIZES["domain-event"].height;

export type BatchLayout = "timeline" | "none";

/** A client key: 1 to 64 letters, digits, dots, colons, dashes, or underscores. */
const KEY_PATTERN = /^[A-Za-z0-9_.:-]{1,64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * One sticky of a batch. `event` links it to an earlier domain event of the same batch, by index.
 * `key` names it for connectors and frames of the same batch. `lane` names a lane key of the batch
 * or the name of a lane on the board.
 */
export type BatchItem = Omit<StickyInput, "x" | "y" | "author"> & {
  event?: number;
  x?: number;
  y?: number;
  key?: string;
  lane?: string;
};

/** One lane of a batch. With no y, the layout stacks it below the lanes on the board. */
export type BatchLane = { key?: string; name: string; y?: number; height?: number };

/** One frame of a batch: at x and y, or around the stickies whose keys it names. */
export type BatchFrame = {
  key?: string;
  name: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  around?: string[];
};

/** One connector of a batch. Each end is a sticky key of the batch or the id of a sticky on the board. */
export type BatchConnector = { from: string; to: string };

export interface StickyBatch {
  layout: BatchLayout;
  stickies: BatchItem[];
  lanes: BatchLane[];
  frames: BatchFrame[];
  connectors: BatchConnector[];
}

/** What a batch wrote, in body order. Each object gives back the key the body gave it. */
export type BatchResult = {
  stickies: (Sticky & { key?: string })[];
  lanes: (Lane & { key?: string })[];
  frames: (Frame & { key?: string })[];
  connectors: Connector[];
};

/** Signals a batch body that breaks the rules. The sync server maps it to 400 `invalid-batch`. */
export class BatchInputError extends RangeError {
  constructor(reason: string) {
    super(reason);
    this.name = "BatchInputError";
  }
}

/** Kinds that the layout puts above their event: the people and systems that take part (ADR-0197). */
const ABOVE_KINDS: ReadonlySet<StickyKind> = new Set<StickyKind>(["actor", "external-system"]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function kindOf(item: { kind?: StickyKind }): StickyKind {
  return item.kind ?? DEFAULT_STICKY_KIND;
}

function onlyFields(raw: Record<string, unknown>, fields: readonly string[], what: string): void {
  for (const key of Object.keys(raw)) {
    if (!fields.includes(key)) throw new BatchInputError(`${what} has an unknown field ${key.slice(0, 64)}`);
  }
}

function readKey(raw: unknown, what: string, keys: Set<string>): string {
  if (typeof raw !== "string" || !KEY_PATTERN.test(raw)) throw new BatchInputError(`${what} has a bad key`);
  if (keys.has(raw)) throw new BatchInputError(`${what} repeats the key ${raw}`);
  keys.add(raw);
  return raw;
}

function readName(raw: unknown, what: string): string {
  const name = typeof raw === "string" ? raw.trim() : raw;
  if (!isObjectName(name)) throw new BatchInputError(`${what} has a bad name`);
  return name;
}

function readCoordinate(raw: unknown, what: string): number {
  if (!isStickyCoordinate(raw)) throw new BatchInputError(`${what} has a coordinate outside the range`);
  return raw;
}

function readSize(raw: unknown, what: string): number {
  if (!isObjectSize(raw)) throw new BatchInputError(`${what} has a size outside the range`);
  return raw;
}

function readList(body: Record<string, unknown>, field: string, cap: number): unknown[] {
  const value = body[field];
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > cap) throw new BatchInputError(`${field} is not a list of at most ${cap}`);
  return value;
}

/** Parses one sticky. The sticky fields follow parseStickyInput, and x and y travel together. */
function parseItem(raw: unknown, index: number, layout: BatchLayout, earlier: BatchItem[], keys: Set<string>): BatchItem {
  if (!isPlainObject(raw)) throw new BatchInputError(`sticky ${index} is not an object`);
  const { event, key, lane, ...fields } = raw;
  const placed = "x" in fields || "y" in fields;
  if (placed !== ("x" in fields && "y" in fields)) throw new BatchInputError(`sticky ${index} needs both x and y`);
  if (!placed && layout === "none") throw new BatchInputError(`sticky ${index} needs x and y with no layout`);
  let input: StickyInput;
  try {
    input = parseStickyInput(placed ? fields : { ...fields, x: 0, y: 0 });
  } catch (error) {
    const reason = error instanceof Error ? error.message : "invalid";
    throw new BatchInputError(`sticky ${index}: ${reason}`);
  }
  const item: BatchItem = { ...input };
  if (!placed) {
    delete item.x;
    delete item.y;
  }
  if (key !== undefined) item.key = readKey(key, `sticky ${index}`, keys);
  if (lane !== undefined) {
    if (typeof lane !== "string" || lane.trim() === "" || lane.length > 80) throw new BatchInputError(`sticky ${index} has a bad lane`);
    item.lane = lane.trim();
  }
  if (event !== undefined) {
    const target = typeof event === "number" && Number.isInteger(event) ? earlier[event] : undefined;
    if (!target || kindOf(target) !== "domain-event") {
      throw new BatchInputError(`sticky ${index} links to no earlier domain event`);
    }
    item.event = event as number;
  }
  return item;
}

function parseLane(raw: unknown, index: number, keys: Set<string>): BatchLane {
  const what = `lane ${index}`;
  if (!isPlainObject(raw)) throw new BatchInputError(`${what} is not an object`);
  onlyFields(raw, ["key", "name", "y", "height"], what);
  const lane: BatchLane = { name: readName(raw.name, what) };
  if (raw.key !== undefined) lane.key = readKey(raw.key, what, keys);
  if (raw.y !== undefined) lane.y = readCoordinate(raw.y, what);
  if (raw.height !== undefined) lane.height = readSize(raw.height, what);
  return lane;
}

function parseFrame(raw: unknown, index: number, keys: Set<string>, stickyKeys: ReadonlySet<string>): BatchFrame {
  const what = `frame ${index}`;
  if (!isPlainObject(raw)) throw new BatchInputError(`${what} is not an object`);
  onlyFields(raw, ["key", "name", "x", "y", "width", "height", "around"], what);
  const frame: BatchFrame = { name: readName(raw.name, what) };
  if (raw.key !== undefined) frame.key = readKey(raw.key, what, keys);
  if (raw.around !== undefined) {
    const around = raw.around;
    if (!Array.isArray(around) || around.length === 0 || around.length > MAX_BATCH_STICKIES) {
      throw new BatchInputError(`${what} needs around as a list of sticky keys`);
    }
    for (const key of around) {
      if (typeof key !== "string" || !stickyKeys.has(key)) throw new BatchInputError(`${what} names a sticky key the batch lacks`);
    }
    frame.around = around as string[];
  }
  const placed = raw.x !== undefined || raw.y !== undefined;
  if (placed) {
    if (raw.x === undefined || raw.y === undefined) throw new BatchInputError(`${what} needs both x and y`);
    frame.x = readCoordinate(raw.x, what);
    frame.y = readCoordinate(raw.y, what);
  }
  if (!placed && frame.around === undefined) throw new BatchInputError(`${what} needs x and y or around`);
  if (raw.width !== undefined) frame.width = readSize(raw.width, what);
  if (raw.height !== undefined) frame.height = readSize(raw.height, what);
  return frame;
}

function parseConnector(raw: unknown, index: number, stickyKeys: ReadonlySet<string>): BatchConnector {
  const what = `connector ${index}`;
  if (!isPlainObject(raw)) throw new BatchInputError(`${what} is not an object`);
  onlyFields(raw, ["from", "to"], what);
  const ends = [raw.from, raw.to].map((end) => {
    if (typeof end !== "string" || !(stickyKeys.has(end) || UUID_PATTERN.test(end))) {
      throw new BatchInputError(`${what} names an end that is neither a sticky key of the batch nor a sticky id`);
    }
    return stickyKeys.has(end) ? end : end.toLowerCase();
  });
  if (ends[0] === ends[1]) throw new BatchInputError(`${what} joins a sticky to itself`);
  return { from: ends[0]!, to: ends[1]! };
}

const BATCH_FIELDS = ["stickies", "lanes", "frames", "connectors", "layout"];

/** Parses a batch body: `{ stickies?, lanes?, frames?, connectors?, layout? }`. It needs at least one object. */
export function parseStickyBatch(body: unknown): StickyBatch {
  if (!isPlainObject(body)) throw new BatchInputError("body is not an object");
  for (const key of Object.keys(body)) {
    if (!BATCH_FIELDS.includes(key)) throw new BatchInputError(`unknown field ${key.slice(0, 64)}`);
  }
  const layout = body.layout ?? "timeline";
  if (layout !== "timeline" && layout !== "none") throw new BatchInputError("layout is not timeline or none");
  const rawStickies = readList(body, "stickies", MAX_BATCH_STICKIES);
  const rawLanes = readList(body, "lanes", MAX_BATCH_LANES);
  const rawFrames = readList(body, "frames", MAX_BATCH_FRAMES);
  const rawConnectors = readList(body, "connectors", MAX_BATCH_CONNECTORS);
  if (rawStickies.length + rawLanes.length + rawFrames.length + rawConnectors.length === 0) {
    throw new BatchInputError("the batch holds no sticky, lane, frame, or connector");
  }
  const keys = new Set<string>();
  const lanes = rawLanes.map((raw, index) => parseLane(raw, index, keys));
  const stickies: BatchItem[] = [];
  rawStickies.forEach((raw, index) => stickies.push(parseItem(raw, index, layout, stickies, keys)));
  const stickyKeys = new Set(stickies.flatMap((item) => (item.key === undefined ? [] : [item.key])));
  const frames = rawFrames.map((raw, index) => parseFrame(raw, index, keys, stickyKeys));
  const connectors = rawConnectors.map((raw, index) => parseConnector(raw, index, stickyKeys));
  return { layout, stickies, lanes, frames, connectors };
}

/** One row group of the layout: a lane of the batch, a lane on the board, or the main row. */
type Band = {
  /** The room from the event row's top up to the top of the highest sticky above an event. */
  above: number;
  /** The room from the event row's top down to the foot of the lowest event or sticky below one. */
  below: number;
  /** How many loose stickies run in the band's loose row, and the tallest of them. */
  loose: number;
  looseHeight: number;
  /** The y of the event row, set once the band is placed. */
  eventY: number;
};

function bandOf(bands: Map<string, Band>, id: string): Band {
  let band = bands.get(id);
  if (!band) {
    band = { above: 0, below: 0, loose: 0, looseHeight: 0, eventY: 0 };
    bands.set(id, band);
  }
  return band;
}

/** How far below the event row a band's loose row sits. The main row keeps it past the tidy's reach. */
function looseOffset(band: Band, main: boolean): number {
  const clear = band.below === 0 ? 0 : band.below + BATCH_GAP;
  return main ? Math.max(MAIN_LOOSE_OFFSET, clear) : clear;
}

/** The height a lane needs for its stickies above, the event row, its stickies below, and a loose row. */
function bandHeight(band: Band): number {
  const foot = band.loose > 0 ? looseOffset(band, false) + band.looseHeight : band.below;
  const extent = band.above + foot;
  if (extent === 0) return DEFAULT_LANE_HEIGHT;
  return Math.max(FITTED_LANE_HEIGHT, 2 * BATCH_LANE_PADDING + extent);
}

type Existing = {
  stickies: readonly (Pick<Sticky, "kind" | "x" | "y"> & Partial<Pick<Sticky, "pivotal">>)[];
  lanes: readonly Pick<Lane, "name" | "y" | "height">[];
};

/**
 * Places each object of a batch (ADR-0194, ADR-0197, ADR-0200). Events run left to right in body
 * order, after the rightmost event on the board, so time runs across every lane. Each event's column
 * is as wide as its widest sticky plus BATCH_GAP. Each lane is a row: its events sit on one line, with
 * people and systems stacked above and every other linked kind below, each by its own height plus
 * BATCH_GAP. A pivotal event's stickies below go into a clear column after it, so its line runs clear.
 * Unlinked stickies that are not events run in a loose row at the bottom of their band. A glossary
 * sticky with no lane and no event runs in a row below the whole flow (ADR-0202). New lanes fit
 * their stickies and stack below the lanes and stickies on the board. A given x and y stay as they
 * are. With a seed, every other sticky then moves by its seeded offset, so the wall looks hand-placed.
 */
export function layoutBatch(
  existing: Existing,
  batch: Pick<StickyBatch, "stickies" | "lanes">,
  options: { seed?: string } = {},
): { stickies: { x: number; y: number }[]; lanes: { y: number; height: number }[] } {
  const events = existing.stickies.filter((sticky) => sticky.kind === "domain-event");
  const rightmost = events.reduce<(typeof events)[number] | null>(
    (best, sticky) => (best === null || sticky.x > best.x ? sticky : best),
    null,
  );
  const startX = rightmost ? rightmost.x + stickySize(rightmost).width + BATCH_GAP : 0;
  const mainY = rightmost ? rightmost.y : 0;
  const laneKeys = new Map(batch.lanes.flatMap((lane, index) => (lane.key === undefined ? [] : [[lane.key, index] as const])));
  const laneNames = new Map(batch.lanes.map((lane, index) => [lane.name, index] as const));
  const boardLanes = new Map(existing.lanes.map((lane) => [lane.name, lane] as const));

  /** The band id of a sticky's own lane: `b{index}` for a batch lane, `o{name}` for a board lane, or `main`. */
  function bandId(lane: string | undefined): string {
    if (lane === undefined) return "main";
    const index = laneKeys.get(lane) ?? laneNames.get(lane);
    if (index !== undefined) return `b${index}`;
    if (boardLanes.has(lane)) return `o${lane}`;
    throw new BatchInputError(`no lane of the batch or the board is named ${lane.slice(0, 80)}`);
  }

  // First pass: bands, the stacks on each event, and the room each band needs.
  const bands = new Map<string, Band>();
  batch.lanes.forEach((_, index) => bandOf(bands, `b${index}`));
  type Plan =
    | { place: "fixed" }
    | { place: "event"; band: string }
    | { place: "stacked"; band: string; anchor: number; side: "above" | "below"; offset: number }
    | { place: "loose"; band: string; offset: number }
    | { place: "glossary"; offset: number };
  const plans: Plan[] = [];
  const sizes = batch.stickies.map((item) => stickySize(item));
  /** Per event index: the room its stacks fill so far, and the widest sticky of each stack. */
  const stacks = new Map<number, { above: number; below: number; aboveWidth: number; belowWidth: number }>();
  const looseX = new Map<string, number>();
  let glossaryX = 0;
  batch.stickies.forEach((item, index) => {
    const size = sizes[index]!;
    if (item.x !== undefined && item.y !== undefined) {
      plans.push({ place: "fixed" });
      return;
    }
    // A term with no lane and no event goes below the whole flow (ADR-0202).
    if (kindOf(item) === "glossary" && item.lane === undefined && item.event === undefined) {
      plans.push({ place: "glossary", offset: glossaryX });
      glossaryX += size.width + BATCH_GAP;
      return;
    }
    if (kindOf(item) === "domain-event") {
      const id = bandId(item.lane);
      const band = bandOf(bands, id);
      band.below = Math.max(band.below, size.height);
      stacks.set(index, { above: 0, below: size.height + BATCH_GAP, aboveWidth: 0, belowWidth: 0 });
      plans.push({ place: "event", band: id });
      return;
    }
    if (item.event !== undefined) {
      const anchorPlan = plans[item.event]!;
      const id = anchorPlan.place === "event" ? anchorPlan.band : "fixed";
      const band = bandOf(bands, id);
      let stack = stacks.get(item.event);
      if (!stack) {
        // The event has its own x and y, so its stack starts at its own size.
        stack = { above: 0, below: sizes[item.event]!.height + BATCH_GAP, aboveWidth: 0, belowWidth: 0 };
        stacks.set(item.event, stack);
      }
      if (ABOVE_KINDS.has(kindOf(item))) {
        stack.above += size.height + BATCH_GAP;
        stack.aboveWidth = Math.max(stack.aboveWidth, size.width);
        band.above = Math.max(band.above, stack.above);
        plans.push({ place: "stacked", band: id, anchor: item.event, side: "above", offset: -stack.above });
      } else {
        const offset = stack.below;
        stack.below += size.height + BATCH_GAP;
        stack.belowWidth = Math.max(stack.belowWidth, size.width);
        band.below = Math.max(band.below, offset + size.height);
        plans.push({ place: "stacked", band: id, anchor: item.event, side: "below", offset });
      }
      return;
    }
    const id = bandId(item.lane);
    const band = bandOf(bands, id);
    const offset = looseX.get(id) ?? 0;
    looseX.set(id, offset + size.width + BATCH_GAP);
    band.loose += 1;
    band.looseHeight = Math.max(band.looseHeight, size.height);
    plans.push({ place: "loose", band: id, offset });
  });

  // Columns: each event takes the width of its widest sticky. A pivotal event with stickies below
  // takes a clear column for them after its own.
  const columnX = new Map<number, number>();
  let cursor = startX;
  plans.forEach((plan, index) => {
    if (plan.place !== "event") return;
    const item = batch.stickies[index]!;
    const stack = stacks.get(index)!;
    const pivotal = item.pivotal === true;
    columnX.set(index, cursor);
    cursor += Math.max(sizes[index]!.width, stack.aboveWidth, pivotal ? 0 : stack.belowWidth) + BATCH_GAP;
    if (pivotal && stack.belowWidth > 0) cursor += stack.belowWidth + BATCH_GAP;
  });

  // Second pass: place the bands. The main row stays on the board's event row.
  const main = bands.get("main");
  let bottom = Number.NEGATIVE_INFINITY;
  for (const lane of existing.lanes) bottom = Math.max(bottom, lane.y + lane.height);
  for (const sticky of existing.stickies) bottom = Math.max(bottom, sticky.y + stickySize(sticky).height);
  if (main) {
    main.eventY = mainY;
    const foot = main.loose > 0 ? looseOffset(main, true) + main.looseHeight : main.below;
    bottom = Math.max(bottom, mainY + foot);
  }
  for (const [id, band] of bands) {
    if (!id.startsWith("o")) continue;
    const lane = boardLanes.get(id.slice(1))!;
    const room = lane.height - bandHeight(band);
    band.eventY = lane.y + BATCH_LANE_PADDING + band.above + Math.max(0, room / 2);
  }
  const lanes: { y: number; height: number }[] = [];
  let next = Number.isFinite(bottom) ? bottom + BATCH_LANE_GAP : 0;
  batch.lanes.forEach((lane, index) => {
    const band = bands.get(`b${index}`)!;
    const height = lane.height ?? bandHeight(band);
    const top = lane.y ?? next;
    band.eventY = top + BATCH_LANE_PADDING + band.above;
    if (lane.y === undefined) next = top + height + BATCH_LANE_GAP;
    lanes.push({ y: top, height });
  });

  // The glossary row runs below every lane and sticky, past the tidy's reach of the event row. Its
  // margin covers the largest offset up, so a term never moves into a lane.
  let foot = bottom;
  for (const lane of lanes) foot = Math.max(foot, lane.y + lane.height);
  const glossaryY = Math.max(
    Number.isFinite(foot) ? foot + BATCH_GAP + BATCH_JITTER_Y : Number.NEGATIVE_INFINITY,
    mainY + MAIN_LOOSE_OFFSET + BATCH_JITTER_Y,
  );

  // Third pass: place each sticky in its band, then move it by its seeded offset.
  const spots: { x: number; y: number }[] = [];
  batch.stickies.forEach((item, index) => {
    const plan = plans[index]!;
    if (plan.place === "fixed") {
      spots.push({ x: item.x!, y: item.y! });
      return;
    }
    if (plan.place === "event") {
      spots.push({ x: columnX.get(index)!, y: bands.get(plan.band)!.eventY });
      return;
    }
    if (plan.place === "stacked") {
      const anchorItem = batch.stickies[plan.anchor]!;
      const anchor = spots[plan.anchor]!;
      // A pivotal event's line runs down from its sticky, so its stickies below take the clear column.
      const clear = plan.side === "below" && anchorItem.pivotal === true;
      const x = clear ? anchor.x + sizes[plan.anchor]!.width + BATCH_GAP : anchor.x;
      spots.push({ x, y: anchor.y + plan.offset });
      return;
    }
    if (plan.place === "glossary") {
      spots.push({ x: startX + plan.offset, y: glossaryY });
      return;
    }
    const band = bands.get(plan.band)!;
    spots.push({ x: startX + plan.offset, y: band.eventY + looseOffset(band, plan.band === "main") });
  });
  const seed = options.seed;
  if (seed !== undefined) {
    batch.stickies.forEach((item, index) => {
      if (plans[index]!.place === "fixed") return;
      const { dx, dy } = seededOffset(seed, index);
      spots[index] = { x: spots[index]!.x + dx, y: spots[index]!.y + dy };
    });
  }
  return { stickies: spots, lanes };
}

/** The timeline layout of the stickies alone, with no lanes (ADR-0194). */
export function layoutTimeline(
  existing: readonly Pick<Sticky, "kind" | "x" | "y">[],
  items: readonly BatchItem[],
): { x: number; y: number }[] {
  return layoutBatch({ stickies: existing, lanes: [] }, { stickies: [...items], lanes: [] }).stickies;
}

function exceeds(root: Y.Map<Y.Map<unknown>>, cap: number, adding: number): boolean {
  return adding > 0 && root.size + adding > cap;
}

/** Sets the batch marks on one stored object. */
function mark(root: Y.Map<Y.Map<unknown>>, id: string, marks: { author: string; batch: string }): void {
  const entry = root.get(id);
  entry?.set("batch", marks.batch);
  entry?.set("author", marks.author);
}

/**
 * Lays out a parsed batch against the board and writes every object in one transaction, each with
 * the author and the batch id (ADR-0197). It throws a BatchInputError for a lane or a connector end
 * that the board does not hold, and a cap error at a cap, and then writes nothing.
 */
export function applyStickyBatch(doc: Y.Doc, batch: StickyBatch, marks: { author: string; batch: string }): BatchResult {
  if (exceedsCanvasCap(doc, batch.stickies.length)) throw new CanvasFullError();
  if (exceeds(lanesOf(doc), MAX_CANVAS_LANES, batch.lanes.length)) throw new BoardObjectsFullError("lanes", MAX_CANVAS_LANES);
  if (exceeds(framesOf(doc), MAX_CANVAS_FRAMES, batch.frames.length)) throw new BoardObjectsFullError("frames", MAX_CANVAS_FRAMES);
  if (exceeds(connectorsOf(doc), MAX_CANVAS_CONNECTORS, batch.connectors.length)) {
    throw new BoardObjectsFullError("connectors", MAX_CANVAS_CONNECTORS);
  }
  const stickies = stickiesOf(doc);
  for (const connector of batch.connectors) {
    for (const end of [connector.from, connector.to]) {
      if (UUID_PATTERN.test(end) && !batch.stickies.some((item) => item.key === end) && !stickies.has(end)) {
        throw new BatchInputError("a connector names a sticky that the board does not hold");
      }
    }
  }
  const spots =
    batch.layout === "none" && batch.lanes.every((lane) => lane.y !== undefined)
      ? { stickies: batch.stickies.map((item) => ({ x: item.x ?? 0, y: item.y ?? 0 })), lanes: batch.lanes.map((lane) => ({ y: lane.y!, height: lane.height ?? DEFAULT_LANE_HEIGHT })) }
      : layoutBatch({ stickies: listStickies(doc), lanes: listLanes(doc) }, batch, { seed: marks.batch });
  const result: BatchResult = { stickies: [], lanes: [], frames: [], connectors: [] };
  doc.transact(() => {
    batch.lanes.forEach((input, index) => {
      const spot = spots.lanes[index]!;
      const lane = addLane(doc, { name: input.name, y: spot.y, height: spot.height });
      mark(lanesOf(doc), lane.id, marks);
      result.lanes.push({ ...lane, ...marks, ...(input.key === undefined ? {} : { key: input.key }) });
    });
    const byKey = new Map<string, Sticky>();
    batch.stickies.forEach((input, index) => {
      const { event, key, lane, ...fields } = input;
      void lane;
      const spot = spots.stickies[index]!;
      const sticky = addSticky(doc, { ...fields, x: spot.x, y: spot.y, author: marks.author });
      stickies.get(sticky.id)?.set("batch", marks.batch);
      // The link to an earlier event of the batch stays on the sticky, so readers need not guess it (ADR-0202).
      const linked = event === undefined ? undefined : result.stickies[event]?.id;
      if (linked !== undefined) stickies.get(sticky.id)?.set("event", linked);
      const written = {
        ...sticky,
        batch: marks.batch,
        ...(linked === undefined ? {} : { event: linked }),
        ...(key === undefined ? {} : { key }),
      };
      if (key !== undefined) byKey.set(key, written);
      result.stickies.push(written);
    });
    for (const input of batch.frames) {
      let box = { x: input.x ?? 0, y: input.y ?? 0, width: input.width, height: input.height };
      if (input.around !== undefined && input.x === undefined) {
        const inside = input.around.map((key) => byKey.get(key)!);
        const left = Math.min(...inside.map((s) => s.x)) - BATCH_FRAME_PADDING;
        const top = Math.min(...inside.map((s) => s.y)) - BATCH_FRAME_PADDING;
        const right = Math.max(...inside.map((s) => s.x + stickySize(s).width)) + BATCH_FRAME_PADDING;
        const lower = Math.max(...inside.map((s) => s.y + stickySize(s).height)) + BATCH_FRAME_PADDING;
        box = { x: left, y: top, width: input.width ?? right - left, height: input.height ?? lower - top };
      }
      const stored = addFrame(doc, {
        name: input.name,
        x: box.x,
        y: box.y,
        ...(box.width === undefined ? {} : { width: box.width }),
        ...(box.height === undefined ? {} : { height: box.height }),
      });
      mark(framesOf(doc), stored.id, marks);
      result.frames.push({ ...stored, ...marks, ...(input.key === undefined ? {} : { key: input.key }) });
    }
    for (const input of batch.connectors) {
      const from = byKey.get(input.from)?.id ?? input.from;
      const to = byKey.get(input.to)?.id ?? input.to;
      const held = connectorsOf(doc).size;
      const connector = addConnector(doc, { from, to });
      // A pair already joined keeps the connector it had, with no batch mark.
      if (connectorsOf(doc).size > held) {
        mark(connectorsOf(doc), connector.id, marks);
        result.connectors.push({ ...connector, ...marks });
      } else {
        result.connectors.push(connector);
      }
    }
  });
  return result;
}

/** One agent batch on the board, for the history panel and the summary (ADR-0197). */
export type AgentBatchInfo = {
  batch: string;
  author: string | undefined;
  /** The creation time of the batch's newest object. */
  newest: number;
  stickies: number;
  lanes: number;
  frames: number;
  connectors: number;
  /** What the batch moved that it did not add, such as an agent's tidy (ADR-0202). */
  moved: { stickies: number; lanes: number; frames: number };
  /** The ids of the batch's stickies and the stickies it moved, so Show can frame them. */
  stickyIds: string[];
};

function batchEntries(root: Y.Map<Y.Map<unknown>>): { batch: string; author: unknown; createdAt: number; id: string }[] {
  const entries: { batch: string; author: unknown; createdAt: number; id: string }[] = [];
  for (const [id, entry] of root) {
    if (!(entry instanceof Y.Map)) continue;
    const batch = entry.get("batch");
    if (!isBatchId(batch)) continue;
    const createdAt = entry.get("createdAt");
    entries.push({ batch, author: entry.get("author"), createdAt: typeof createdAt === "number" ? createdAt : 0, id });
  }
  return entries;
}

/** Every agent batch on the board, newest first, with its author and what it holds. */
export function listAgentBatches(doc: Y.Doc): AgentBatchInfo[] {
  const byId = new Map<string, AgentBatchInfo>();
  const roots: [Y.Map<Y.Map<unknown>>, "stickies" | "lanes" | "frames" | "connectors"][] = [
    [stickiesOf(doc), "stickies"],
    [lanesOf(doc), "lanes"],
    [framesOf(doc), "frames"],
    [connectorsOf(doc), "connectors"],
  ];
  for (const [root, field] of roots) {
    for (const entry of batchEntries(root)) {
      let info = byId.get(entry.batch);
      if (!info) {
        info = {
          batch: entry.batch,
          author: undefined,
          newest: 0,
          stickies: 0,
          lanes: 0,
          frames: 0,
          connectors: 0,
          moved: { stickies: 0, lanes: 0, frames: 0 },
          stickyIds: [],
        };
        byId.set(entry.batch, info);
      }
      info[field] += 1;
      info.newest = Math.max(info.newest, entry.createdAt);
      if (info.author === undefined && typeof entry.author === "string") info.author = entry.author;
      if (field === "stickies") info.stickyIds.push(entry.id);
    }
  }
  // A batch that moved objects, such as an agent's tidy, lists with what it moved (ADR-0202).
  for (const record of listMoveRecords(doc)) {
    let info = byId.get(record.batch);
    if (!info) {
      info = {
        batch: record.batch,
        author: record.author,
        newest: 0,
        stickies: 0,
        lanes: 0,
        frames: 0,
        connectors: 0,
        moved: { stickies: 0, lanes: 0, frames: 0 },
        stickyIds: [],
      };
      byId.set(record.batch, info);
    }
    info.newest = Math.max(info.newest, record.createdAt);
    if (info.author === undefined) info.author = record.author;
    for (const place of record.places) {
      info.moved[place.root] += 1;
      if (place.root === "stickies" && !info.stickyIds.includes(place.id)) info.stickyIds.push(place.id);
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.newest - a.newest || (a.batch < b.batch ? -1 : 1));
}

/** The sticky ids of each batch, by batch id, in creation order. */
export function batchesOf(doc: Y.Doc): Map<string, string[]> {
  const batches = new Map<string, string[]>();
  for (const sticky of listStickies(doc)) {
    if (sticky.batch === undefined) continue;
    const ids = batches.get(sticky.batch) ?? [];
    ids.push(sticky.id);
    batches.set(sticky.batch, ids);
  }
  return batches;
}

/**
 * Undoes a batch: puts back what it moved, deletes its stickies, lanes, frames, and connectors, and
 * every connector that touches its stickies, in one transaction. Returns how many objects it touched.
 */
export function undoBatch(doc: Y.Doc, batch: string): number {
  const roots = [stickiesOf(doc), lanesOf(doc), framesOf(doc), connectorsOf(doc)];
  const doomed = roots.map((root) => batchEntries(root).filter((entry) => entry.batch === batch).map((entry) => entry.id));
  const moves = listMoveRecords(doc).find((record) => record.batch === batch);
  const count = doomed.reduce((sum, ids) => sum + ids.length, 0) + (moves?.places.length ?? 0);
  if (count === 0 && !moves) return 0;
  doc.transact(() => {
    // The moves go back first, so a sticky the batch both moved and added still goes (ADR-0202).
    if (moves) restoreMoves(doc, batch);
    const [stickyIds, laneIds, frameIds, connectorIds] = doomed;
    for (const id of connectorIds!) connectorsOf(doc).delete(id);
    for (const id of laneIds!) lanesOf(doc).delete(id);
    for (const id of frameIds!) framesOf(doc).delete(id);
    for (const id of stickyIds!) deleteSticky(doc, id);
  });
  return count;
}

/** Adds placed stickies in one transaction, each with the author and the batch id. */
export function addStickyBatch(
  doc: Y.Doc,
  items: readonly (Omit<BatchItem, "x" | "y" | "event"> & { x: number; y: number; event?: number })[],
  marks: { author: string; batch: string },
): Sticky[] {
  return applyStickyBatch(doc, { layout: "none", stickies: items.map((item) => ({ ...item })), lanes: [], frames: [], connectors: [] }, marks)
    .stickies;
}

/** True when the value can be a batch id. */
export function isBatchId(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}
