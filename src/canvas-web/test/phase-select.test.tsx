import {
  CANVAS_ROOT,
  addSticky,
  listStickies,
  phaseOf,
  setPhase,
} from "@event-storming/board-model";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasAccess, CanvasSession } from "../src/session";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

const BIG_PICTURE_NAMES = ["Domain event", "Actor", "External system", "Hotspot"];
const PROCESS_MODELLING_NAMES = [
  "Domain event",
  "Command",
  "Actor",
  "Policy",
  "Read model",
  "External system",
  "Hotspot",
];
const SOFTWARE_DESIGN_NAMES = [
  "Domain event",
  "Command",
  "Actor",
  "Policy",
  "Read model",
  "External system",
  "Aggregate",
  "Hotspot",
];

function createSession(
  access: CanvasAccess = { state: "granted", readOnly: false },
  doc = new Y.Doc(),
): CanvasSession {
  return {
    doc,
    status: "connected",
    access,
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

function phaseSelect(): HTMLSelectElement {
  return screen.getByRole("combobox", { name: "Phase" });
}

function selectedPhase(): string | undefined {
  return phaseSelect().selectedOptions[0]?.textContent ?? undefined;
}

function paletteNames(): Array<string | null> {
  const picker = screen.getByRole<HTMLSelectElement>("combobox", { name: "Sticky kind" });
  return Array.from(picker.options, (option) => option.textContent);
}

function legendNames(): Array<string | null> {
  const legend = screen.getByRole("list", { name: "Legend" });
  return within(legend)
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

/** Copies the whole state of one document into another, as a remote change. */
function sync(from: Y.Doc, to: Y.Doc): void {
  act(() => {
    Y.applyUpdate(to, Y.encodeStateAsUpdate(from, Y.encodeStateVector(to)));
  });
}

afterEach(() => {
  cleanup();
});

describe("0000010 req-001-canvas-phases", () => {
  it("AC-1: a new canvas reads Big Picture and offers its four kinds", () => {
    render(<CanvasPage canvasId="new-canvas" session={createSession()} />);

    expect(selectedPhase()).toBe("Big Picture");
    expect(Array.from(phaseSelect().options, (option) => option.textContent)).toEqual([
      "Big Picture",
      "Process Modelling",
      "Software Design",
    ]);
    expect(paletteNames()).toEqual(BIG_PICTURE_NAMES);
    expect(legendNames()).toEqual(BIG_PICTURE_NAMES);
  });

  it("AC-1: an old canvas opens at Big Picture with no canvas root written", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Place order", kind: "command", x: 240, y: 0 });
    addSticky(session.doc, { text: "Order", kind: "aggregate", x: 480, y: 0 });
    const before = listStickies(session.doc);
    const updates: Uint8Array[] = [];
    session.doc.on("update", (update: Uint8Array) => updates.push(update));

    render(<CanvasPage canvasId="old-canvas" session={session} />);

    expect(selectedPhase()).toBe("Big Picture");
    expect(paletteNames()).toEqual(BIG_PICTURE_NAMES);
    expect(listStickies(session.doc)).toEqual(before);
    expect(updates).toEqual([]);
    const copy = new Y.Doc();
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(session.doc));
    expect(copy.share.has(CANVAS_ROOT)).toBe(false);
  });

  it("AC-2: an editor sets the phase and the palette and legend follow", () => {
    const session = createSession();
    render(<CanvasPage canvasId="editor-canvas" session={session} />);

    expect(phaseSelect().disabled).toBe(false);
    fireEvent.change(phaseSelect(), { target: { value: "process-modelling" } });

    expect(phaseOf(session.doc)).toBe("process-modelling");
    expect(selectedPhase()).toBe("Process Modelling");
    expect(paletteNames()).toEqual(PROCESS_MODELLING_NAMES);
    expect(legendNames()).toEqual(PROCESS_MODELLING_NAMES);
  });

  it("AC-2: a remote phase change reaches the select, palette, and an aggregate sticky's form", () => {
    const remote = new Y.Doc();
    const session = createSession();
    const aggregate = addSticky(remote, { text: "Order", kind: "aggregate", x: 0, y: 0 });
    sync(remote, session.doc);
    render(<CanvasPage canvasId="shared-canvas" session={session} />);

    setPhase(remote, "process-modelling");
    sync(remote, session.doc);

    expect(selectedPhase()).toBe("Process Modelling");
    expect(paletteNames()).toEqual(PROCESS_MODELLING_NAMES);
    expect(screen.getByText("Order")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Edit Aggregate: Order" }));
    const form = screen.getByRole("form", { name: "Edit sticky" });
    const kind = within(form).getByLabelText<HTMLSelectElement>("Kind");
    expect(kind.value).toBe("aggregate");
    expect(Array.from(kind.options, (option) => option.textContent)).toEqual(
      SOFTWARE_DESIGN_NAMES,
    );
    fireEvent.change(within(form).getByLabelText("Text"), { target: { value: "Basket" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));
    expect(listStickies(session.doc).find((s) => s.id === aggregate.id)).toMatchObject({
      kind: "aggregate",
      text: "Basket",
    });

    setPhase(remote, "software-design");
    sync(remote, session.doc);
    expect(paletteNames()).toEqual(SOFTWARE_DESIGN_NAMES);
  });

  it("AC-2: the edit form offers the phase kinds plus the sticky's own kind", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Place order", kind: "command", x: 0, y: 0 });
    render(<CanvasPage canvasId="form-canvas" session={session} />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Command: Place order" }));
    const kind = within(screen.getByRole("form", { name: "Edit sticky" })).getByLabelText<HTMLSelectElement>("Kind");
    expect(Array.from(kind.options, (option) => option.textContent)).toEqual([
      "Domain event",
      "Command",
      "Actor",
      "External system",
      "Hotspot",
    ]);
  });

  it("AC-2: a viewer sees the select disabled, and it follows remote changes", () => {
    const remote = new Y.Doc();
    const session = createSession({ state: "granted", readOnly: true });
    render(<CanvasPage canvasId="viewer-canvas" session={session} />);

    expect(phaseSelect().disabled).toBe(true);
    setPhase(remote, "software-design");
    sync(remote, session.doc);

    expect(selectedPhase()).toBe("Software Design");
    expect(phaseSelect().disabled).toBe(true);
    expect(legendNames()).toEqual(SOFTWARE_DESIGN_NAMES);
  });

  it("the palette falls back to the first phase kind when the phase drops the chosen kind", () => {
    const session = createSession();
    setPhase(session.doc, "software-design");
    render(<CanvasPage canvasId="fallback-canvas" session={session} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Sticky kind" }), {
      target: { value: "aggregate" },
    });
    fireEvent.change(phaseSelect(), { target: { value: "big-picture" } });
    expect(
      screen.getByRole<HTMLSelectElement>("combobox", { name: "Sticky kind" }).value,
    ).toBe("domain-event");
    fireEvent.change(screen.getByRole("textbox", { name: "Sticky text" }), {
      target: { value: "Order placed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));
    expect(listStickies(session.doc).map((sticky) => sticky.kind)).toEqual(["domain-event"]);
  });
});
