// 0000204 U4 and U5 (ADR-0206): the board summary lists the stickies with reactions, and says when the
// facilitator hides them during a vote. The image tool names the reactions part.
import type { Sticky } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import { summariseBoard, type BoardSnapshot, type SummaryWorkshop } from "../src/summary";
import { imageQuery } from "../src/tools/image";

const id = (n: number) => `${n.toString(16).padStart(8, "0")}-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

function sticky(n: number, text: string, extra: Partial<Sticky> & { reactions?: Record<string, number> } = {}): Sticky {
  return { id: id(n), kind: "domain-event", text, x: n * 200, y: 0, createdAt: n, ...extra };
}

function board(stickies: Sticky[], workshop: SummaryWorkshop | null = null): BoardSnapshot {
  return { name: "Shop", format: "big-picture", stickies, lanes: [], frames: [], connectors: [], workshop };
}

const workshop = (reactionsHidden: boolean): SummaryWorkshop => ({ step: "vote", vote: { state: "open", votesEach: 2 }, reactionsHidden });

describe("0000204 U4: reactions in the board summary", () => {
  it("lists each sticky with reactions, most reacted first, with its counts", () => {
    const text = summariseBoard(
      board([
        sticky(1, "Order placed", { reactions: { "👍": 1 } }),
        sticky(2, "Payment taken", { reactions: { "❤️": 3, "🔥": 1 } }),
        sticky(3, "Shipped"),
      ]),
    );
    const lines = text.split("\n");
    const head = lines.findIndex((line) => line.startsWith("Reactions:"));
    expect(lines[head]).toBe("Reactions: 2 stickies");
    expect(lines[head + 1]).toBe(`  - ❤️ 3, 🔥 1: domain-event ${id(2).slice(0, 8)} "Payment taken"`);
    expect(lines[head + 2]).toBe(`  - 👍 1: domain-event ${id(1).slice(0, 8)} "Order placed"`);
  });

  it("says when no sticky has a reaction", () => {
    expect(summariseBoard(board([sticky(1, "Order placed")]))).toContain("Reactions: none");
  });

  it("says the reactions are hidden while the facilitator hides them during the vote", () => {
    const text = summariseBoard(board([sticky(1, "Order placed")], workshop(true)));
    expect(text).toContain("Reactions: hidden while the vote is open");
    expect(summariseBoard(board([sticky(1, "Order placed")], workshop(false)))).toContain("Reactions: none");
  });

  it("passes the reactions part to the image route", () => {
    expect(imageQuery({ include: ["reactions"] })).toContain("include=reactions");
  });
});
