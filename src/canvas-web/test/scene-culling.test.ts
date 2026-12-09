import { describe, expect, it } from "vitest";
import {
  CULL_MARGIN,
  LABEL_MIN_SCALE,
  isVisible,
  labelsVisible,
} from "../src/sceneCulling";
import { DEFAULT_VIEWPORT, panBy, visibleRect } from "../src/viewport";

const STICKY = { x: 5000, y: 5000, width: 160, height: 100 };

describe("REQ-003 large-map rendering", () => {
  it("AC-1: a sticky far outside the view is hidden and shows after a pan", () => {
    const view = DEFAULT_VIEWPORT;
    expect(isVisible(STICKY, visibleRect(view, 1280, 800), view.scale)).toBe(false);

    const panned = panBy(view, -4800, -4800);
    expect(isVisible(STICKY, visibleRect(panned, 1280, 800), panned.scale)).toBe(true);
  });

  it("AC-1: the margin covers 100 screen pixels at every zoom", () => {
    const edge = { x: 1280 + CULL_MARGIN - 1, y: 0, width: 50, height: 50 };
    const beyond = { x: 1280 + CULL_MARGIN + 1, y: 0, width: 50, height: 50 };
    expect(CULL_MARGIN).toBe(100);
    expect(isVisible(edge, visibleRect(DEFAULT_VIEWPORT, 1280, 800), 1)).toBe(true);
    expect(isVisible(beyond, visibleRect(DEFAULT_VIEWPORT, 1280, 800), 1)).toBe(false);

    // At scale 0.5 the screen is 2560 canvas pixels wide and the margin is 200.
    const half = { x: 0, y: 0, scale: 0.5 };
    const bounds = visibleRect(half, 1280, 800);
    expect(isVisible({ x: 2560 + 199, y: 0, width: 10, height: 10 }, bounds, 0.5)).toBe(true);
    expect(isVisible({ x: 2560 + 201, y: 0, width: 10, height: 10 }, bounds, 0.5)).toBe(false);
  });

  it("AC-1: a sticky that touches the area from the left is visible", () => {
    const rect = { x: -150, y: 10, width: 160, height: 100 };
    expect(isVisible(rect, visibleRect(DEFAULT_VIEWPORT, 1280, 800), 1)).toBe(true);
  });

  it("AC-2: labels hide below the minimum scale and show at or above it", () => {
    expect(LABEL_MIN_SCALE).toBe(0.5);
    expect(labelsVisible(0.49)).toBe(false);
    expect(labelsVisible(0.5)).toBe(true);
    expect(labelsVisible(1)).toBe(true);
  });
});
