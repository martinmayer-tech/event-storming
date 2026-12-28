import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import * as model from "../src/index";
import {
  CANVAS_ROOT,
  DEFAULT_FORMAT,
  FORMATS,
  FORMAT_KINDS,
  FORMAT_LABELS,
  PHASES,
  addSticky,
  applyStickyBatch,
  checkStickyValue,
  exportCanvas,
  formatOf,
  importCanvas,
  isFormat,
  listStickies,
  parseCanvasJson,
  parseStickyBatch,
  parseStickyInput,
  parseStickyPatch,
  phaseOf,
  setFormat,
  stickiesOf,
  updateSticky,
} from "../src/index";

const MARK = { batch: "b0000000-0000-4000-8000-000000000001", author: "agent:test" };

describe("REQ-001: the workshop format", () => {
  it("AC-1 names the three formats with their labels and kinds", () => {
    expect(FORMATS).toEqual(["big-picture", "process-modelling", "software-design"]);
    expect(FORMAT_LABELS["process-modelling"]).toBe("Process Modelling");
    expect(DEFAULT_FORMAT).toBe("big-picture");
    expect(FORMAT_KINDS["big-picture"]).toContain("domain-event");
    expect(isFormat("software-design")).toBe(true);
    expect(isFormat("phase-2")).toBe(false);
  });

  it("AC-1 keeps the old phase names as aliases of the format names", () => {
    expect(PHASES).toBe(FORMATS);
    expect(model.PHASE_LABELS).toBe(FORMAT_LABELS);
    expect(model.PHASE_KINDS).toBe(FORMAT_KINDS);
    expect(model.DEFAULT_PHASE).toBe(DEFAULT_FORMAT);
  });

  it("AC-2 stores the format under the old phase key, so saved boards keep it", () => {
    const doc = new Y.Doc();
    expect(formatOf(doc)).toBe("big-picture");
    setFormat(doc, "process-modelling");
    expect(doc.getMap(CANVAS_ROOT).get("phase")).toBe("process-modelling");
    expect(phaseOf(doc)).toBe("process-modelling");
    const old = new Y.Doc();
    old.getMap(CANVAS_ROOT).set("phase", "software-design");
    expect(formatOf(old)).toBe("software-design");
    expect(() => setFormat(doc, "nope" as never)).toThrow(RangeError);
  });

  it("AC-3 writes workshopFormat to the canvas file and no phase", () => {
    const doc = new Y.Doc();
    setFormat(doc, "software-design");
    const file = exportCanvas(doc, "c") as Record<string, unknown>;
    expect(file.workshopFormat).toBe("software-design");
    expect(file).not.toHaveProperty("phase");
    expect(file.version).toBe(2);
    const back = new Y.Doc();
    importCanvas(back, parseCanvasJson(JSON.stringify(file)));
    expect(formatOf(back)).toBe("software-design");
  });

  it("AC-3 imports an older file that names the phase", () => {
    const text = JSON.stringify({
      format: "eventstorming-canvas",
      version: 2,
      phase: "process-modelling",
      canvasId: "c",
      exportedAt: "2026-12-28T00:00:00Z",
      stickies: [],
    });
    const parsed = parseCanvasJson(text);
    expect(parsed.workshopFormat).toBe("process-modelling");
    const doc = new Y.Doc();
    importCanvas(doc, parsed);
    expect(formatOf(doc)).toBe("process-modelling");
  });

  it("AC-3 refuses an unknown workshopFormat", () => {
    const text = JSON.stringify({
      format: "eventstorming-canvas",
      version: 2,
      workshopFormat: "phase-1",
      canvasId: "c",
      exportedAt: "2026-12-28T00:00:00Z",
      stickies: [],
    });
    expect(() => parseCanvasJson(text)).toThrow(/workshopFormat/);
  });
});

describe("REQ-002: a pivotal event carries no phase label", () => {
  it("AC-1 a sticky read from the board holds no pivotalLabel, even when an old one is stored", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order paid", x: 0, y: 0, pivotal: true });
    stickiesOf(doc).get(sticky.id)!.set("pivotalLabel", "Phase 2");
    expect(listStickies(doc)[0]).toMatchObject({ pivotal: true, text: "Order paid" });
    expect(listStickies(doc)[0]).not.toHaveProperty("pivotalLabel");
  });

  it("AC-1 an export writes no pivotalLabel, and an old file with one imports without it", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order paid", x: 0, y: 0, pivotal: true });
    stickiesOf(doc).get(sticky.id)!.set("pivotalLabel", "Phase 2");
    const file = exportCanvas(doc, "c");
    expect(file.stickies[0]).not.toHaveProperty("pivotalLabel");
    const old = { ...file, stickies: [{ ...file.stickies[0], pivotalLabel: "Phase 2" }] };
    const back = new Y.Doc();
    importCanvas(back, parseCanvasJson(JSON.stringify(old)));
    expect(listStickies(back)[0]).toMatchObject({ pivotal: true });
    expect([...stickiesOf(back).values()][0]!.has("pivotalLabel")).toBe(false);
  });

  it("AC-2 a REST body with pivotalLabel marks the event pivotal and keeps no label", () => {
    expect(parseStickyInput({ text: "a", x: 0, y: 0, pivotalLabel: "Phase 2" })).toEqual({ text: "a", x: 0, y: 0, pivotal: true });
    expect(parseStickyPatch({ pivotalLabel: "Phase 3" })).toEqual({ pivotal: true });
    expect(parseStickyPatch({ pivotalLabel: null })).toEqual({});
    expect(parseStickyPatch({ text: "b", pivotalLabel: null })).toEqual({ text: "b" });
  });

  it("AC-2 a batch sticky with pivotalLabel lands pivotal with no label", () => {
    const doc = new Y.Doc();
    const result = applyStickyBatch(doc, parseStickyBatch({ stickies: [{ text: "Order paid", pivotalLabel: "Phase 2" }] }), MARK);
    expect(result.stickies[0]).toMatchObject({ pivotal: true });
    expect(result.stickies[0]).not.toHaveProperty("pivotalLabel");
    expect([...stickiesOf(doc).values()][0]!.has("pivotalLabel")).toBe(false);
  });

  it("AC-3 an old label still passes the schema check", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order paid", x: 0, y: 0, pivotal: true });
    const map = stickiesOf(doc).get(sticky.id)!;
    map.set("pivotalLabel", "Phase 2");
    expect(checkStickyValue(sticky.id, map)).toBeNull();
  });

  it("AC-3 any write to the pivotal flag deletes an old label in the same transaction", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order paid", x: 0, y: 0, pivotal: true });
    const map = stickiesOf(doc).get(sticky.id)!;
    map.set("pivotalLabel", "Phase 2");
    let transactions = 0;
    doc.on("afterTransaction", () => {
      transactions += 1;
    });
    expect(updateSticky(doc, sticky.id, { pivotal: true })).toBe(true);
    expect(transactions).toBe(1);
    expect(map.has("pivotalLabel")).toBe(false);
    expect(map.get("pivotal")).toBe(true);
  });

  it("AC-3 the label writer is gone from the model", () => {
    expect("setPivotalLabel" in model).toBe(false);
  });
});
