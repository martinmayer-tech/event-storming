import { CHAT_COORDINATE_LIMIT, isChatPoint } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import { createDragHandler, type Point } from "../src/dragHandler";
import {
  DEFAULT_VIEWPORT,
  MAX_OFFSET,
  MAX_SCALE,
  MIN_SCALE,
  centreOn,
  fitRect,
  panBy,
  screenToWorld,
  viewCentre,
  visibleRect,
  worldToScreen,
  zoomAt,
  type Viewport,
} from "../src/viewport";
import { VIEW_PAN_STEP, VIEW_PAN_STEP_LARGE, viewKeyPan } from "../src/StickyScene";

describe("REQ-001 viewport model", () => {
  it("AC-1: zoom keeps the point under the pointer", () => {
    const view = zoomAt(DEFAULT_VIEWPORT, { x: 400, y: 300 }, 2);
    expect(view.scale).toBe(2);
    expect(screenToWorld(view, { x: 400, y: 300 })).toEqual({ x: 400, y: 300 });
    expect(visibleRect(view, 800, 600)).toEqual({
      x: 200,
      y: 150,
      width: 400,
      height: 300,
    });
  });

  it("AC-1: the two conversions invert each other", () => {
    const view: Viewport = { x: 50, y: 20, scale: 2 };
    const point = { x: 123, y: -45 };
    expect(worldToScreen(view, screenToWorld(view, point))).toEqual(point);
    expect(MIN_SCALE).toBe(0.1);
    expect(MAX_SCALE).toBe(4);
    expect(DEFAULT_VIEWPORT).toEqual({ x: 0, y: 0, scale: 1 });
  });

  it("AC-2: pan, clamp, and reject bad input", () => {
    const view: Viewport = { x: 0, y: 0, scale: 1 };
    expect(panBy(view, 50, -20)).toEqual({ x: 50, y: -20, scale: 1 });
    expect(view).toEqual({ x: 0, y: 0, scale: 1 });
    expect(zoomAt(view, { x: 0, y: 0 }, 100).scale).toBe(MAX_SCALE);
    expect(zoomAt(view, { x: 0, y: 0 }, 0.0001).scale).toBe(MIN_SCALE);
    expect(() => screenToWorld(view, { x: NaN, y: 0 })).toThrow(RangeError);
  });

  it("AC-2: pan clamps the offset to MAX_OFFSET", () => {
    const view: Viewport = { x: 0, y: 0, scale: 1 };
    const far = panBy(panBy(view, 1.7e308, -1.7e308), 1.7e308, -1.7e308);
    expect(far.x).toBe(MAX_OFFSET);
    expect(far.y).toBe(-MAX_OFFSET);
    expect(() => panBy(far, 1, 1)).not.toThrow();
    const zoomed = zoomAt({ x: 0, y: 0, scale: 4 }, { x: 1e300, y: -1e300 }, 0.1);
    expect(Math.abs(zoomed.x)).toBeLessThanOrEqual(MAX_OFFSET);
    expect(Math.abs(zoomed.y)).toBeLessThanOrEqual(MAX_OFFSET);
  });

  it("AC-2: every function throws a RangeError for non-finite input", () => {
    const view: Viewport = { x: 0, y: 0, scale: 1 };
    const p = { x: 1, y: 1 };
    expect(() => worldToScreen(view, { x: 0, y: Infinity })).toThrow(RangeError);
    expect(() => screenToWorld({ ...view, scale: NaN }, p)).toThrow(RangeError);
    expect(() => panBy(view, Infinity, 0)).toThrow(RangeError);
    expect(() => panBy(view, 0, NaN)).toThrow(RangeError);
    expect(() => zoomAt(view, p, NaN)).toThrow(RangeError);
    expect(() => zoomAt(view, { x: NaN, y: 0 }, 2)).toThrow(RangeError);
    expect(() => visibleRect(view, Infinity, 600)).toThrow(RangeError);
    expect(() => visibleRect(view, 800, NaN)).toThrow(RangeError);
  });

  it("AC-2: functions return new objects and leave inputs unchanged", () => {
    const view: Viewport = { x: 5, y: 6, scale: 2 };
    const point = { x: 1, y: 2 };
    expect(zoomAt(view, point, 1.5)).not.toBe(view);
    expect(panBy(view, 0, 0)).not.toBe(view);
    expect(screenToWorld(view, point)).not.toBe(point);
    expect(view).toEqual({ x: 5, y: 6, scale: 2 });
    expect(point).toEqual({ x: 1, y: 2 });
  });

  it("AC-3: a drag at zoom lands under the pointer with one update", () => {
    const view: Viewport = { x: 50, y: 20, scale: 2 };
    const commits: Array<{ id: string; position: Point }> = [];
    const drag = createDragHandler((id, position) =>
      commits.push({ id, position }),
    );
    const grab = screenToWorld(view, { x: 250, y: 220 });
    expect(grab).toEqual({ x: 100, y: 100 });
    drag.start("s1", { x: 100, y: 100 }, grab);
    drag.move(screenToWorld(view, { x: 350, y: 220 }));
    const end = screenToWorld(view, { x: 450, y: 220 });
    expect(end).toEqual({ x: 200, y: 100 });
    drag.end(end);
    expect(commits).toEqual([{ id: "s1", position: { x: 200, y: 100 } }]);
  });
});

describe("0000010 REQ-002 centreOn", () => {
  it("AC-2: puts a canvas point at the centre of the screen at the current zoom", () => {
    const view: Viewport = { x: 30, y: -40, scale: 2 };
    const next = centreOn(view, { x: 500, y: 250 }, 800, 600);
    expect(next.scale).toBe(2);
    expect(worldToScreen(next, { x: 500, y: 250 })).toEqual({ x: 400, y: 300 });
    expect(next).toEqual({ x: -600, y: -200, scale: 2 });
    expect(view).toEqual({ x: 30, y: -40, scale: 2 });
  });

  it("AC-2: the centred point falls inside the visible rectangle", () => {
    const next = centreOn(DEFAULT_VIEWPORT, { x: 5000, y: -3000 }, 800, 600);
    const rect = visibleRect(next, 800, 600);
    expect(rect).toEqual({ x: 4600, y: -3300, width: 800, height: 600 });
  });

  it("clamps the offset and throws a RangeError for non-finite input", () => {
    const far = centreOn(DEFAULT_VIEWPORT, { x: 1e300, y: -1e300 }, 800, 600);
    expect(far.x).toBe(-MAX_OFFSET);
    expect(far.y).toBe(MAX_OFFSET);
    expect(() => centreOn(DEFAULT_VIEWPORT, { x: NaN, y: 0 }, 800, 600)).toThrow(RangeError);
    expect(() => centreOn(DEFAULT_VIEWPORT, { x: 0, y: 0 }, Infinity, 600)).toThrow(RangeError);
    expect(() => centreOn({ x: 0, y: 0, scale: NaN }, { x: 0, y: 0 }, 800, 600)).toThrow(RangeError);
  });
});

describe("0000011 REQ-001 keyboard pan steps", () => {
  it("AC-1: an arrow pans 50 screen px and Shift with an arrow pans 200", () => {
    expect(VIEW_PAN_STEP).toBe(50);
    expect(VIEW_PAN_STEP_LARGE).toBe(200);
    const cases: Array<[string, boolean, Viewport]> = [
      ["ArrowRight", false, { x: -50, y: 0, scale: 1 }],
      ["ArrowLeft", false, { x: 50, y: 0, scale: 1 }],
      ["ArrowDown", false, { x: 0, y: -50, scale: 1 }],
      ["ArrowUp", false, { x: 0, y: 50, scale: 1 }],
      ["ArrowRight", true, { x: -200, y: 0, scale: 1 }],
      ["ArrowDown", true, { x: 0, y: -200, scale: 1 }],
    ];
    for (const [key, shift, expected] of cases) {
      const step = viewKeyPan(key, shift);
      expect(step).not.toBeNull();
      expect(panBy(DEFAULT_VIEWPORT, step!.dx, step!.dy)).toEqual(expected);
    }
  });

  it("AC-3: any other key gives no pan", () => {
    for (const key of ["a", "Enter", " ", "Tab", "+"]) {
      expect(viewKeyPan(key, false)).toBeNull();
    }
  });
});

describe("0000085 REQ-001 view centre chat limit (ADR-0101)", () => {
  it("AC-1: at minimum zoom with the pan at either limit, the centre is a valid chat point", () => {
    // A pan of -MAX_OFFSET puts the centre past +1e10. The other side stays inside by half a screen.
    const far = { x: -MAX_OFFSET, y: -MAX_OFFSET, scale: MIN_SCALE };
    expect(screenToWorld(far, { x: 640, y: 360 }).x).toBeGreaterThan(CHAT_COORDINATE_LIMIT);
    expect(viewCentre(far, 1280, 720)).toEqual({ x: CHAT_COORDINATE_LIMIT, y: CHAT_COORDINATE_LIMIT });
    for (const offset of [MAX_OFFSET, -MAX_OFFSET]) {
      const centre = viewCentre({ x: offset, y: offset, scale: MIN_SCALE }, 1280, 720);
      expect(isChatPoint(centre.x, centre.y)).toBe(true);
    }
  });

  it("AC-2: within the limit, the centre equals the canvas point at the screen centre", () => {
    const view = { x: -250, y: 80, scale: 2 };
    expect(viewCentre(view, 1280, 720)).toEqual(screenToWorld(view, { x: 640, y: 360 }));
    expect(viewCentre(DEFAULT_VIEWPORT, 800, 600)).toEqual({ x: 400, y: 300 });
  });
});

describe("0000167 fit to the stickies (ADR-0183)", () => {
  const insets = { top: 80, right: 32, bottom: 80, left: 112 };

  it("shows the whole rect centred in the area the chrome leaves clear", () => {
    const view = fitRect(DEFAULT_VIEWPORT, { x: 0, y: 0, width: 2000, height: 1000 }, 1280, 720, insets);
    // The clear area is 1136 by 560, so the height limits the scale to 0.56.
    expect(view.scale).toBeCloseTo(0.56, 6);
    const centre = worldToScreen(view, { x: 1000, y: 500 });
    expect(centre.x).toBeCloseTo(112 + 1136 / 2, 6);
    expect(centre.y).toBeCloseTo(80 + 560 / 2, 6);
  });

  it("never zooms past 100% for a small group, and stays within the scale limits", () => {
    expect(fitRect(DEFAULT_VIEWPORT, { x: 10, y: 10, width: 160, height: 100 }, 1280, 720, insets).scale).toBe(1);
    expect(fitRect(DEFAULT_VIEWPORT, { x: 0, y: 0, width: 1e7, height: 1e7 }, 1280, 720, insets).scale).toBe(MIN_SCALE);
  });

  it("keeps the view for an empty rect or a screen with no room", () => {
    const view = { x: 5, y: 6, scale: 2 };
    expect(fitRect(view, { x: 0, y: 0, width: 0, height: 10 }, 1280, 720, insets)).toBe(view);
    expect(fitRect(view, { x: 0, y: 0, width: 10, height: 10 }, 100, 100, insets)).toBe(view);
  });
});
