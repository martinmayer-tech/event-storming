// 0000192 REQ-001 AC-3: the summary names a hotspot's and an opportunity's event by the batch link,
// while the sticky stays in that event's column (ADR-0202).
import type { Sticky } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import { summariseBoard, type BoardSnapshot } from "../src/summary";

const id = (n: number) => `${n.toString(16).padStart(8, "0")}-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

let created = 0;
function sticky(n: number, text: string, x: number, y: number, extra: Partial<Sticky> = {}): Sticky {
  created += 1;
  return { id: id(n), kind: "domain-event", text, x, y, createdAt: created, ...extra };
}

function board(stickies: Sticky[]): BoardSnapshot {
  return { name: "Shop", format: "big-picture", stickies, lanes: [], frames: [], connectors: [], workshop: null };
}

const lineWith = (text: string, needle: string) => text.split("\n").find((line) => line.includes(needle)) ?? "";

describe("0000192 REQ-001 AC-3: event links in the summary", () => {
  const events = [sticky(1, "Order placed", 0, 0), sticky(2, "Payment taken", 168, 0)];

  it("names a linked hotspot's event, though another event sits nearer by x", () => {
    const hotspot = sticky(3, "Too slow", 150, 116, { kind: "hotspot", event: id(1) });
    const text = summariseBoard(board([...events, hotspot]));
    expect(lineWith(text, "Too slow")).toContain('event "Order placed" (linked)');
  });

  it("falls back to the nearest event once a person drags the hotspot to another column", () => {
    const hotspot = sticky(3, "Too slow", 170, 116, { kind: "hotspot", event: id(1) });
    const text = summariseBoard(board([...events, hotspot]));
    expect(lineWith(text, "Too slow")).toContain('event "Payment taken" (nearest by x)');
  });

  it("names each opportunity's event too", () => {
    const linked = sticky(4, "Upsell", 0, 116, { kind: "opportunity", event: id(1) });
    const loose = sticky(5, "Faster refunds", 180, 116, { kind: "opportunity" });
    const text = summariseBoard(board([...events, linked, loose]));
    expect(lineWith(text, "Upsell")).toContain('event "Order placed" (linked)');
    expect(lineWith(text, "Faster refunds")).toContain('event "Payment taken" (nearest by x)');
  });

  it("groups other linked kinds under their event", () => {
    const actor = sticky(6, "Customer", 150, -88, { kind: "actor", event: id(1) });
    const text = summariseBoard(board([...events, actor]));
    const lines = text.split("\n");
    const at = lines.findIndex((line) => line.includes('"Order placed"'));
    expect(lines[at + 1]).toContain('actor');
    expect(lines[at + 1]).toContain('"Customer"');
  });
});

// 0000202 REQ-003 AC-3: a pivotal event's column is its own width, as any event's is (ADR-0204).
describe("0000202 REQ-003 AC-3: links to a pivotal event in the summary", () => {
  const pivotal = sticky(11, "Workshop started", 4492, 0, { pivotal: true });
  const next = sticky(12, "Agenda shared", 4492 + 208 + 8, 0);

  it("names the pivotal event for a hotspot linked to it in its column", () => {
    const hotspot = sticky(13, "No agenda", 4497, 146, { kind: "hotspot", event: id(11) });
    const text = summariseBoard(board([pivotal, next, hotspot]));
    expect(lineWith(text, "No agenda")).toContain('event "Workshop started" (linked)');
  });

  it("reads a hotspot dragged into the next column as that column's", () => {
    const hotspot = sticky(14, "Too long", 4703, 146, { kind: "hotspot", event: id(11) });
    const text = summariseBoard(board([pivotal, next, hotspot]));
    expect(lineWith(text, "Too long")).toContain('event "Agenda shared" (nearest by x)');
  });
});
