// 0000199 (ADR-0199) U6 and U7: text stays on the sticky, and diagonal stickies turn their text with the shape.
import { addSticky, getSticky, STICKY_KINDS } from "@event-storming/board-model";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ELLIPSIS, MIN_FONT_SIZE, approximateMeasure, fitText, lineHeightOf } from "../src/stickyText";
import { PIVOTAL_STYLE, STICKY_STYLES, boundingBox, textFrame, type StickyStyle } from "../src/stickyStyles";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const LONG =
  "The customer confirms the order, pays with a saved card, gets a receipt by email, and then waits " +
  "for the warehouse to pick, pack, and ship every item on the list before the courier arrives at the door";
const LONG_WORD = "Antidisestablishmentarianismunderwriting";

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

const STYLES: StickyStyle[] = [...STICKY_KINDS.map((kind) => STICKY_STYLES[kind]), PIVOTAL_STYLE];

describe("REQ-007: the fit rule", () => {
  it("AC-1: keeps every line inside the text frame of every kind, with long words broken", () => {
    for (const style of STYLES) {
      const frame = textFrame(style);
      for (const text of [LONG, `${LONG_WORD} ${LONG_WORD}`, "Paid"]) {
        const fitted = fitText(text, frame, style.bare ? 22 : 14, approximateMeasure);
        const lines = fitted.text.split("\n");
        for (const line of lines) expect(approximateMeasure(line, fitted.fontSize), `${style.name}: ${line}`).toBeLessThanOrEqual(frame.width);
        expect(lines.length * lineHeightOf(fitted.fontSize), style.name).toBeLessThanOrEqual(frame.textHeight);
      }
    }
  });

  it("AC-1: keeps the frame inside the shape: clear of the arrow tip, the hexagon points, and the octagon corners", () => {
    const area = (style: StickyStyle) => textFrame(style);
    expect(area(STICKY_STYLES.command).x + area(STICKY_STYLES.command).width).toBeLessThanOrEqual(STICKY_STYLES.command.width - 20);
    expect(area(STICKY_STYLES["external-system"]).x).toBeGreaterThanOrEqual(20);
    expect(area(STICKY_STYLES.aggregate).x).toBeGreaterThanOrEqual(14);
    expect(area(STICKY_STYLES["read-model"]).y).toBeGreaterThanOrEqual(10);
  });

  it("AC-2: keeps short text at its size, shrinks long text, and ends text past the room with an ellipsis", () => {
    const frame = textFrame(STICKY_STYLES["domain-event"]);
    expect(fitText("Order paid", frame, 14, approximateMeasure)).toEqual({ text: "Order paid", fontSize: 14 });
    const medium = fitText("The customer confirms the order and pays with a saved card", frame, 14, approximateMeasure);
    expect(medium.fontSize).toBeLessThan(14);
    expect(medium.text.endsWith(ELLIPSIS)).toBe(false);
    const long = fitText(LONG, frame, 14, approximateMeasure);
    expect(long.fontSize).toBe(MIN_FONT_SIZE);
    expect(long.text.endsWith(ELLIPSIS)).toBe(true);
  });

  it("AC-3: leaves the kind line above the text and a row for the author name below it", () => {
    const style = STICKY_STYLES["domain-event"];
    const frame = textFrame(style);
    expect(frame.textTop).toBeGreaterThanOrEqual(frame.y + 18);
    expect(frame.textTop + frame.textHeight).toBeLessThanOrEqual(style.height - 8 - 14);
  });
});

function labelsOf(node: FakeNode): FakeNode[] {
  return node.children.filter((child) => child.text !== undefined);
}

describe("REQ-007 and REQ-008 on the board", () => {
  it("AC-4: draws the fitted text and keeps the full text in the sticky and the Stickies panel", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: LONG, x: 0, y: 0 });
    await renderBoard(session);
    kit.frame();
    const [, label] = labelsOf(kit.node(0));
    expect(label!.text!.endsWith(ELLIPSIS)).toBe(true);
    expect(getSticky(session.doc, sticky.id)?.text).toBe(LONG);
    fireEvent.click(screen.getByRole("button", { name: "Stickies" }));
    expect(screen.getByRole("list", { name: "Stickies" }).textContent).toContain(LONG);
  });

  it("REQ-008 AC-1 and AC-2: a hotspot turns its kind line and text 45 degrees and uses the shape's full width", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Who approves refunds?", kind: "hotspot", x: 0, y: 0 });
    await renderBoard(session);
    kit.frame();
    const [kind, label] = labelsOf(kit.node(0)) as Array<FakeNode & { angle: number; style: { wordWrapWidth: number } }>;
    expect(kind!.angle).toBe(45);
    expect(label!.angle).toBe(45);
    const style = STICKY_STYLES.hotspot;
    expect(label!.style.wordWrapWidth).toBe(textFrame(style).width);
    expect(textFrame(style).width).toBeGreaterThan(boundingBox(style).width / 2);
    // The hit area keeps the bounding box of the turned shape.
    expect(kit.node(0).hitArea?.width).toBeCloseTo(boundingBox(style).width);
  });

  it("REQ-008 AC-1: an upright sticky keeps its text upright", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 0, y: 0 });
    await renderBoard(session);
    kit.frame();
    const [, label] = labelsOf(kit.node(0)) as Array<FakeNode & { angle: number }>;
    expect(label!.angle).toBe(0);
  });
});
