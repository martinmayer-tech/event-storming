import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CANVAS_ROOT,
  DEFAULT_PHASE,
  PHASES,
  PHASE_KINDS,
  PHASE_LABELS,
  STICKY_KINDS,
  addSticky,
  checkChangedStickies,
  checkRoots,
  isPhase,
  listStickies,
  phaseOf,
  setPhase,
} from "../src/index";

/** Builds the document state of a 0.9.0 canvas: 3 stickies and no canvas root. */
function canvasFrom090(): Y.Doc {
  const source = new Y.Doc();
  addSticky(source, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
  addSticky(source, { text: "Customer", kind: "actor", x: 10, y: 0 });
  addSticky(source, { text: "Stock?", kind: "hotspot", x: 20, y: 0 });
  const doc = new Y.Doc();
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(source));
  return doc;
}

describe("req-001 phases: constants", () => {
  it("lists the three phases in method order with their labels", () => {
    expect(PHASES).toEqual(["big-picture", "process-modelling", "software-design"]);
    expect(PHASE_LABELS).toEqual({
      "big-picture": "Big Picture",
      "process-modelling": "Process Modelling",
      "software-design": "Software Design",
    });
    expect(DEFAULT_PHASE).toBe("big-picture");
    expect(CANVAS_ROOT).toBe("canvas");
  });

  it("lists the kinds of each phase in STICKY_KINDS order", () => {
    expect(PHASE_KINDS["big-picture"]).toEqual([
      "domain-event",
      "actor",
      "external-system",
      "hotspot",
      "opportunity",
      "value-created",
      "value-destroyed",
      "glossary",
    ]);
    expect(PHASE_KINDS["process-modelling"]).toEqual([
      "domain-event",
      "command",
      "actor",
      "policy",
      "read-model",
      "external-system",
      "hotspot",
      "opportunity",
      "value-created",
      "value-destroyed",
      "glossary",
    ]);
    expect(PHASE_KINDS["software-design"]).toEqual(STICKY_KINDS.filter((kind) => kind !== "label"));
  });

  it("isPhase accepts only the three phase ids", () => {
    for (const phase of PHASES) {
      expect(isPhase(phase)).toBe(true);
    }
    for (const value of ["storming", "", "Big Picture", null, 1, undefined]) {
      expect(isPhase(value)).toBe(false);
    }
  });
});

describe("req-001 AC-1 model side: a canvas with no phase reads Big Picture", () => {
  it("reads big-picture on a new canvas and writes no root", () => {
    const doc = new Y.Doc();
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    expect(phaseOf(doc)).toBe("big-picture");
    expect(doc.share.has(CANVAS_ROOT)).toBe(false);
    expect(updates).toBe(0);
  });

  it("reads big-picture on a 0.9.0 canvas and keeps its 3 stickies unchanged", () => {
    const doc = canvasFrom090();
    const before = listStickies(doc);
    const state = Y.encodeStateAsUpdate(doc);
    expect(phaseOf(doc)).toBe("big-picture");
    expect(PHASE_KINDS[phaseOf(doc)]).toHaveLength(8);
    expect(listStickies(doc)).toEqual(before);
    expect(listStickies(doc)).toHaveLength(3);
    expect(doc.share.has(CANVAS_ROOT)).toBe(false);
    expect(Y.encodeStateAsUpdate(doc)).toEqual(state);
  });

  it("reads big-picture when the canvas root holds no phase key", () => {
    const doc = new Y.Doc();
    doc.getMap(CANVAS_ROOT);
    expect(phaseOf(doc)).toBe("big-picture");
  });
});

describe("req-001 setPhase", () => {
  it("writes the phase in one transaction and phaseOf reads it", () => {
    const doc = new Y.Doc();
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    setPhase(doc, "process-modelling");
    expect(updates).toBe(1);
    expect(phaseOf(doc)).toBe("process-modelling");
    expect(doc.getMap(CANVAS_ROOT).toJSON()).toEqual({ phase: "process-modelling" });
  });

  it("writes nothing when the stored phase already matches", () => {
    const doc = new Y.Doc();
    setPhase(doc, "software-design");
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    setPhase(doc, "software-design");
    expect(updates).toBe(0);
  });

  it("throws a RangeError for an unknown phase and changes nothing", () => {
    const doc = new Y.Doc();
    setPhase(doc, "process-modelling");
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    expect(() => setPhase(doc, "storming" as never)).toThrow(RangeError);
    expect(updates).toBe(0);
    expect(phaseOf(doc)).toBe("process-modelling");
  });

  it("syncs the phase to a second document", () => {
    const docA = new Y.Doc();
    const docB = canvasFrom090();
    setPhase(docA, "software-design");
    Y.applyUpdate(docB, Y.encodeStateAsUpdate(docA));
    expect(phaseOf(docB)).toBe("software-design");
  });

  it("leaves a document whose phase passes the schema check", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "a", x: 0, y: 0 });
    setPhase(doc, "software-design");
    expect(checkRoots(doc)).toBeNull();
    expect(checkChangedStickies(doc, [])).toBeNull();
  });
});

describe("req-001 AC-3 model side: the schema check covers the canvas root", () => {
  it("allows the stickies and canvas roots and refuses any other", () => {
    const doc = new Y.Doc();
    doc.getMap("stickies");
    doc.getMap(CANVAS_ROOT).set("phase", "big-picture");
    expect(checkRoots(doc)).toBeNull();
    doc.getMap("notes").set("k", 1);
    expect(checkRoots(doc)).toMatch(/root notes is not allowed/);
  });

  it("refuses a phase outside PHASES", () => {
    const doc = new Y.Doc();
    doc.getMap(CANVAS_ROOT).set("phase", "storming");
    expect(checkChangedStickies(doc, [])).toMatch(/phase/);
    expect(checkChangedStickies(doc, [], [CANVAS_ROOT])).toMatch(/phase/);
  });

  it("refuses a canvas key other than phase and name", () => {
    const doc = new Y.Doc();
    doc.getMap(CANVAS_ROOT).set("colour", "red");
    expect(checkChangedStickies(doc, [], [CANVAS_ROOT])).toMatch(/colour/);
  });

  it("refuses a forged phase that arrives through applyUpdate into a shadow", () => {
    const shadow = new Y.Doc();
    shadow.getMap("stickies");
    shadow.getMap(CANVAS_ROOT);
    setPhase(shadow, "process-modelling");
    const forged = new Y.Doc();
    Y.applyUpdate(forged, Y.encodeStateAsUpdate(shadow));
    forged.getMap(CANVAS_ROOT).set("phase", "storming");
    Y.applyUpdate(shadow, Y.encodeStateAsUpdate(forged));
    expect(checkChangedStickies(shadow, [], [CANVAS_ROOT])).toMatch(/phase/);
  });

  it("skips the canvas check when the changed roots omit canvas", () => {
    const doc = new Y.Doc();
    doc.getMap(CANVAS_ROOT).set("phase", "storming");
    expect(checkChangedStickies(doc, [], ["stickies"])).toBeNull();
  });

  it("passes a canvas root named in the roots that the document lacks", () => {
    const doc = new Y.Doc();
    expect(checkChangedStickies(doc, [], [CANVAS_ROOT])).toBeNull();
    expect(doc.share.has(CANVAS_ROOT)).toBe(false);
  });

  it("refuses a canvas root of another type", () => {
    const doc = new Y.Doc();
    doc.getArray(CANVAS_ROOT).push([1]);
    expect(checkChangedStickies(doc, [], [CANVAS_ROOT])).toMatch(/canvas root/);
  });
});
