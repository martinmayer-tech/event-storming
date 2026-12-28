import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CANVAS_FORMAT,
  CanvasJsonError,
  MAX_STICKY_NOTE_LENGTH,
  StickyInputError,
  addSticky,
  checkChangedStickies,
  checkStickyValue,
  exportCanvas,
  importCanvas,
  listStickies,
  parseCanvasJson,
  parseStickyInput,
  parseStickyPatch,
  phaseOf,
  serialiseCanvas,
  setPhase,
  updateSticky,
} from "../src/index";

const ID_A = "11111111-1111-4111-8111-111111111111";
const ID_B = "22222222-2222-4222-8222-222222222222";
const NOW = new Date("2026-12-10T18:00:00.000Z");

function expectInputError(run: () => unknown, reason: RegExp): void {
  let caught: unknown;
  try {
    run();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(StickyInputError);
  expect((caught as StickyInputError).reason).toMatch(reason);
}

function expectFileError(text: string, reason: RegExp): void {
  let caught: unknown;
  try {
    parseCanvasJson(text);
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(CanvasJsonError);
  expect((caught as CanvasJsonError).message).toMatch(reason);
}

function stickyEntry(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    kind: "domain-event",
    text: "Order placed",
    x: 1,
    y: 2,
    createdAt: 100,
    ...overrides,
  };
}

function file(version: number, overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    format: CANVAS_FORMAT,
    version,
    canvasId: "workshop-1",
    exportedAt: NOW.toISOString(),
    stickies: [stickyEntry(ID_A)],
    ...overrides,
  });
}

describe("req-003 notes: sticky operations", () => {
  it("sets the note limit at 500 characters", () => {
    expect(MAX_STICKY_NOTE_LENGTH).toBe(500);
  });

  it("addSticky stores a non-empty note and listStickies returns it", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order placed", note: "Runs on Kafka", x: 0, y: 0 });
    expect(sticky.note).toBe("Runs on Kafka");
    expect(stickyMapOf(doc, sticky.id).get("note")).toBe("Runs on Kafka");
    expect(listStickies(doc)[0]?.note).toBe("Runs on Kafka");
  });

  it("addSticky stores no key for an empty note", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", note: "", x: 0, y: 0 });
    expect("note" in sticky).toBe(false);
    expect(stickyMapOf(doc, sticky.id).has("note")).toBe(false);
    expect("note" in (listStickies(doc)[0] as object)).toBe(false);
  });

  it("addSticky and updateSticky refuse a note over 500 characters", () => {
    const doc = new Y.Doc();
    const long = "n".repeat(MAX_STICKY_NOTE_LENGTH + 1);
    expect(() => addSticky(doc, { text: "a", note: long, x: 0, y: 0 })).toThrow(RangeError);
    const sticky = addSticky(doc, { text: "a", x: 0, y: 0 });
    expect(() => updateSticky(doc, sticky.id, { note: long })).toThrow(RangeError);
    expect(stickyMapOf(doc, sticky.id).has("note")).toBe(false);
  });

  it("updateSticky sets a note, and an empty note deletes the key", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", x: 0, y: 0 });
    expect(updateSticky(doc, sticky.id, { note: "Runs on Kafka" })).toBe(true);
    expect(listStickies(doc)[0]?.note).toBe("Runs on Kafka");
    expect(updateSticky(doc, sticky.id, { note: "" })).toBe(true);
    expect(stickyMapOf(doc, sticky.id).has("note")).toBe(false);
    expect("note" in (listStickies(doc)[0] as object)).toBe(false);
  });

  it("updateSticky writes nothing for an empty note on a sticky with none", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", x: 0, y: 0 });
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    updateSticky(doc, sticky.id, { note: "" });
    expect(updates).toBe(0);
  });

  it("listStickies drops a note that is not a non-empty string", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", x: 0, y: 0 });
    stickyMapOf(doc, sticky.id).set("note", 5);
    expect("note" in (listStickies(doc)[0] as object)).toBe(false);
  });
});

describe("req-003 AC-2 model side: the schema check covers the note", () => {
  it("passes a note of 500 characters and refuses 501", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", x: 0, y: 0 });
    const map = stickyMapOf(doc, sticky.id);
    map.set("note", "n".repeat(MAX_STICKY_NOTE_LENGTH));
    expect(checkStickyValue(sticky.id, map)).toBeNull();
    map.set("note", "n".repeat(MAX_STICKY_NOTE_LENGTH + 1));
    expect(checkStickyValue(sticky.id, map)).toMatch(/note exceeds 500 characters/);
    expect(checkChangedStickies(doc, [sticky.id])).toMatch(/note/);
  });

  it("refuses a note of type number", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", x: 0, y: 0 });
    const map = stickyMapOf(doc, sticky.id);
    map.set("note", 7);
    expect(checkStickyValue(sticky.id, map)).toMatch(/note is not a string/);
  });

  it("passes markup in a note as plain data", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", note: "<b>x</b>", x: 0, y: 0 });
    expect(checkChangedStickies(doc, [sticky.id])).toBeNull();
    expect(listStickies(doc)[0]?.note).toBe("<b>x</b>");
  });
});

describe("req-003 notes: REST body parsers", () => {
  it("parseStickyInput accepts a note", () => {
    expect(parseStickyInput({ text: "a", note: "Runs on Kafka", x: 1, y: 2 })).toEqual({
      text: "a",
      note: "Runs on Kafka",
      x: 1,
      y: 2,
    });
  });

  it("parseStickyInput refuses a long or non-string note", () => {
    expectInputError(
      () => parseStickyInput({ text: "a", note: "n".repeat(501), x: 1, y: 2 }),
      /note exceeds 500 characters/,
    );
    expectInputError(
      () => parseStickyInput({ text: "a", note: 5, x: 1, y: 2 }),
      /note is not a string/,
    );
  });

  it("parseStickyPatch accepts a note alone, and an empty note to clear it", () => {
    expect(parseStickyPatch({ note: "Runs on Kafka" })).toEqual({ note: "Runs on Kafka" });
    expect(parseStickyPatch({ note: "" })).toEqual({ note: "" });
  });

  it("parseStickyPatch refuses a long or non-string note", () => {
    expectInputError(() => parseStickyPatch({ note: "n".repeat(501) }), /note exceeds/);
    expectInputError(() => parseStickyPatch({ note: null }), /note is not a string/);
  });
});

describe("req-003 AC-3: notes and the phase survive a canvas file", () => {
  it("exports version 2 with the phase and the note, and imports both into a new canvas", () => {
    const source = new Y.Doc();
    setPhase(source, "process-modelling");
    addSticky(source, { text: "Order placed", note: "Runs on Kafka", x: 0, y: 0 });
    addSticky(source, { text: "Place order", kind: "command", x: 10, y: 0 });

    const data = exportCanvas(source, "workshop-1", NOW);
    expect(data.version).toBe(2);
    expect(data.workshopFormat).toBe("process-modelling");
    const text = serialiseCanvas(data);

    const target = new Y.Doc();
    expect(importCanvas(target, parseCanvasJson(text))).toEqual({ added: 2, skipped: 0 });
    expect(listStickies(target)).toEqual(listStickies(source));
    expect(listStickies(target).filter((s) => s.note === "Runs on Kafka")).toHaveLength(1);
    expect(phaseOf(target)).toBe("process-modelling");
  });

  it("writes note only on a sticky that holds one", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "a", x: 0, y: 0 });
    const data = exportCanvas(doc, "c", NOW);
    expect("note" in (data.stickies[0] as object)).toBe(false);
    expect(data.workshopFormat).toBe("big-picture");
  });

  it("imports a version 1 file from 0.9.0 with no note and leaves the phase Big Picture", () => {
    const data = parseCanvasJson(file(1));
    expect(data.version).toBe(1);
    expect("phase" in data).toBe(false);
    const doc = new Y.Doc();
    importCanvas(doc, data);
    expect(listStickies(doc)).toHaveLength(1);
    expect("note" in (listStickies(doc)[0] as object)).toBe(false);
    expect(phaseOf(doc)).toBe("big-picture");
    expect(doc.share.has("canvas")).toBe(false);
  });

  it("drops phase and note from a version 1 file", () => {
    const data = parseCanvasJson(
      file(1, { phase: "software-design", stickies: [stickyEntry(ID_A, { note: "x" })] }),
    );
    expect("phase" in data).toBe(false);
    expect("note" in (data.stickies[0] as object)).toBe(false);
  });

  it("refuses a version 3 file with unsupported format or version", () => {
    expectFileError(file(3), /unsupported format or version/);
  });

  it("refuses a version 2 note over 500 characters or of another type", () => {
    expectFileError(
      file(2, { stickies: [stickyEntry(ID_A, { note: "n".repeat(501) })] }),
      /sticky 1 has an invalid note/,
    );
    expectFileError(
      file(2, { stickies: [stickyEntry(ID_A, { note: 5 })] }),
      /sticky 1 has an invalid note/,
    );
  });

  it("accepts a version 2 note of 500 characters and reads an empty note as none", () => {
    const data = parseCanvasJson(
      file(2, {
        stickies: [
          stickyEntry(ID_A, { note: "n".repeat(500) }),
          stickyEntry(ID_B, { note: "" }),
        ],
      }),
    );
    expect(data.stickies[0]?.note).toHaveLength(500);
    expect("note" in (data.stickies[1] as object)).toBe(false);
  });

  it("refuses a version 2 phase outside PHASES", () => {
    expectFileError(file(2, { phase: "storming" }), /phase/);
    expectFileError(file(2, { phase: 3 }), /phase/);
  });

  it("leaves the canvas phase as it stands when a version 2 file names none", () => {
    const doc = new Y.Doc();
    setPhase(doc, "software-design");
    importCanvas(doc, parseCanvasJson(file(2)));
    expect(phaseOf(doc)).toBe("software-design");
  });

  it("sets the phase in the first import transaction", () => {
    const doc = new Y.Doc();
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    importCanvas(doc, parseCanvasJson(file(2, { phase: "software-design" })));
    expect(updates).toBe(1);
    expect(phaseOf(doc)).toBe("software-design");
  });

  it("sets the phase from a file with no stickies", () => {
    const doc = new Y.Doc();
    importCanvas(doc, parseCanvasJson(file(2, { phase: "process-modelling", stickies: [] })));
    expect(phaseOf(doc)).toBe("process-modelling");
  });
});

function stickyMapOf(doc: Y.Doc, id: string): Y.Map<unknown> {
  const map = doc.getMap<Y.Map<unknown>>("stickies").get(id);
  if (map === undefined) {
    throw new Error("sticky missing");
  }
  return map;
}
