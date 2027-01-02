/**
 * Connector routes (ADR-0244). One function works out the points of a straight, elbow, or curved
 * connector from its two end boxes and the boxes around them. The page and the board image both call
 * it, so every reader draws the same route, and no store holds one.
 */
import { connectorArrow, connectorStyle, type Connector } from "./boardObjects";

export type RoutePoint = { x: number; y: number };
export type RouteBox = { x: number; y: number; width: number; height: number };
/** An arrowhead: its tip, and the direction the line runs into the tip, in radians. */
export type RouteHead = { at: RoutePoint; angle: number };
/**
 * A route. With `curve` false the points form a polyline. With `curve` true they are the start, the two
 * control points, and the end of one cubic Bezier curve.
 */
export type ConnectorRoute = { points: RoutePoint[]; curve: boolean; label: RoutePoint; heads: RouteHead[] };

/** The gap an elbow keeps from each box, in canvas pixels. */
export const ROUTE_MARGIN = 16;
/** How far past its two ends an elbow looks for boxes in its way. */
export const ROUTE_CORRIDOR = 200;
/** The most boxes one elbow route goes around, nearest first. */
export const MAX_ROUTE_OBSTACLES = 60;
/** The cost of one bend, in pixels of length. */
export const ROUTE_BEND_COST = 40;

type Side = 0 | 1 | 2 | 3;
/** The outward normal of each side: right, down, left, up. */
const NORMALS: readonly RoutePoint[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

const centre = (box: RouteBox): RoutePoint => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

/** The point where the line from the box centre toward a point leaves the box. */
function edgeToward(box: RouteBox, toward: RoutePoint): RoutePoint {
  const c = centre(box);
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  if (dx === 0 && dy === 0) return c;
  const t = Math.min(dx === 0 ? Infinity : box.width / 2 / Math.abs(dx), dy === 0 ? Infinity : box.height / 2 / Math.abs(dy));
  return { x: c.x + dx * t, y: c.y + dy * t };
}

/** The middle of one side of a box. */
function port(box: RouteBox, side: Side): RoutePoint {
  const c = centre(box);
  const n = NORMALS[side]!;
  return { x: c.x + (n.x * box.width) / 2, y: c.y + (n.y * box.height) / 2 };
}

const angleOf = (from: RoutePoint, to: RoutePoint) => Math.atan2(to.y - from.y, to.x - from.x);

function headsOf(arrow: ReturnType<typeof connectorArrow>, start: RouteHead, end: RouteHead): RouteHead[] {
  if (arrow === "none") return [];
  if (arrow === "start") return [start];
  if (arrow === "both") return [start, end];
  return [end];
}

/** The point halfway along a polyline, by length. */
function halfway(points: readonly RoutePoint[]): RoutePoint {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) total += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  let left = total / 2;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (length >= left && length > 0) return { x: a.x + ((b.x - a.x) * left) / length, y: a.y + ((b.y - a.y) * left) / length };
    left -= length;
  }
  return points[0] ?? { x: 0, y: 0 };
}

/** Whether the centres lie further apart across than down, measured against the box sizes. */
function across(from: RouteBox, to: RouteBox): boolean {
  const a = centre(from);
  const b = centre(to);
  const gapX = Math.abs(b.x - a.x) - (from.width + to.width) / 2;
  const gapY = Math.abs(b.y - a.y) - (from.height + to.height) / 2;
  return gapX >= gapY;
}

/** The sides that face each other: the start box's side toward the end box, and the end box's side toward the start. */
function facingSides(from: RouteBox, to: RouteBox): [Side, Side] {
  const a = centre(from);
  const b = centre(to);
  if (across(from, to)) return b.x >= a.x ? [0, 2] : [2, 0];
  return b.y >= a.y ? [1, 3] : [3, 1];
}

function straightRoute(from: RouteBox, to: RouteBox): RoutePoint[] {
  return [edgeToward(from, centre(to)), edgeToward(to, centre(from))];
}

function curvedRoute(from: RouteBox, to: RouteBox): RoutePoint[] {
  const [startSide, endSide] = facingSides(from, to);
  const start = port(from, startSide);
  const end = port(to, endSide);
  const pull = Math.max(40, Math.hypot(end.x - start.x, end.y - start.y) / 2.5);
  const a = NORMALS[startSide]!;
  const b = NORMALS[endSide]!;
  return [start, { x: start.x + a.x * pull, y: start.y + a.y * pull }, { x: end.x + b.x * pull, y: end.y + b.y * pull }, end];
}

/** The point of a cubic Bezier curve at t. */
function bezierAt(points: readonly RoutePoint[], t: number): RoutePoint {
  const [p0, p1, p2, p3] = points as [RoutePoint, RoutePoint, RoutePoint, RoutePoint];
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

/** A plain three-segment elbow between the facing sides, with no look at other boxes. */
function plainElbow(from: RouteBox, to: RouteBox): RoutePoint[] {
  const [startSide, endSide] = facingSides(from, to);
  const start = port(from, startSide);
  const end = port(to, endSide);
  if (startSide === 0 || startSide === 2) {
    const mx = (start.x + end.x) / 2;
    return simplify([start, { x: mx, y: start.y }, { x: mx, y: end.y }, end]);
  }
  const my = (start.y + end.y) / 2;
  return simplify([start, { x: start.x, y: my }, { x: end.x, y: my }, end]);
}

/** Drops repeated points and the middle point of three in a line. */
function simplify(points: readonly RoutePoint[]): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (const point of points) {
    const last = out.at(-1);
    if (last && Math.abs(last.x - point.x) < 0.01 && Math.abs(last.y - point.y) < 0.01) continue;
    const before = out.at(-2);
    if (last && before) {
      const sameX = Math.abs(before.x - last.x) < 0.01 && Math.abs(last.x - point.x) < 0.01;
      const sameY = Math.abs(before.y - last.y) < 0.01 && Math.abs(last.y - point.y) < 0.01;
      if (sameX || sameY) out.pop();
    }
    out.push(point);
  }
  return out;
}

const grow = (box: RouteBox, by: number): RouteBox => ({ x: box.x - by, y: box.y - by, width: box.width + by * 2, height: box.height + by * 2 });
const meets = (a: RouteBox, b: RouteBox) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** The boxes an elbow goes around: those in the corridor that touch neither end, the nearest MAX_ROUTE_OBSTACLES. */
export function routeObstacles(from: RouteBox, to: RouteBox, boxes: readonly RouteBox[]): RouteBox[] {
  const left = Math.min(from.x, to.x);
  const top = Math.min(from.y, to.y);
  const corridor = grow(
    { x: left, y: top, width: Math.max(from.x + from.width, to.x + to.width) - left, height: Math.max(from.y + from.height, to.y + to.height) - top },
    ROUTE_CORRIDOR,
  );
  const mid = centre(corridor);
  const a = grow(from, ROUTE_MARGIN);
  const b = grow(to, ROUTE_MARGIN);
  const near = boxes.filter((box) => meets(box, corridor) && !meets(box, a) && !meets(box, b));
  if (near.length <= MAX_ROUTE_OBSTACLES) return near;
  const distance = (box: RouteBox) => {
    const c = centre(box);
    return Math.abs(c.x - mid.x) + Math.abs(c.y - mid.y);
  };
  return near
    .map((box) => [box, distance(box)] as const)
    .sort((p, q) => p[1] - q[1])
    .slice(0, MAX_ROUTE_OBSTACLES)
    .map(([box]) => box);
}

/** A binary min-heap of node states keyed by cost. */
class Heap {
  private keys: number[] = [];
  private values: number[] = [];
  get size(): number {
    return this.keys.length;
  }
  push(key: number, value: number): void {
    const { keys, values } = this;
    keys.push(key);
    values.push(value);
    let i = keys.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (keys[parent]! <= key) break;
      keys[i] = keys[parent]!;
      values[i] = values[parent]!;
      i = parent;
    }
    keys[i] = key;
    values[i] = value;
  }
  pop(): number {
    const { keys, values } = this;
    const top = values[0]!;
    const lastKey = keys.pop()!;
    const lastValue = values.pop()!;
    if (keys.length > 0) {
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        let mk = lastKey;
        if (l < keys.length && keys[l]! < mk) {
          m = l;
          mk = keys[l]!;
        }
        if (r < keys.length && keys[r]! < mk) m = r;
        if (m === i) break;
        keys[i] = keys[m]!;
        values[i] = values[m]!;
        i = m;
      }
      keys[i] = lastKey;
      values[i] = lastValue;
    }
    return top;
  }
}

const sortedUnique = (values: number[]) => [...new Set(values.map((v) => Math.round(v * 100) / 100))].sort((a, b) => a - b);

/**
 * An elbow route around the obstacles (ADR-0244): A* on the grid of the grown obstacle edges and the
 * side ports, searching from every side of the start box to every side of the end box, with a cost for
 * each bend. Gives null when no way exists.
 */
function routedElbow(from: RouteBox, to: RouteBox, obstacles: readonly RouteBox[]): RoutePoint[] | null {
  const walls = [...obstacles.map((box) => grow(box, ROUTE_MARGIN)), grow(from, ROUTE_MARGIN), grow(to, ROUTE_MARGIN)];
  const sides: Side[] = [0, 1, 2, 3];
  const stub = (box: RouteBox, side: Side) => {
    const p = port(box, side);
    const n = NORMALS[side]!;
    return { x: p.x + n.x * ROUTE_MARGIN, y: p.y + n.y * ROUTE_MARGIN };
  };
  const starts = sides.map((side) => stub(from, side));
  const ends = sides.map((side) => stub(to, side));
  const xs = sortedUnique([
    ...walls.flatMap((w) => [w.x, w.x + w.width]),
    ...starts.map((p) => p.x),
    ...ends.map((p) => p.x),
    (centre(from).x + centre(to).x) / 2,
  ]);
  const ys = sortedUnique([
    ...walls.flatMap((w) => [w.y, w.y + w.height]),
    ...starts.map((p) => p.y),
    ...ends.map((p) => p.y),
    (centre(from).y + centre(to).y) / 2,
  ]);
  const nx = xs.length;
  const ny = ys.length;
  const indexX = new Map(xs.map((x, i) => [x, i]));
  const indexY = new Map(ys.map((y, i) => [y, i]));
  const key = (p: RoutePoint) => (indexX.get(Math.round(p.x * 100) / 100)! * ny + indexY.get(Math.round(p.y * 100) / 100)!);

  // 0 unknown, 1 open, 2 blocked.
  const blocked = new Uint8Array(nx * ny);
  const isBlocked = (node: number): boolean => {
    const state = blocked[node]!;
    if (state !== 0) return state === 2;
    const x = xs[Math.floor(node / ny)]!;
    const y = ys[node % ny]!;
    const inside = walls.some((w) => w.x < x && x < w.x + w.width && w.y < y && y < w.y + w.height);
    blocked[node] = inside ? 2 : 1;
    return inside;
  };
  const crosses = (ax: number, ay: number, bx: number, by: number): boolean => {
    const x0 = Math.min(ax, bx);
    const x1 = Math.max(ax, bx);
    const y0 = Math.min(ay, by);
    const y1 = Math.max(ay, by);
    for (const w of walls) {
      if (ay === by) {
        if (w.y < ay && ay < w.y + w.height && w.x < x1 && x0 < w.x + w.width) return true;
      } else if (w.x < ax && ax < w.x + w.width && w.y < y1 && y0 < w.y + w.height) return true;
    }
    return false;
  };

  const goal = new Map<number, Side>();
  ends.forEach((p, side) => goal.set(key(p), side as Side));
  const heuristic = (node: number) => {
    const x = xs[Math.floor(node / ny)]!;
    const y = ys[node % ny]!;
    let best = Infinity;
    for (const p of ends) best = Math.min(best, Math.abs(p.x - x) + Math.abs(p.y - y));
    return best;
  };
  // A state is a node and the direction the path arrived in.
  const stateCount = nx * ny * 4;
  const cost = new Float64Array(stateCount).fill(Infinity);
  const previous = new Int32Array(stateCount).fill(-1);
  const heap = new Heap();
  starts.forEach((p, side) => {
    const node = key(p);
    if (isBlocked(node)) return;
    const state = node * 4 + side;
    cost[state] = ROUTE_MARGIN;
    heap.push(ROUTE_MARGIN + heuristic(node), state);
  });
  let best = -1;
  let bestCost = Infinity;
  while (heap.size > 0) {
    const state = heap.pop();
    const node = state >> 2;
    const dir = (state & 3) as Side;
    const here = cost[state]!;
    if (here + heuristic(node) >= bestCost) break;
    const endSide = goal.get(node);
    if (endSide !== undefined) {
      // The last leg runs into the end box, against the side's normal.
      const into = ((endSide + 2) % 4) as Side;
      const total = here + ROUTE_MARGIN + (dir === into ? 0 : dir === endSide ? ROUTE_BEND_COST * 2 : ROUTE_BEND_COST);
      if (total < bestCost) {
        bestCost = total;
        best = state;
      }
    }
    const ix = Math.floor(node / ny);
    const iy = node % ny;
    for (const next of sides) {
      if (next === (dir + 2) % 4) continue;
      const jx = ix + NORMALS[next]!.x;
      const jy = iy + NORMALS[next]!.y;
      if (jx < 0 || jy < 0 || jx >= nx || jy >= ny) continue;
      const neighbour = jx * ny + jy;
      if (isBlocked(neighbour)) continue;
      if (crosses(xs[ix]!, ys[iy]!, xs[jx]!, ys[jy]!)) continue;
      const step = Math.abs(xs[jx]! - xs[ix]!) + Math.abs(ys[jy]! - ys[iy]!) + (next === dir ? 0 : ROUTE_BEND_COST);
      const nextState = neighbour * 4 + next;
      if (here + step < cost[nextState]!) {
        cost[nextState] = here + step;
        previous[nextState] = state;
        heap.push(here + step + heuristic(neighbour), nextState);
      }
    }
  }
  if (best < 0) return null;
  const path: RoutePoint[] = [];
  let firstState = best;
  for (let state = best; state >= 0; state = previous[state]!) {
    const node = state >> 2;
    path.push({ x: xs[Math.floor(node / ny)]!, y: ys[node % ny]! });
    firstState = state;
  }
  path.reverse();
  const startSide = (firstState & 3) as Side;
  const endSide = goal.get(best >> 2)!;
  return simplify([port(from, startSide), ...path, port(to, endSide)]);
}

/**
 * The route of a connector between two boxes (ADR-0244). `obstacles` holds the other boxes of the
 * board. Only an elbow reads them, and only those near its ends count.
 */
export function connectorRoute(
  from: RouteBox,
  to: RouteBox,
  look: Pick<Connector, "style" | "arrow">,
  obstacles: readonly RouteBox[] = [],
): ConnectorRoute {
  const style = connectorStyle(look);
  const arrow = connectorArrow(look);
  if (style === "curved") {
    const points = curvedRoute(from, to);
    const [start, c1, c2, end] = points as [RoutePoint, RoutePoint, RoutePoint, RoutePoint];
    return {
      points,
      curve: true,
      label: bezierAt(points, 0.5),
      heads: headsOf(arrow, { at: start, angle: angleOf(c1, start) }, { at: end, angle: angleOf(c2, end) }),
    };
  }
  let points: RoutePoint[];
  if (style === "elbow") {
    const near = routeObstacles(from, to, obstacles);
    points = routedElbow(from, to, near) ?? plainElbow(from, to);
  } else {
    points = straightRoute(from, to);
  }
  const first = points[0]!;
  const second = points[1] ?? first;
  const last = points.at(-1)!;
  const beforeLast = points.at(-2) ?? last;
  return {
    points,
    curve: false,
    label: halfway(points),
    heads: headsOf(arrow, { at: first, angle: angleOf(second, first) }, { at: last, angle: angleOf(beforeLast, last) }),
  };
}

/** The two sides of an arrowhead of the given length and spread. */
export function headWings(head: RouteHead, length: number, spread: number): [RoutePoint, RoutePoint] {
  const wing = (turn: number) => ({
    x: head.at.x - length * Math.cos(head.angle + turn),
    y: head.at.y - length * Math.sin(head.angle + turn),
  });
  return [wing(spread), wing(-spread)];
}

/** The distance from a point to a route, for a hit test. A curve counts by 24 sampled segments. */
export function routeDistance(route: ConnectorRoute, point: RoutePoint): number {
  const points = route.curve ? Array.from({ length: 25 }, (_, i) => bezierAt(route.points, i / 24)) : route.points;
  let best = Infinity;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1]!;
    const b = points[i]!;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length = dx * dx + dy * dy;
    const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length));
    best = Math.min(best, Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy)));
  }
  return best;
}

/** Whether any segment of a polyline route runs through the inside of a box. */
export function routeCrosses(route: ConnectorRoute, box: RouteBox): boolean {
  for (let i = 1; i < route.points.length; i += 1) {
    const a = route.points[i - 1]!;
    const b = route.points[i]!;
    const x0 = Math.min(a.x, b.x);
    const x1 = Math.max(a.x, b.x);
    const y0 = Math.min(a.y, b.y);
    const y1 = Math.max(a.y, b.y);
    if (a.y === b.y ? box.y < a.y && a.y < box.y + box.height && box.x < x1 && x0 < box.x + box.width : a.x === b.x ? box.x < a.x && a.x < box.x + box.width && box.y < y1 && y0 < box.y + box.height : false) {
      return true;
    }
  }
  return false;
}
