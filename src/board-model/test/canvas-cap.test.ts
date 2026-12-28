import { beforeAll, describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CanvasFullError,
  MAX_CANVAS_STICKIES,
  addSticky,
  deleteSticky,
  exceedsCanvasCap,
  importCanvas,
  listStickies,
  stickiesOf,
  updateSticky,
  type CanvasJson,
} from "../src/index";

const ONE = { text: "a", x: 0, y: 0 };

function fileOf(count: number): CanvasJson {
  const stickies = Array.from({ length: count }, () => ({
    id: crypto.randomUUID(),
    kind: "command" as const,
    ...ONE,
    createdAt: 1,
  }));
  return { format: "eventstorming-canvas", version: 2, canvasId: "cap", exportedAt: "", stickies };
}

/** A canvas holds at most MAX_CANVAS_STICKIES stickies (ADR-0151). */
describe("req-001-signed-in-user-limits (0000135): the sticky cap", () => {
  const full = new Y.Doc();
  beforeAll(() => {
    importCanvas(full, fileOf(MAX_CANVAS_STICKIES));
  });

  it("AC-1: an import fills a canvas to the cap, ten times the workshop target", () => {
    expect(MAX_CANVAS_STICKIES).toBe(20_000);
    expect(stickiesOf(full).size).toBe(MAX_CANVAS_STICKIES);
    expect(exceedsCanvasCap(full)).toBe(true);
    expect(exceedsCanvasCap(full, 0)).toBe(false);
  });

  it("AC-1: a full canvas refuses an add and an import, and changes nothing", () => {
    const before = Y.encodeStateVector(full);
    expect(() => addSticky(full, ONE)).toThrow(CanvasFullError);
    expect(() => importCanvas(full, { ...fileOf(1), workshopFormat: "software-design" })).toThrow(CanvasFullError);
    expect(Y.encodeStateVector(full)).toEqual(before);
  });

  it("AC-1: an import counts only the stickies that the canvas lacks, once each", () => {
    const [known] = listStickies(full);
    if (!known) throw new Error("the canvas is empty");
    expect(importCanvas(full, { ...fileOf(0), stickies: [known] })).toEqual({ added: 0, skipped: 1 });
  });

  it("AC-1: a full canvas takes an edit, and a delete makes room for one add", () => {
    const [first] = listStickies(full);
    if (!first) throw new Error("the canvas is empty");
    expect(updateSticky(full, first.id, { x: 5 })).toBe(true);
    expect(deleteSticky(full, first.id)).toBe(true);
    expect(exceedsCanvasCap(full)).toBe(false);
    addSticky(full, ONE);
    expect(() => addSticky(full, ONE)).toThrow(CanvasFullError);
  });
});
