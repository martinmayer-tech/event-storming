import { describe, expect, it } from "vitest";
import { applyTouchStep, createTouchGesture, pinchStep } from "../src/touchGesture";
import { DEFAULT_VIEWPORT, MAX_SCALE, MIN_SCALE, screenToWorld } from "../src/viewport";

describe("0000230 REQ-001 two-finger gesture maths", () => {
  it("AC-1: a step pans by the midpoint's move and zooms by the change in distance", () => {
    const step = pinchStep({ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 80, y: 120 }, { x: 280, y: 120 });
    expect(step).toEqual({ dx: 30, dy: 20, centre: { x: 180, y: 120 }, factor: 2 });
  });

  it("AC-1: fingers at one point give a factor of 1, never a division by zero", () => {
    const step = pinchStep({ x: 50, y: 50 }, { x: 50, y: 50 }, { x: 60, y: 50 }, { x: 70, y: 50 });
    expect(step.factor).toBe(1);
    expect(pinchStep({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 0 }).factor).toBe(1);
  });

  it("AC-1: the canvas point under the first midpoint ends under the new midpoint", () => {
    const view = { x: 40, y: -30, scale: 1.5 };
    const before = screenToWorld(view, { x: 150, y: 100 });
    const next = applyTouchStep(view, pinchStep({ x: 100, y: 100 }, { x: 200, y: 100 }, { x: 80, y: 120 }, { x: 280, y: 120 }));
    expect(next.scale).toBeCloseTo(3);
    const after = screenToWorld(next, { x: 180, y: 120 });
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it("AC-1: the zoom stays within the limits", () => {
    const apart = pinchStep({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 0 }, { x: 1000, y: 0 });
    expect(applyTouchStep({ ...DEFAULT_VIEWPORT, scale: 3 }, apart).scale).toBe(MAX_SCALE);
    const together = pinchStep({ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 });
    expect(applyTouchStep({ ...DEFAULT_VIEWPORT, scale: 0.2 }, together).scale).toBe(MIN_SCALE);
  });
});

describe("0000230 REQ-001 and REQ-002 two-finger gesture state", () => {
  it("REQ-001 AC-1: the second finger starts the gesture, and each move of the pair gives a step", () => {
    const gesture = createTouchGesture();
    expect(gesture.down(1, { x: 100, y: 100 })).toBe(false);
    expect(gesture.active()).toBe(false);
    expect(gesture.move(1, { x: 110, y: 100 })).toBeNull();
    expect(gesture.down(2, { x: 210, y: 100 })).toBe(true);
    expect(gesture.active()).toBe(true);
    expect(gesture.move(2, { x: 310, y: 100 })).toEqual({ dx: 50, dy: 0, centre: { x: 210, y: 100 }, factor: 2 });
    expect(gesture.move(1, { x: 110, y: 110 })).toEqual({ dx: 0, dy: 5, centre: { x: 210, y: 105 }, factor: expect.closeTo(Math.hypot(200, 10) / 200) });
  });

  it("REQ-002 AC-2: after a lift the last finger moves nothing, until every finger lifts", () => {
    const gesture = createTouchGesture();
    gesture.down(1, { x: 0, y: 0 });
    gesture.down(2, { x: 100, y: 0 });
    gesture.up(2);
    expect(gesture.active()).toBe(true);
    expect(gesture.move(1, { x: 40, y: 40 })).toBeNull();
    gesture.up(1);
    expect(gesture.active()).toBe(false);
    expect(gesture.count()).toBe(0);
    // A lone finger after the gesture starts no gesture.
    expect(gesture.down(3, { x: 0, y: 0 })).toBe(false);
    expect(gesture.active()).toBe(false);
  });

  it("REQ-002 AC-2: a new second finger resumes from where both fingers are, with no jump", () => {
    const gesture = createTouchGesture();
    gesture.down(1, { x: 0, y: 0 });
    gesture.down(2, { x: 100, y: 0 });
    gesture.up(2);
    gesture.move(1, { x: 40, y: 0 });
    expect(gesture.down(3, { x: 140, y: 0 })).toBe(true);
    expect(gesture.move(3, { x: 140, y: 0 })).toEqual({ dx: 0, dy: 0, centre: { x: 90, y: 0 }, factor: 1 });
  });

  it("REQ-001 AC-1: a third finger moves nothing, and takes the place of a lifted one", () => {
    const gesture = createTouchGesture();
    gesture.down(1, { x: 0, y: 0 });
    gesture.down(2, { x: 100, y: 0 });
    expect(gesture.down(3, { x: 50, y: 50 })).toBe(false);
    expect(gesture.move(3, { x: 60, y: 60 })).toBeNull();
    gesture.up(1);
    expect(gesture.move(3, { x: 60, y: 70 })).toEqual({ dx: 0, dy: 5, centre: { x: 80, y: 35 }, factor: expect.closeTo(Math.hypot(40, 70) / Math.hypot(40, 60)) });
  });

  it("REQ-002 AC-2: an unknown finger, a repeated press, and a bad point change nothing", () => {
    const gesture = createTouchGesture();
    expect(gesture.move(9, { x: 1, y: 1 })).toBeNull();
    gesture.up(9);
    gesture.down(1, { x: 0, y: 0 });
    expect(gesture.down(1, { x: 5, y: 5 })).toBe(false);
    expect(gesture.count()).toBe(1);
    gesture.down(2, { x: 100, y: 0 });
    expect(gesture.move(2, { x: Number.NaN, y: 0 })).toBeNull();
    expect(gesture.move(2, { x: 100, y: 0 })).toEqual({ dx: 0, dy: 0, centre: { x: 52.5, y: 2.5 }, factor: 1 });
    expect(gesture.has(2)).toBe(true);
    expect(gesture.has(9)).toBe(false);
  });
});
