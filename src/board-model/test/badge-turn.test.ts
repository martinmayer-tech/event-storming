// 0000203 U1 and U2: the author's name and the pin avatars sit along the bottom edge of the shape, and turn
// with a hotspot or opportunity diamond. An agent's line reads "Agent: " and its token name (ADR-0205).
import { describe, expect, it } from "vitest";
import {
  AVATAR_GAP,
  AVATAR_SIZE,
  NAME_FONT_SIZE,
  NAME_FROM_BOTTOM,
  NAME_INSET,
  authorLine,
  nameSpot,
  pinSpots,
  shapePoint,
} from "../src/image/badgeLook";
import { STICKY_STYLES, boundingBox, type StickyStyle } from "../src/image/stickyStyles";

const hotspot = STICKY_STYLES.hotspot;
const event = STICKY_STYLES["domain-event"];

/** True when a point of the box lies inside the turned square, a diamond about the box centre. */
function insideDiamond(style: StickyStyle, x: number, y: number): boolean {
  const box = boundingBox(style);
  const half = box.width / 2;
  return Math.abs(x - half) + Math.abs(y - half) < half;
}

/** The point a turned mark reaches at (dx, dy) along and across its own axes. */
function along(spot: { x: number; y: number; angle: number }, dx: number, dy: number): { x: number; y: number } {
  const radians = (spot.angle * Math.PI) / 180;
  return { x: spot.x + dx * Math.cos(radians) - dy * Math.sin(radians), y: spot.y + dx * Math.sin(radians) + dy * Math.cos(radians) };
}

describe("0000203 U1: the badges along the bottom edge turn with a diamond", () => {
  it("maps the shape's own frame into the box, so the square's bottom edge runs from the left corner to the bottom corner", () => {
    const box = boundingBox(hotspot);
    const left = shapePoint(hotspot, 0, hotspot.height);
    const bottom = shapePoint(hotspot, hotspot.width, hotspot.height);
    expect(left.x).toBeCloseTo(0, 6);
    expect(left.y).toBeCloseTo(box.height / 2, 6);
    expect(bottom.x).toBeCloseTo(box.width / 2, 6);
    expect(bottom.y).toBeCloseTo(box.height, 6);
    // An upright shape keeps its own frame.
    expect(shapePoint(event, 12, 34)).toEqual({ x: 12, y: 34 });
  });

  it("keeps an upright sticky's name and pins where they were", () => {
    expect(nameSpot(event)).toEqual({ x: NAME_INSET, y: event.height - NAME_FROM_BOTTOM, angle: 0 });
    const pins = pinSpots(event, 2);
    expect(pins).toEqual([
      { x: event.width - AVATAR_GAP - 2 * AVATAR_SIZE - AVATAR_GAP, y: event.height - AVATAR_SIZE - AVATAR_GAP, angle: 0 },
      { x: event.width - AVATAR_GAP - AVATAR_SIZE, y: event.height - AVATAR_SIZE - AVATAR_GAP, angle: 0 },
    ]);
  });

  it("turns the name by 45 degrees and places it along the diamond's lower edge, inside the shape", () => {
    const spot = nameSpot(hotspot);
    expect(spot.angle).toBe(45);
    const start = shapePoint(hotspot, NAME_INSET, hotspot.height - NAME_FROM_BOTTOM);
    expect(spot.x).toBeCloseTo(start.x, 6);
    expect(spot.y).toBeCloseTo(start.y, 6);
    // The four corners of the name's line, as wide as the square's side less the insets, lie inside.
    const length = hotspot.width - NAME_INSET * 2;
    for (const [dx, dy] of [
      [0, 0],
      [length, 0],
      [0, NAME_FONT_SIZE + 2],
      [length, NAME_FONT_SIZE + 2],
    ] as const) {
      const corner = along(spot, dx, dy);
      expect(insideDiamond(hotspot, corner.x, corner.y), `${dx},${dy}`).toBe(true);
    }
    // The line runs parallel to the lower-left edge, a constant distance in from it.
    const end = along(spot, length, 0);
    const box = boundingBox(hotspot);
    const distance = (point: { x: number; y: number }) => (point.y - point.x - box.height / 2) / Math.SQRT2;
    expect(distance(spot)).toBeCloseTo(distance(end), 6);
    expect(distance(spot)).toBeCloseTo(-NAME_FROM_BOTTOM, 6);
  });

  it("turns the pin avatars with the diamond and keeps each one inside the shape", () => {
    for (const style of [hotspot, STICKY_STYLES.opportunity]) {
      const pins = pinSpots(style, 4);
      expect(pins).toHaveLength(4);
      for (const pin of pins) {
        expect(pin.angle).toBe(45);
        for (const [dx, dy] of [
          [0, 0],
          [AVATAR_SIZE, 0],
          [0, AVATAR_SIZE],
          [AVATAR_SIZE, AVATAR_SIZE],
        ] as const) {
          const corner = along(pin, dx, dy);
          expect(insideDiamond(style, corner.x, corner.y), `${dx},${dy}`).toBe(true);
        }
      }
      // The last mark sits at the far end of the edge, beside the bottom corner.
      const last = pins[3]!;
      const frame = shapePoint(style, style.width - AVATAR_GAP - AVATAR_SIZE, style.height - AVATAR_SIZE - AVATAR_GAP);
      expect(last.x).toBeCloseTo(frame.x, 6);
      expect(last.y).toBeCloseTo(frame.y, 6);
    }
  });
});

describe("0000203 U2: an agent's line reads Agent: and its token name", () => {
  it("puts Agent: in front of the token name and starts at the normal inset", () => {
    expect(authorLine("Claude", event.width, true)).toBe("Agent: Claude");
    expect(authorLine("Alice", event.width, false)).toBe("Alice");
    expect(nameSpot(event).x).toBe(NAME_INSET);
  });

  it("keeps the prefix when a long token name clips", () => {
    const line = authorLine("A very long agent token name for the whole board", event.width, true);
    expect(line.startsWith("Agent: ")).toBe(true);
    expect(line.endsWith("…")).toBe(true);
    // The diamond's side is shorter than an event's width, so its line clips sooner.
    const turned = authorLine("A very long agent token name for the whole board", hotspot.width, true);
    expect(turned.startsWith("Agent: A")).toBe(true);
    expect(turned.length).toBeLessThan(line.length);
    // A tight line keeps the prefix and a letter of the name. A line with less room reads "Agent" (ADR-0215).
    const tight = authorLine("Planner", 70, true);
    expect(tight.startsWith("Agent: P")).toBe(true);
    expect(tight.endsWith("…")).toBe(true);
    expect(authorLine("Planner", 40, true)).toBe("Agent");
  });

  it("draws the bare fallback name with no second prefix", () => {
    expect(authorLine("Agent", event.width, true)).toBe("Agent");
  });
});
