import { STICKY_KINDS } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import {
  OUTLINE_INSET,
  OUTLINE_RADIUS,
  STICKY_STYLES,
  STICKY_TEXT_COLOUR,
  outlinePoints,
  styleForKind,
  type StickyStyle,
} from "../src/stickyStyles";

/** The legend of ADR-0006, with the outline of ADR-0025, in legend order. */
const ADR_0006_LEGEND = [
  ["domain-event", "Domain event", "#ff9f1c", 160, 100, 0, "rectangle"],
  ["command", "Command", "#4fa3f7", 160, 100, 0, "arrow"],
  ["actor", "Actor", "#fff275", 100, 80, 0, "rectangle"],
  ["policy", "Policy", "#c9a7eb", 220, 100, 0, "rounded"],
  ["read-model", "Read model", "#8fd694", 160, 100, 0, "cut-top"],
  ["external-system", "External system", "#f7a1c4", 220, 100, 0, "hexagon"],
  ["aggregate", "Aggregate", "#fff5b1", 220, 160, 0, "rectangle"],
  ["hotspot", "Hotspot", "#ff3d9a", 120, 120, 45, "rectangle"],
] as const;

/** Builds a style of the given outline and size for the polygon checks. */
function styleOf(
  outline: StickyStyle["outline"],
  width: number,
  height: number,
): StickyStyle {
  return { name: "Test", fill: "#ffffff", width, height, rotation: 0, outline };
}

/** Splits a flat point list into `[x, y]` pairs. */
function pairs(points: readonly number[]): Array<[number, number]> {
  const result: Array<[number, number]> = [];
  for (let index = 0; index < points.length; index += 2) {
    result.push([points[index] as number, points[index + 1] as number]);
  }
  return result;
}

/** WCAG 2 relative luminance of a `#rrggbb` colour. */
function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [red, green, blue] = channels as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** WCAG 2 contrast ratio between two `#rrggbb` colours. */
function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((a, b) => b - a) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

describe("req-002-palette-legend: style table", () => {
  it("AC-3: each kind has the name, fill, size, and rotation of ADR-0006", () => {
    expect(Object.keys(STICKY_STYLES)).toEqual([...STICKY_KINDS]);
    for (const [
      kind,
      name,
      fill,
      width,
      height,
      rotation,
      outline,
    ] of ADR_0006_LEGEND) {
      expect(STICKY_STYLES[kind]).toEqual({
        name,
        fill,
        width,
        height,
        rotation,
        outline,
      });
    }
  });

  it("AC-3: the text colour reaches 4.5:1 or more on every fill", () => {
    expect(STICKY_TEXT_COLOUR).toBe("#1a1a1a");
    for (const kind of STICKY_KINDS) {
      const ratio = contrastRatio(STICKY_TEXT_COLOUR, STICKY_STYLES[kind].fill);
      expect(ratio, kind).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("a kind outside the eight ids takes the domain-event style", () => {
    expect(styleForKind("banana")).toBe(STICKY_STYLES["domain-event"]);
    expect(styleForKind(undefined)).toBe(STICKY_STYLES["domain-event"]);
    expect(styleForKind("hotspot")).toBe(STICKY_STYLES.hotspot);
  });
});

describe("req-004-kind-shapes: outlines", () => {
  it("AC-1: every kind has its own outline and size", () => {
    const triples = STICKY_KINDS.map((kind) => {
      const { outline, width, height } = STICKY_STYLES[kind];
      return `${outline} ${width}x${height}`;
    });
    expect(new Set(triples).size).toBe(8);
    expect(STICKY_STYLES["domain-event"].outline).toBe("rectangle");
    expect(STICKY_STYLES.command.outline).toBe("arrow");
    expect(STICKY_STYLES["read-model"].outline).toBe("cut-top");
    expect(STICKY_STYLES.policy.outline).toBe("rounded");
    expect(STICKY_STYLES["external-system"].outline).toBe("hexagon");
  });

  it("AC-1: the hotspot keeps its 45 degree turn and shows as a diamond", () => {
    const hotspot = STICKY_STYLES.hotspot;
    expect(hotspot.rotation).toBe(45);
    expect(hotspot.outline).toBe("rectangle");
    expect(hotspot.width).toBe(hotspot.height);
    expect(outlinePoints(hotspot)).toEqual([0, 0, 120, 0, 120, 120, 0, 120]);
  });

  it("AC-1: rectangle, arrow, cut-top, and hexagon give fixed polygons", () => {
    expect(OUTLINE_INSET).toBe(20);
    expect(outlinePoints(styleOf("rectangle", 160, 100))).toEqual([
      0, 0, 160, 0, 160, 100, 0, 100,
    ]);
    // The point sits on the right edge, halfway down.
    expect(outlinePoints(styleOf("arrow", 160, 100))).toEqual([
      0, 0, 140, 0, 160, 50, 140, 100, 0, 100,
    ]);
    // Both top corners lose a 20 px triangle.
    expect(outlinePoints(styleOf("cut-top", 160, 100))).toEqual([
      20, 0, 140, 0, 160, 20, 160, 100, 0, 100, 0, 20,
    ]);
    // Both side edges come to a point halfway down.
    expect(outlinePoints(styleOf("hexagon", 220, 100))).toEqual([
      20, 0, 200, 0, 220, 50, 200, 100, 20, 100, 0, 50,
    ]);
  });

  it("AC-1: rounded gives four arcs of one radius inside the box", () => {
    expect(OUTLINE_RADIUS).toBe(16);
    const points = pairs(outlinePoints(styleOf("rounded", 220, 100)));
    const r = OUTLINE_RADIUS;
    const centres: Array<[number, number]> = [
      [220 - r, r],
      [220 - r, 100 - r],
      [r, 100 - r],
      [r, r],
    ];
    // Each corner arc runs through its two tangent points.
    for (const point of [
      [220 - r, 0],
      [220, r],
      [220, 100 - r],
      [220 - r, 100],
      [r, 100],
      [0, 100 - r],
      [0, r],
      [r, 0],
    ]) {
      expect(
        points.some(
          ([x, y]) =>
            Math.abs(x - (point[0] as number)) < 1e-9 &&
            Math.abs(y - (point[1] as number)) < 1e-9,
        ),
        `tangent ${point.join(",")}`,
      ).toBe(true);
    }
    // Every point lies in the box, and every arc point sits on a corner circle.
    for (const [x, y] of points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(220);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
      const onCircle = centres.some(
        ([cx, cy]) => Math.abs(Math.hypot(x - cx, y - cy) - r) < 1e-9,
      );
      expect(onCircle, `${x},${y}`).toBe(true);
    }
    expect(points.length).toBeGreaterThan(8);
  });
});
