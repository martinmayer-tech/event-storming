// 0000204 U2 and U4 (ADR-0206): the reaction pills sit on the bottom line between the name and the pins,
// turn with a diamond, fold into "+N" when the room runs out, and draw in board images.
import { describe, expect, it } from "vitest";
import type { Sticky } from "../src/index";
import { approximateMeasure, renderBoardSvg, type BoardImageInput } from "../src/image";
import {
  AVATAR_GAP,
  AVATAR_SIZE,
  NAME_INSET,
  NAME_MIN_ROOM,
  PILL_GAP,
  PILL_HEIGHT,
  authorLine,
  countText,
  pillWidth,
  reactionRow,
  shapePoint,
  type PillInput,
} from "../src/image/badgeLook";
import { STICKY_STYLES, boundingBox, type StickyStyle } from "../src/image/stickyStyles";

const event = STICKY_STYLES["domain-event"];
const hotspot = STICKY_STYLES.hotspot;
const measures = { plain: approximateMeasure, bold: approximateMeasure };
const at = new Date("2026-12-30T10:00:00.000Z");

const ALL: PillInput[] = [
  { reaction: "thumbs-up", emoji: "👍", count: 4 },
  { reaction: "heart", emoji: "❤️", count: 3, mine: true },
  { reaction: "laugh", emoji: "😂", count: 2 },
  { reaction: "surprise", emoji: "😮", count: 1 },
  { reaction: "question", emoji: "❓", count: 1 },
  { reaction: "fire", emoji: "🔥", count: 1 },
  { reaction: "thumbs-down", emoji: "👎", count: 1 },
];

/** True when a point of the box lies inside the turned square, a diamond about the box centre. */
function insideDiamond(style: StickyStyle, point: { x: number; y: number }): boolean {
  const half = boundingBox(style).width / 2;
  return Math.abs(point.x - half) + Math.abs(point.y - half) < half;
}

describe("0000204 U2: the pill geometry", () => {
  it("sizes a pill by its count, and caps the count text at 99+", () => {
    expect(countText(7)).toBe("7");
    expect(countText(150)).toBe("99+");
    expect(pillWidth(7)).toBeLessThan(pillWidth(12));
    expect(pillWidth(150)).toBe(pillWidth(999));
  });

  it("right-aligns the pills on the bottom line of an upright sticky, clear of the pins", () => {
    const two = ALL.slice(0, 2);
    const bare = reactionRow(event, two, 0, false);
    expect(bare.pills.map((pill) => pill.kind)).toEqual(["reaction", "reaction"]);
    const last = bare.pills[1]!;
    expect(last.spot.x + last.width).toBeCloseTo(event.width - NAME_INSET, 6);
    expect(last.spot.y).toBe(event.height - PILL_HEIGHT - 4);
    expect(last.spot.angle).toBe(0);
    expect(bare.pills[0]!.spot.x + bare.pills[0]!.width + PILL_GAP).toBeCloseTo(last.spot.x, 6);

    const pinned = reactionRow(event, two, 1, false);
    const pinLeft = event.width - AVATAR_GAP - AVATAR_SIZE;
    const end = pinned.pills[1]!;
    expect(end.spot.x + end.width).toBeCloseTo(pinLeft - PILL_GAP, 6);
  });

  it("keeps the person's own reaction marked", () => {
    const row = reactionRow(event, ALL.slice(0, 2), 0, false);
    expect(row.pills.map((pill) => (pill.kind === "reaction" ? pill.mine : null))).toEqual([false, true]);
  });

  it("folds the pills that do not fit into one +N pill, and keeps the name's room", () => {
    const row = reactionRow(event, ALL, 1, true);
    const more = row.pills.at(-1)!;
    expect(more.kind).toBe("more");
    const shown = row.pills.filter((pill) => pill.kind === "reaction").length;
    expect(more.kind === "more" && more.hidden).toBe(ALL.length - shown);
    expect(row.pills[0]!.spot.x).toBeGreaterThanOrEqual(NAME_INSET + NAME_MIN_ROOM - 0.001);
    // A narrow sticky with a name shows only the +N pill.
    const narrow = reactionRow(STICKY_STYLES.actor, ALL, 0, true);
    expect(narrow.pills.length).toBeGreaterThanOrEqual(1);
    expect(narrow.pills.at(-1)!.kind).toBe("more");
  });

  it("gives the name the room the pills leave", () => {
    const row = reactionRow(event, ALL.slice(0, 3), 0, true);
    const long = "Bartholomew Featherstonehaugh";
    const clipped = authorLine(long, event.width, false, 0, row.room);
    expect(clipped.endsWith("…")).toBe(true);
    expect(Array.from(clipped).length).toBeLessThan(Array.from(authorLine(long, event.width, false, 0)).length);
    expect(reactionRow(event, [], 0, true)).toEqual({ pills: [], room: 0 });
  });

  it("turns the pills with a diamond and keeps every corner inside it", () => {
    const row = reactionRow(hotspot, ALL.slice(0, 2), 1, true);
    expect(row.pills.length).toBeGreaterThan(0);
    for (const pill of row.pills) {
      expect(pill.spot.angle).toBe(45);
      const radians = Math.PI / 4;
      const corner = (dx: number, dy: number) => ({
        x: pill.spot.x + dx * Math.cos(radians) - dy * Math.sin(radians),
        y: pill.spot.y + dx * Math.sin(radians) + dy * Math.cos(radians),
      });
      for (const point of [corner(0, 0), corner(pill.width, 0), corner(0, PILL_HEIGHT), corner(pill.width, PILL_HEIGHT)]) {
        expect(insideDiamond(hotspot, point), JSON.stringify(point)).toBe(true);
      }
    }
    // The last pill ends where an upright row would, turned into the box with the shape.
    const last = row.pills.at(-1)!;
    const end = shapePoint(hotspot, hotspot.width - AVATAR_GAP - AVATAR_SIZE - PILL_GAP - last.width, hotspot.height - PILL_HEIGHT - 4);
    expect(last.spot.x).toBeCloseTo(end.x, 6);
    expect(last.spot.y).toBeCloseTo(end.y, 6);
  });
});

function sticky(id: string, kind: Sticky["kind"], x: number, y: number): Sticky {
  return { id, kind, text: "Text", x, y, createdAt: 1 };
}

const board: BoardImageInput = {
  stickies: [sticky("e1", "domain-event", 0, 0), sticky("h1", "hotspot", 300, 0)],
  reactions: new Map([
    ["e1", ALL.slice(0, 2)],
    ["h1", ALL.slice(5, 6)],
  ]),
};

describe("0000204 U4: reactions in board images", () => {
  it("draws each pill with its emoji and count, turned on a diamond", () => {
    const { svg } = renderBoardSvg(board, { measures, exportedAt: at });
    expect(svg.match(/class="reaction-pill"/g)?.length).toBe(3);
    expect(svg).toContain(">👍<");
    expect(svg).toContain(">4<");
    expect(svg).toContain(">🔥<");
    const hot = svg.slice(svg.indexOf('data-kind="hotspot"'));
    expect(hot).toMatch(/class="reaction-pill" transform="translate\([^)]*\) rotate\(45\)"/);
  });

  it("leaves the pills out when the reactions part is off", () => {
    const { svg } = renderBoardSvg(board, { measures, include: { reactions: false }, exportedAt: at });
    expect(svg).not.toContain("reaction-pill");
  });

  it("draws small vector marks in place of the emoji for a rasteriser with no emoji font", () => {
    const { svg } = renderBoardSvg(board, { measures, reactionGlyphs: "drawn", exportedAt: at });
    expect(svg.match(/class="reaction-pill"/g)?.length).toBe(3);
    expect(svg).not.toContain(">👍<");
    expect(svg.match(/class="reaction-mark"/g)?.length).toBe(3);
  });

  it("marks no pill as the reader's own, since an image has no reader", () => {
    const { svg } = renderBoardSvg(board, { measures, exportedAt: at });
    expect(svg).not.toContain("reaction-pill-mine");
  });
});
