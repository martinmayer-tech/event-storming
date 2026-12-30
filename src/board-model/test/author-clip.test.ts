// 0000211 REQ-004 (ADR-0215): a long author name stays inside its room on every sticky kind, flat or
// turned, beside the pins and the reaction pills, in the app and in board images alike.
import { describe, expect, it } from "vitest";
import { STICKY_KINDS, type Sticky } from "../src/index";
import { approximateMeasure, renderBoardSvg } from "../src/image";
import {
  AGENT_NAME_PREFIX,
  NAME_INSET,
  authorLine,
  nameRoom,
  nameSpot,
  nameWidth,
  reactionRow,
  shapePoint,
  type PillInput,
} from "../src/image/badgeLook";
import { STICKY_STYLES, boundingBox } from "../src/image/stickyStyles";

/** The longest names a token may hold: 64 code points of wide letters, other scripts, and emoji. */
const NAMES = [
  "W".repeat(64),
  "m".repeat(64),
  "😀".repeat(64),
  "漢".repeat(64),
  "Ünïcödé Ñame Wïth Áccents and a very long tail of words that runs on",
  "Bartholomew Montgomery-Fitzwilliam the Third of Somewhere Far Away",
];

const REACTIONS: PillInput[][] = [
  [],
  [{ reaction: "thumbs-up", emoji: "👍", count: 4 }],
  [
    { reaction: "thumbs-up", emoji: "👍", count: 120 },
    { reaction: "heart", emoji: "❤️", count: 33 },
    { reaction: "laugh", emoji: "😂", count: 2 },
    { reaction: "surprise", emoji: "😮", count: 9 },
    { reaction: "question", emoji: "❓", count: 1 },
  ],
];

describe("0000211 REQ-004 the author line fits its room", () => {
  it("AC-1: every kind, name, pin count, and pill row keeps the line inside its room", () => {
    for (const kind of STICKY_KINDS) {
      const style = STICKY_STYLES[kind];
      for (const name of NAMES) {
        for (const pins of [0, 1, 4]) {
          for (const reactions of REACTIONS) {
            for (const agent of [true, false]) {
              const row = reactionRow(style, reactions, pins, true);
              const line = authorLine(name, style.width, agent, pins, row.room);
              expect(nameWidth(line), `${kind} ${name.slice(0, 4)} ${pins} ${reactions.length}`).toBeLessThanOrEqual(
                nameRoom(style.width, pins, row.room),
              );
              // The line ends before the first pill, which starts after the name's room, so it never covers one.
              const first = row.pills[0];
              if (first) {
                const pillStart = Math.hypot(first.spot.x - nameSpot(style).x, first.spot.y - nameSpot(style).y);
                expect(nameWidth(line)).toBeLessThanOrEqual(pillStart);
              }
            }
          }
        }
      }
    }
  });

  it("AC-1: an agent's clipped line keeps its prefix and ends with an ellipsis", () => {
    for (const name of NAMES) {
      const line = authorLine(name, STICKY_STYLES["domain-event"].width, true);
      expect(line.startsWith(AGENT_NAME_PREFIX)).toBe(true);
      expect(line.endsWith("…")).toBe(true);
    }
    const turned = authorLine("W".repeat(64), STICKY_STYLES.hotspot.width, true, 1);
    expect(turned.startsWith("Agent: W")).toBe(true);
  });

  it("AC-1: a wide name clips sooner than a narrow one of the same length", () => {
    const wide = authorLine("W".repeat(40), 160, false);
    const narrow = authorLine("i".repeat(40), 160, false);
    expect(Array.from(wide).length).toBeLessThan(Array.from(narrow).length);
  });

  it("AC-1: a turned line stays inside the diamond's frame", () => {
    for (const kind of ["hotspot", "opportunity"] as const) {
      const style = STICKY_STYLES[kind];
      const box = boundingBox(style);
      const line = authorLine("😀".repeat(64), style.width, true, 4);
      const spot = nameSpot(style);
      const end = shapePoint(style, NAME_INSET + nameWidth(line), style.height - 15);
      for (const point of [spot, end]) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(box.width);
        expect(point.y).toBeLessThanOrEqual(box.height);
      }
    }
  });

  it("AC-2: a board image draws the same clipped line as the scene", () => {
    const name = "A".repeat(64);
    const sticky: Sticky = {
      id: "s1",
      kind: "hotspot",
      text: "Who approves refunds?",
      x: 0,
      y: 0,
      createdAt: 1,
      author: "agent:t1",
    };
    const { svg } = renderBoardSvg(
      { name: "Clip", stickies: [sticky], lanes: [], frames: [], connectors: [], authorNames: new Map([["agent:t1", name]]) },
      { measures: { plain: approximateMeasure, bold: approximateMeasure }, exportedAt: new Date("2026-12-30T10:00:00.000Z") },
    );
    const line = authorLine(name, STICKY_STYLES.hotspot.width, true);
    expect(line.endsWith("…")).toBe(true);
    expect(svg).toContain(`>${line}</tspan>`);
    expect(svg).not.toContain(name);
  });
});
