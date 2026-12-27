import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CANVAS_ROOT,
  DEFAULT_CANVAS_NAME,
  MAX_CANVAS_NAME_LENGTH,
  addSticky,
  checkChangedStickies,
  exportCanvas,
  hasCanvasName,
  importCanvas,
  isCanvasName,
  nameOf,
  normaliseCanvasName,
  parseCanvasJson,
  serialiseCanvas,
  setCanvasName,
  type CanvasJson,
} from "../src/index";

const NOW = new Date("2026-12-27T08:00:00.000Z");

describe("0000165 REQ-001 canvas names (ADR-0181)", () => {
  it("AC-1: a canvas with no name reads Untitled canvas and holds no root", () => {
    const doc = new Y.Doc();
    expect(nameOf(doc)).toBe(DEFAULT_CANVAS_NAME);
    expect(DEFAULT_CANVAS_NAME).toBe("Untitled canvas");
    expect(hasCanvasName(doc)).toBe(false);
    expect(doc.share.has(CANVAS_ROOT)).toBe(false);
  });

  it("AC-2: setCanvasName stores a name, and a second write of it changes nothing", () => {
    const doc = new Y.Doc();
    setCanvasName(doc, "Checkout flow");
    expect(nameOf(doc)).toBe("Checkout flow");
    expect(hasCanvasName(doc)).toBe(true);
    let updates = 0;
    doc.on("update", () => (updates += 1));
    setCanvasName(doc, "Checkout flow");
    expect(updates).toBe(0);
  });

  it("AC-3: a name holds 1 to 80 code points with no space at either end", () => {
    expect(MAX_CANVAS_NAME_LENGTH).toBe(80);
    expect(isCanvasName("a")).toBe(true);
    expect(isCanvasName("a".repeat(80))).toBe(true);
    expect(isCanvasName("😀".repeat(80))).toBe(true);
    expect(isCanvasName("a".repeat(81))).toBe(false);
    expect(isCanvasName("")).toBe(false);
    expect(isCanvasName(" padded")).toBe(false);
    expect(isCanvasName("padded ")).toBe(false);
    expect(isCanvasName(42)).toBe(false);
    expect(isCanvasName(null)).toBe(false);
  });

  it("AC-3: a name holds no control, separator, bidi, or lone surrogate character", () => {
    for (const bad of ["a\u0000b", "a\nb", "a\tb", "a\u007fb", "a\u2028b", "a\u202eb", "a\u2066b", "a\ud800b", "a\udc00b"]) {
      expect(isCanvasName(bad)).toBe(false);
    }
    expect(isCanvasName("Café – Zürich ✓")).toBe(true);
  });

  it("AC-3: normaliseCanvasName trims and refuses what stays invalid", () => {
    expect(normaliseCanvasName("  Driver app  ")).toBe("Driver app");
    expect(normaliseCanvasName("   ")).toBeNull();
    expect(normaliseCanvasName("a\u0007")).toBeNull();
    expect(normaliseCanvasName(7)).toBeNull();
  });

  it("AC-3: setCanvasName throws for a bad name and writes nothing", () => {
    const doc = new Y.Doc();
    expect(() => setCanvasName(doc, " spaced ")).toThrow(RangeError);
    expect(doc.share.has(CANVAS_ROOT)).toBe(false);
  });

  it("AC-4: the document check accepts a valid name and refuses a bad one", () => {
    const good = new Y.Doc();
    setCanvasName(good, "Billing incidents");
    expect(checkChangedStickies(good, [], [CANVAS_ROOT])).toBeNull();
    const bad = new Y.Doc();
    bad.getMap(CANVAS_ROOT).set("name", "x".repeat(81));
    expect(checkChangedStickies(bad, [], [CANVAS_ROOT])).toBe("name is not a valid canvas name");
    const notText = new Y.Doc();
    notText.getMap(CANVAS_ROOT).set("name", 5);
    expect(checkChangedStickies(notText, [], [CANVAS_ROOT])).toMatch(/name/);
  });
});

describe("0000165 REQ-001 AC-5: export and import carry the name (ADR-0181)", () => {
  it("export writes the name only when the canvas holds one", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Paid", x: 0, y: 0 });
    expect("name" in exportCanvas(doc, "c1", NOW)).toBe(false);
    setCanvasName(doc, "Loyalty points");
    const data = exportCanvas(doc, "c1", NOW);
    expect(data.name).toBe("Loyalty points");
    expect(parseCanvasJson(serialiseCanvas(data)).name).toBe("Loyalty points");
  });

  it("the parser trims a name and refuses a bad one", () => {
    const base = { format: "eventstorming-canvas", version: 2, canvasId: "c1", exportedAt: NOW.toISOString(), stickies: [] };
    expect(parseCanvasJson(JSON.stringify({ ...base, name: "  Driver app " })).name).toBe("Driver app");
    expect(() => parseCanvasJson(JSON.stringify({ ...base, name: "" }))).toThrow(/name/);
    expect(() => parseCanvasJson(JSON.stringify({ ...base, name: 3 }))).toThrow(/name/);
    expect("name" in parseCanvasJson(JSON.stringify(base))).toBe(false);
    // Version 1 files hold no name, so the parser ignores the key there.
    expect("name" in parseCanvasJson(JSON.stringify({ ...base, version: 1, name: "" }))).toBe(false);
  });

  it("import names a canvas with no name and keeps a name the canvas holds", () => {
    const file: CanvasJson = {
      format: "eventstorming-canvas",
      version: 2,
      name: "Warehouse returns",
      canvasId: "c1",
      exportedAt: NOW.toISOString(),
      stickies: [],
    };
    const fresh = new Y.Doc();
    importCanvas(fresh, file);
    expect(nameOf(fresh)).toBe("Warehouse returns");
    const named = new Y.Doc();
    setCanvasName(named, "Kept");
    importCanvas(named, file);
    expect(nameOf(named)).toBe("Kept");
  });
});
