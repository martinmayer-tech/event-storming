// 0000238 REQ-002 (ADR-0244): one route function for straight, elbow, and curved connectors.
import { describe, expect, it } from "vitest";
import { MAX_ROUTE_OBSTACLES, connectorRoute, routeCrosses, routeDistance, routeObstacles, type RouteBox } from "../src/index";

const box = (x: number, y: number, width = 100, height = 60): RouteBox => ({ x, y, width, height });

describe("REQ-002: straight and curved routes", () => {
  it("runs a straight route from edge to edge with one head at the end", () => {
    const route = connectorRoute(box(0, 0), box(300, 0), {});
    expect(route.curve).toBe(false);
    expect(route.points).toEqual([
      { x: 100, y: 30 },
      { x: 300, y: 30 },
    ]);
    expect(route.label).toEqual({ x: 200, y: 30 });
    expect(route.heads).toEqual([{ at: { x: 300, y: 30 }, angle: 0 }]);
  });

  it("draws heads at both ends, at the start, or at neither", () => {
    expect(connectorRoute(box(0, 0), box(300, 0), { arrow: "both" }).heads).toHaveLength(2);
    expect(connectorRoute(box(0, 0), box(300, 0), { arrow: "start" }).heads[0]!.at).toEqual({ x: 100, y: 30 });
    expect(connectorRoute(box(0, 0), box(300, 0), { arrow: "none" }).heads).toEqual([]);
  });

  it("curves from the facing sides with its label on the curve", () => {
    const route = connectorRoute(box(0, 0), box(300, 200), { style: "curved" });
    expect(route.curve).toBe(true);
    expect(route.points).toHaveLength(4);
    expect(route.points[0]).toEqual({ x: 100, y: 30 });
    expect(route.points[3]).toEqual({ x: 300, y: 230 });
    expect(route.label.x).toBeCloseTo(200, 0);
    expect(routeDistance(route, route.label)).toBeLessThan(1);
  });
});

describe("REQ-002 AC-1: an elbow goes around the boxes in its way", () => {
  it("runs a plain elbow with right angles when nothing is in the way", () => {
    const route = connectorRoute(box(0, 0), box(400, 200), { style: "elbow" });
    for (let i = 1; i < route.points.length; i += 1) {
      const a = route.points[i - 1]!;
      const b = route.points[i]!;
      expect(a.x === b.x || a.y === b.y).toBe(true);
    }
    const onEdge = (p: { x: number; y: number }, r: RouteBox) =>
      (p.x === r.x || p.x === r.x + r.width) !== (p.y === r.y || p.y === r.y + r.height) &&
      p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
    expect(onEdge(route.points[0]!, box(0, 0))).toBe(true);
    expect(onEdge(route.points.at(-1)!, box(400, 200))).toBe(true);
    expect(route.points.length).toBeLessThanOrEqual(4);
  });

  it("never crosses a box between its ends", () => {
    const from = box(0, 0);
    const to = box(500, 0);
    const wall = box(220, -100, 60, 260);
    const route = connectorRoute(from, to, { style: "elbow" }, [wall]);
    expect(routeCrosses(route, wall)).toBe(false);
    expect(routeCrosses(connectorRoute(from, to, { style: "straight" }), wall)).toBe(true);
  });

  it("finds a new way when a box moves into its path", () => {
    const from = box(0, 0);
    const to = box(0, 400);
    const before = connectorRoute(from, to, { style: "elbow" }, [box(400, 200)]);
    const blocker = box(0, 180, 100, 80);
    const after = connectorRoute(from, to, { style: "elbow" }, [blocker]);
    expect(routeCrosses(before, blocker)).toBe(true);
    expect(routeCrosses(after, blocker)).toBe(false);
  });

  it("ignores boxes far from its ends and counts at most the nearest 60", () => {
    const many = Array.from({ length: 200 }, (_, i) => box(150 + (i % 20) * 30, -300 + Math.floor(i / 20) * 80, 10, 10));
    expect(routeObstacles(box(0, 0), box(900, 0), many)).toHaveLength(MAX_ROUTE_OBSTACLES);
    expect(routeObstacles(box(0, 0), box(300, 0), [box(5000, 5000)])).toEqual([]);
  });

  it("routes among 60 boxes in under 4 milliseconds on average", () => {
    const boxes = Array.from({ length: 60 }, (_, i) => box(150 + (i % 10) * 70, -200 + Math.floor(i / 10) * 90, 30, 30));
    const from = box(0, 0);
    const to = box(900, 100);
    connectorRoute(from, to, { style: "elbow" }, boxes);
    const runs = 20;
    const start = performance.now();
    for (let i = 0; i < runs; i += 1) connectorRoute(from, to, { style: "elbow" }, boxes);
    const each = (performance.now() - start) / runs;
    expect(each).toBeLessThan(4);
    const route = connectorRoute(from, to, { style: "elbow" }, boxes);
    for (const other of boxes) expect(routeCrosses(route, other)).toBe(false);
  });
});

describe("REQ-002 AC-3: the board image draws the route, the heads, and the label", () => {
  it("writes an elbow path with two heads and the escaped label", async () => {
    const Y = await import("yjs");
    const { addConnector, addItem, boardImageInputOf } = await import("../src/index");
    const { approximateMeasure, renderBoardSvg } = await import("../src/image");
    const doc = new Y.Doc();
    const a = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    const b = addItem(doc, { type: "sticky", x: 400, y: 300 });
    addConnector(doc, { from: a.id, to: b.id, style: "elbow", arrow: "both", label: "pays <now>" });
    const { svg } = renderBoardSvg(boardImageInputOf(doc), { measures: { plain: approximateMeasure, bold: approximateMeasure } });
    const path = /<path class="connector" d="([^"]+)"/.exec(svg)?.[1] ?? "";
    expect(path.match(/M/g)).toHaveLength(3);
    expect(path).not.toContain("C");
    expect(svg).toContain("pays &lt;now&gt;");
    expect(svg).toContain('class="connector-label"');
  });
});
