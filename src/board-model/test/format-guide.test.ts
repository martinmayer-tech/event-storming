import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  FORMATS,
  FORMAT_GRAMMAR,
  GUIDE_FIRST_EVENTS,
  GUIDE_NEAR_RADIUS,
  GUIDE_STEP_IDS,
  WORKSHOP_STEPS,
  addConnector,
  addFrame,
  addSticky,
  buildFormatGuide,
  checkChangedWorkshop,
  formatGuideOf,
  formatSteps,
  grammarLine,
  isGuideStepId,
  kindInFormat,
  readWorkshop,
  setFormat,
  setGuideStepDone,
  startVote,
  revealVote,
  type GuideInput,
  type Sticky,
  type StickyKind,
} from "../src/index";

let next = 0;
/** A sticky at x, y with a fresh id. */
function sticky(kind: StickyKind, x: number, y = 0, extra: Partial<Sticky> = {}): Sticky {
  next += 1;
  return { id: `s${next}`, kind, text: kind, x, y, createdAt: next, ...extra };
}

function input(stickies: Sticky[], extra: Partial<GuideInput> = {}): GuideInput {
  return { stickies, connectors: [], frames: [], vote: null, guideDone: [], ...extra };
}

const hint = (guide: ReturnType<typeof buildFormatGuide>, id: string) => guide.hints.find((row) => row.id === id);
const step = (guide: ReturnType<typeof buildFormatGuide>, id: string) => guide.steps.find((row) => row.id === id);

describe("format steps", () => {
  it("gives each format a short list of steps with unique ids", () => {
    const ids = FORMATS.flatMap((format) => formatSteps(format).map((row) => row.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...GUIDE_STEP_IDS].sort());
    for (const format of FORMATS) {
      expect(formatSteps(format).length).toBeGreaterThanOrEqual(3);
      expect(formatSteps(format).length).toBeLessThanOrEqual(7);
    }
  });

  it("reuses the workshop steps for Big Picture, with their names and hints", () => {
    for (const row of formatSteps("big-picture")) {
      const workshop = WORKSHOP_STEPS.find((candidate) => candidate.id === row.id);
      expect(workshop).toBeDefined();
      expect(row.name).toBe(workshop?.name);
      expect(row.hint).toBe(workshop?.hint);
    }
  });

  it("names a step id only when a guide holds it", () => {
    expect(isGuideStepId("pm-commands")).toBe(true);
    expect(isGuideStepId("vote")).toBe(true);
    expect(isGuideStepId("kick-off")).toBe(false);
    expect(isGuideStepId(3)).toBe(false);
  });
});

describe("format grammar", () => {
  it("reads actor, command, aggregate, event, and policy for Software Design", () => {
    expect(FORMAT_GRAMMAR["software-design"]).toEqual([["actor"], ["command"], ["aggregate"], ["domain-event"], ["policy"]]);
    expect(grammarLine("software-design")).toBe("actor -> command -> aggregate -> domain-event -> policy");
  });

  it("names alternatives with or", () => {
    expect(grammarLine("big-picture")).toBe("actor or external-system -> domain-event -> hotspot or opportunity");
  });

  it("uses only kinds the format offers", () => {
    for (const format of FORMATS) {
      for (const group of FORMAT_GRAMMAR[format]) for (const kind of group) expect(kindInFormat(kind, format)).toBe(true);
    }
  });
});

describe("kinds outside the format", () => {
  it("treats a label as structure in every format", () => {
    for (const format of FORMATS) expect(kindInFormat("label", format)).toBe(true);
  });

  it("counts a command on a Big Picture board, and never refuses it", () => {
    const guide = buildFormatGuide("big-picture", input([sticky("command", 0), sticky("policy", 900), sticky("domain-event", 0)]));
    expect(hint(guide, "outside-format")).toEqual({ id: "outside-format", count: 2, text: "2 stickies are outside the Big Picture kinds" });
    expect(guide.outside).toBe(2);
  });

  it("counts none on a Software Design board", () => {
    const guide = buildFormatGuide("software-design", input([sticky("command", 0), sticky("policy", 900)]));
    expect(hint(guide, "outside-format")).toBeUndefined();
  });
});

describe("Big Picture checks and hints", () => {
  it("meets chaotic exploration from the first wall of events", () => {
    const events = Array.from({ length: GUIDE_FIRST_EVENTS - 1 }, (_, index) => sticky("domain-event", index * 200));
    expect(step(buildFormatGuide("big-picture", input(events)), "chaotic-exploration")?.met).toBe(false);
    events.push(sticky("domain-event", 5000));
    expect(step(buildFormatGuide("big-picture", input(events)), "chaotic-exploration")?.met).toBe(true);
  });

  it("meets the timeline step with a pivotal event, and people and systems with both kinds", () => {
    const board = [sticky("domain-event", 0, 0, { pivotal: true }), sticky("actor", 0, -200)];
    let guide = buildFormatGuide("big-picture", input(board));
    expect(step(guide, "enforce-timeline")?.met).toBe(true);
    expect(step(guide, "people-systems")?.met).toBe(false);
    board.push(sticky("external-system", 200, -200));
    guide = buildFormatGuide("big-picture", input(board));
    expect(step(guide, "people-systems")?.met).toBe(true);
  });

  it("counts events not validated and hotspots still open", () => {
    const board = [
      sticky("domain-event", 0, 0, { validated: true }),
      sticky("domain-event", 300),
      sticky("domain-event", 600),
      sticky("hotspot", 0, 300),
      sticky("hotspot", 300, 300, { resolved: true }),
    ];
    const guide = buildFormatGuide("big-picture", input(board));
    expect(hint(guide, "events-unvalidated")?.text).toBe("2 events are not validated yet");
    expect(hint(guide, "hotspots-open")?.text).toBe("1 hotspot is still open");
    expect(hint(guide, "no-pivotal")?.text).toBe("No pivotal event marks a phase yet");
    expect(step(guide, "walk-through")?.met).toBe(false);
    expect(step(guide, "problems-opportunities")?.met).toBe(true);
  });

  it("meets the vote step once the vote is revealed", () => {
    expect(step(buildFormatGuide("big-picture", input([], { vote: "open" })), "vote")?.met).toBe(false);
    expect(step(buildFormatGuide("big-picture", input([], { vote: "revealed" })), "vote")?.met).toBe(true);
  });
});

describe("Process Modelling checks and hints", () => {
  it("counts the events with no command, pairing by distance", () => {
    const board = [
      sticky("domain-event", 0),
      sticky("command", -150),
      sticky("domain-event", 2000),
      sticky("domain-event", 4000),
    ];
    const guide = buildFormatGuide("process-modelling", input(board));
    expect(hint(guide, "events-no-command")).toEqual({ id: "events-no-command", count: 2, text: "2 events have no command" });
    expect(step(guide, "pm-pick-flow")?.met).toBe(true);
    expect(step(guide, "pm-commands")?.met).toBe(false);
  });

  it("pairs a sticky past the near radius through a connector or an event link", () => {
    const event = sticky("domain-event", 0);
    const linked = sticky("command", 20, GUIDE_NEAR_RADIUS + 300, { event: event.id });
    const far = sticky("domain-event", 5000);
    const joined = sticky("command", 9000);
    const guide = buildFormatGuide(
      "process-modelling",
      input([event, linked, far, joined], { connectors: [{ from: joined.id, to: far.id }] }),
    );
    expect(hint(guide, "events-no-command")).toBeUndefined();
    expect(step(guide, "pm-commands")?.met).toBe(true);
  });

  it("counts commands with no actor, system, or policy, and with no read model", () => {
    const board = [
      sticky("command", 0),
      sticky("actor", 0, -200),
      sticky("read-model", 0, -350),
      sticky("command", 3000),
      sticky("command", 6000),
      sticky("policy", 6000, 200),
    ];
    const guide = buildFormatGuide("process-modelling", input(board));
    expect(hint(guide, "commands-no-trigger")?.text).toBe("1 command has no actor, system, or policy");
    expect(hint(guide, "commands-no-read-model")?.text).toBe("2 commands have no read model");
  });

  it("says how many policies lead to no command", () => {
    const board = [sticky("policy", 0), sticky("policy", 3000), sticky("policy", 6000), sticky("command", 6100)];
    const guide = buildFormatGuide("process-modelling", input(board));
    expect(hint(guide, "policies-no-command")?.text).toBe("2 policies lead to no command");
    expect(step(guide, "pm-policies")?.met).toBe(false);
  });
});

describe("Software Design checks and hints", () => {
  it("counts commands and events with no aggregate, aggregates in no frame, and aggregates with no command", () => {
    const board = [
      sticky("aggregate", 0),
      sticky("command", -150),
      sticky("domain-event", 150),
      sticky("command", 3000),
      sticky("domain-event", 3200),
      sticky("aggregate", 8000),
    ];
    const frames = [{ x: -500, y: -500, width: 1000, height: 1000 }];
    const guide = buildFormatGuide("software-design", input(board, { frames }));
    expect(hint(guide, "commands-no-aggregate")?.text).toBe("1 command has no aggregate");
    expect(hint(guide, "events-no-aggregate")?.text).toBe("1 event has no aggregate");
    expect(hint(guide, "aggregates-no-frame")?.text).toBe("1 aggregate sits in no frame");
    expect(hint(guide, "aggregates-no-command")?.text).toBe("1 aggregate takes no command");
    expect(step(guide, "sd-aggregates")?.met).toBe(false);
    expect(step(guide, "sd-contexts")?.met).toBe(false);
  });

  it("meets every step on a modelled board", () => {
    const board = [sticky("aggregate", 0), sticky("command", -150), sticky("domain-event", 150)];
    const frames = [{ x: -500, y: -500, width: 1000, height: 1000 }];
    const guide = buildFormatGuide("software-design", input(board, { frames }));
    expect(guide.steps.every((row) => row.met)).toBe(true);
    expect(guide.complete).toBe(true);
    expect(guide.next).toBeNull();
    expect(guide.hints).toEqual([]);
  });
});

describe("done steps and the next format", () => {
  it("counts a ticked step as done, and suggests the next format once all are done", () => {
    const ticks = formatSteps("process-modelling").map((row) => row.id);
    const partial = buildFormatGuide("process-modelling", input([], { guideDone: ticks.slice(1) }));
    expect(partial.done).toBe(ticks.length - 1);
    expect(partial.complete).toBe(false);
    expect(partial.next).toBeNull();
    const all = buildFormatGuide("process-modelling", input([], { guideDone: ticks }));
    expect(all.steps.every((row) => row.ticked && row.done && !row.met)).toBe(true);
    expect(all.complete).toBe(true);
    expect(all.next).toBe("software-design");
  });

  it("ignores a tick of another format's step", () => {
    const guide = buildFormatGuide("big-picture", input([], { guideDone: ["pm-commands"] }));
    expect(guide.done).toBe(0);
  });
});

describe("guide ticks in the workshop root", () => {
  it("adds and removes a tick, and reads it back from the document", () => {
    const doc = new Y.Doc();
    setGuideStepDone(doc, "pm-commands", true);
    setGuideStepDone(doc, "pm-commands", true);
    setGuideStepDone(doc, "sd-rules", true);
    expect(readWorkshop(doc).guideDone).toEqual(["pm-commands", "sd-rules"]);
    setGuideStepDone(doc, "pm-commands", false);
    expect(readWorkshop(doc).guideDone).toEqual(["sd-rules"]);
    setGuideStepDone(doc, "sd-rules", false);
    expect(doc.getMap("workshop").has("guideDone")).toBe(false);
  });

  it("refuses an unknown step id", () => {
    expect(() => setGuideStepDone(new Y.Doc(), "kick-off" as never, true)).toThrow(RangeError);
  });

  it("passes a valid list and refuses a bad one in the workshop check", () => {
    const doc = new Y.Doc();
    setGuideStepDone(doc, "vote", true);
    expect(checkChangedWorkshop(doc, "workshop", ["guideDone"])).toBeNull();
    doc.getMap("workshop").set("guideDone", ["vote", "vote"]);
    expect(checkChangedWorkshop(doc, "workshop", ["guideDone"])).toMatch(/guideDone/);
    doc.getMap("workshop").set("guideDone", ["nope"]);
    expect(checkChangedWorkshop(doc, "workshop", ["guideDone"])).toMatch(/guideDone/);
    doc.getMap("workshop").set("guideDone", "vote");
    expect(checkChangedWorkshop(doc, "workshop", ["guideDone"])).toMatch(/guideDone/);
  });

  it("builds the guide of a document from its format, stickies, frames, connectors, vote, and ticks", () => {
    const doc = new Y.Doc();
    setFormat(doc, "software-design");
    const aggregate = addSticky(doc, { kind: "aggregate", text: "Order", x: 0, y: 0 });
    const command = addSticky(doc, { kind: "command", text: "Place order", x: 5000, y: 0 });
    addConnector(doc, { from: command.id, to: aggregate.id });
    addFrame(doc, { name: "Sales", x: -100, y: -100, width: 400, height: 400 });
    startVote(doc);
    revealVote(doc);
    setGuideStepDone(doc, "sd-aggregates", true);
    const guide = formatGuideOf(doc);
    expect(guide.format).toBe("software-design");
    expect(step(guide, "sd-aggregates")?.done).toBe(true);
    expect(step(guide, "sd-contexts")?.met).toBe(true);
    expect(step(guide, "sd-rules")?.met).toBe(true);
    expect(guide.complete).toBe(true);
  });
});
