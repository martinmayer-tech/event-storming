// 0000176 REQ-001: glossary kind, rephrase flag, board templates, and wrap-up checks (ADR-0193).
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  BOARD_TEMPLATES,
  FRAMES_ROOT,
  LANES_ROOT,
  PHASES,
  PHASE_KINDS,
  STICKY_KINDS,
  WORKSHOP_ROOT,
  WRAP_UP_EVENTS_MAX,
  WRAP_UP_EVENTS_MIN,
  addSticky,
  applyTemplate,
  boardTemplate,
  checkChangedObjects,
  checkChangedStickies,
  checkChangedWorkshop,
  checkStickyValue,
  exportCanvas,
  getSticky,
  importCanvas,
  listFrames,
  listLanes,
  listStickies,
  parseStickyInput,
  parseStickyPatch,
  readWorkshop,
  setAskedMissing,
  stickiesOf,
  updateSticky,
  wrapUpChecks,
} from "../src/index";

describe("REQ-001 AC-1: the glossary kind", () => {
  it("comes after label, so every stored kind keeps its place", () => {
    expect(STICKY_KINDS.at(-2)).toBe("label");
    expect(STICKY_KINDS.at(-1)).toBe("glossary");
  });

  it("every phase palette offers it", () => {
    for (const phase of PHASES) expect(PHASE_KINDS[phase]).toContain("glossary");
  });

  it("a glossary sticky passes the schema check", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Booking: a confirmed seat", kind: "glossary", x: 0, y: 0 });
    expect(checkChangedStickies(doc, [sticky.id])).toBeNull();
    expect(parseStickyInput({ text: "Term", kind: "glossary", x: 0, y: 0 }).kind).toBe("glossary");
  });
});

describe("REQ-001 AC-2: the rephrase flag", () => {
  it("adds, reads, and clears the flag", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Payment phase", x: 0, y: 0, rephrase: true });
    expect(getSticky(doc, sticky.id)?.rephrase).toBe(true);
    updateSticky(doc, sticky.id, { rephrase: false });
    expect(getSticky(doc, sticky.id)?.rephrase).toBeUndefined();
    expect(stickiesOf(doc).get(sticky.id)?.has("rephrase")).toBe(false);
    updateSticky(doc, sticky.id, { rephrase: true });
    expect(getSticky(doc, sticky.id)?.rephrase).toBe(true);
  });

  it("the schema check accepts true and refuses any other value", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Payment phase", x: 0, y: 0, rephrase: true });
    const entry = stickiesOf(doc).get(sticky.id)!;
    expect(checkStickyValue(sticky.id, entry)).toBeNull();
    entry.set("rephrase", "yes");
    expect(checkStickyValue(sticky.id, entry)).toBe("rephrase is not true");
  });

  it("the REST bodies take a boolean only", () => {
    expect(parseStickyInput({ text: "A", x: 0, y: 0, rephrase: true }).rephrase).toBe(true);
    expect(parseStickyPatch({ rephrase: false }).rephrase).toBe(false);
    expect(() => parseStickyPatch({ rephrase: "yes" })).toThrow("rephrase is not a boolean");
  });

  it("export and import keep the flag", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Payment phase", x: 0, y: 0, rephrase: true });
    const data = exportCanvas(doc, "c1", new Date(0));
    expect(data.stickies[0]?.rephrase).toBe(true);
    const copy = new Y.Doc();
    importCanvas(copy, data);
    expect(listStickies(copy)[0]?.rephrase).toBe(true);
  });
});

describe("REQ-001 AC-3: board templates", () => {
  it("lists Blank, Big Picture, and Big Picture remote", () => {
    expect(BOARD_TEMPLATES.map((template) => template.id)).toEqual(["blank", "big-picture", "big-picture-remote"]);
    for (const template of BOARD_TEMPLATES) {
      expect(template.name.length).toBeGreaterThan(0);
      expect(template.description.length).toBeGreaterThan(0);
    }
    expect(boardTemplate("big-picture")?.name).toBe("Big Picture");
    expect(boardTemplate("nope")).toBeUndefined();
  });

  it("Blank writes nothing", () => {
    const doc = new Y.Doc();
    let updates = 0;
    doc.on("update", () => (updates += 1));
    applyTemplate(doc, "blank");
    expect(updates).toBe(0);
  });

  it("Big Picture seeds pivotal milestones, lanes, and a definitions frame in one transaction", () => {
    const doc = new Y.Doc();
    let updates = 0;
    doc.on("update", () => (updates += 1));
    applyTemplate(doc, "big-picture");
    expect(updates).toBe(1);
    const milestones = listStickies(doc).filter((sticky) => sticky.kind === "domain-event" && sticky.pivotal);
    expect(milestones.length).toBeGreaterThanOrEqual(4);
    // Milestones run left to right on one line.
    const xs = milestones.map((sticky) => sticky.x);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs.slice().sort((a, b) => a - b));
    expect(new Set(milestones.map((sticky) => sticky.y)).size).toBe(1);
    expect(listLanes(doc).length).toBeGreaterThanOrEqual(2);
    const definitions = listFrames(doc).find((frame) => frame.name === "Definitions");
    expect(definitions).toBeDefined();
    // Definitions sit below the flow, as the book places them.
    expect(definitions!.y).toBeGreaterThan(Math.max(...listLanes(doc).map((lane) => lane.y + lane.height)) - 1);
  });

  it("Big Picture remote adds a braindump frame, one frame per section, and the recipe label", () => {
    const doc = new Y.Doc();
    applyTemplate(doc, "big-picture-remote");
    const names = listFrames(doc).map((frame) => frame.name);
    expect(names).toContain("Braindump");
    expect(names).toContain("Definitions");
    const pivotal = listStickies(doc).filter((sticky) => sticky.pivotal).length;
    expect(names.filter((name) => name.startsWith("Section")).length).toBe(pivotal);
    const label = listStickies(doc).find((sticky) => sticky.kind === "label");
    expect(label?.text).toMatch(/braindump/i);
  });

  it("every template passes the update check", () => {
    for (const template of BOARD_TEMPLATES) {
      const doc = new Y.Doc();
      applyTemplate(doc, template.id);
      expect(checkChangedStickies(doc, stickiesOf(doc).keys()), template.id).toBeNull();
      expect(checkChangedObjects(doc, LANES_ROOT, doc.getMap(LANES_ROOT).keys()), template.id).toBeNull();
      expect(checkChangedObjects(doc, FRAMES_ROOT, doc.getMap(FRAMES_ROOT).keys()), template.id).toBeNull();
    }
  });

  it("an unknown template throws a RangeError and writes nothing", () => {
    const doc = new Y.Doc();
    expect(() => applyTemplate(doc, "nope")).toThrow(RangeError);
    expect(listStickies(doc)).toEqual([]);
  });

  it("can write the milestones alone, as the tutorial seed does", () => {
    const doc = new Y.Doc();
    applyTemplate(doc, "big-picture", { milestonesOnly: true });
    expect(listStickies(doc).every((sticky) => sticky.pivotal)).toBe(true);
    expect(listLanes(doc)).toEqual([]);
    expect(listFrames(doc)).toEqual([]);
  });
});

describe("REQ-001 AC-4: wrap-up checks", () => {
  function board(events: number, hotspots: number, systems: number): Y.Doc {
    const doc = new Y.Doc();
    for (let index = 0; index < events; index += 1) addSticky(doc, { text: `E${index}`, x: index, y: 0 });
    for (let index = 0; index < hotspots; index += 1) addSticky(doc, { text: "H", kind: "hotspot", x: 0, y: 0 });
    for (let index = 0; index < systems; index += 1) addSticky(doc, { text: "S", kind: "external-system", x: 0, y: 0 });
    return doc;
  }

  it("counts events against 100 to 200, hotspots, and systems", () => {
    expect([WRAP_UP_EVENTS_MIN, WRAP_UP_EVENTS_MAX]).toEqual([100, 200]);
    const few = wrapUpChecks(board(3, 0, 0));
    expect(few).toMatchObject({ events: 3, eventsMet: false, hotspots: 0, hotspotsMet: false, systems: 0, systemsMet: false, askedMissing: false });
    const good = wrapUpChecks(board(120, 2, 1));
    expect(good).toMatchObject({ events: 120, eventsMet: true, hotspotsMet: true, systemsMet: true });
    expect(wrapUpChecks(board(201, 1, 1)).eventsMet).toBe(false);
  });

  it("the owner's what-is-missing tick lives in the workshop root", () => {
    const doc = new Y.Doc();
    setAskedMissing(doc, true);
    expect(readWorkshop(doc).askedMissing).toBe(true);
    expect(wrapUpChecks(doc).askedMissing).toBe(true);
    expect(checkChangedWorkshop(doc, WORKSHOP_ROOT, ["askedMissing"])).toBeNull();
    setAskedMissing(doc, false);
    expect(doc.getMap(WORKSHOP_ROOT).has("askedMissing")).toBe(false);
    doc.getMap(WORKSHOP_ROOT).set("askedMissing", "yes");
    expect(checkChangedWorkshop(doc, WORKSHOP_ROOT, ["askedMissing"])).toBe("askedMissing is not true");
  });
});
