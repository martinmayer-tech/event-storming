import {
  CANVAS_ROOT,
  addSticky,
  listStickies,
  formatOf,
  setFormat,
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
import { chooseKind, pickerNames, pickerValue } from "./kindPicker";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

const BIG_PICTURE_NAMES = [
  "Domain event",
  "Actor",
  "External system",
  "Hotspot",
  "Opportunity",
  "Value created",
  "Value destroyed",
  "Glossary",
];
const PROCESS_MODELLING_NAMES = [
  "Domain event",
  "Command",
  "Actor",
  "Policy",
  "Read model",
  "External system",
  "Hotspot",
  "Opportunity",
  "Value created",
  "Value destroyed",
  "Glossary",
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
  "Opportunity",
  "Value created",
  "Value destroyed",
  "Glossary",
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

/** The workshop format switch of the top bar, a group of radio buttons (ADR-0183, ADR-0198). */
function formatSwitch(): HTMLFieldSetElement {
  return screen.getByRole("group", { name: "Workshop format" });
}

function selectedFormat(): string | undefined {
  return within(formatSwitch())
    .getAllByRole<HTMLInputElement>("radio")
    .find((radio) => radio.checked)
    ?.closest("label")?.textContent ?? undefined;
}

function pickFormat(name: string): void {
  fireEvent.click(within(formatSwitch()).getByRole("radio", { name }));
}

function paletteNames(): Array<string | null> {
  return pickerNames(screen.getByRole("combobox", { name: "Sticky kind" }));
}

/** The kind names of the tool rail, or of the legend that a viewer gets in its place. */
function legendNames(): Array<string | null> {
  const legend = screen.queryByRole("list", { name: "Legend" });
  if (legend) {
    return within(legend)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
  }
  const rail = screen.getByRole("list", { name: "Sticky kinds" });
  return within(rail)
    .getAllByRole("button")
    .map((button) => button.textContent?.replace(/^Add /, "") ?? null);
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
    openStickies();

    expect(selectedFormat()).toBe("Big Picture");
    expect(within(formatSwitch()).getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual([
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
    openStickies();

    expect(selectedFormat()).toBe("Big Picture");
    expect(paletteNames()).toEqual(BIG_PICTURE_NAMES);
    expect(listStickies(session.doc)).toEqual(before);
    expect(updates).toEqual([]);
    const copy = new Y.Doc();
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(session.doc));
    expect(copy.share.has(CANVAS_ROOT)).toBe(false);
  });

  it("AC-2: an editor sets the format and the palette and legend follow", () => {
    const session = createSession();
    render(<CanvasPage canvasId="editor-canvas" session={session} />);
    openStickies();

    expect(formatSwitch().disabled).toBe(false);
    pickFormat("Process Modelling");

    expect(formatOf(session.doc)).toBe("process-modelling");
    expect(selectedFormat()).toBe("Process Modelling");
    expect(paletteNames()).toEqual(PROCESS_MODELLING_NAMES);
    expect(legendNames()).toEqual(PROCESS_MODELLING_NAMES);
  });

  it("AC-2: a remote format change reaches the select, palette, and an aggregate sticky's form", () => {
    const remote = new Y.Doc();
    const session = createSession();
    const aggregate = addSticky(remote, { text: "Order", kind: "aggregate", x: 0, y: 0 });
    sync(remote, session.doc);
    render(<CanvasPage canvasId="shared-canvas" session={session} />);
    openStickies();

    setFormat(remote, "process-modelling");
    sync(remote, session.doc);

    expect(selectedFormat()).toBe("Process Modelling");
    expect(paletteNames()).toEqual(PROCESS_MODELLING_NAMES);
    expect(screen.getByText("Order")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Edit Aggregate: Order" }));
    const form = screen.getByRole("form", { name: "Edit sticky" });
    const kind = within(form).getByLabelText("Kind");
    expect(pickerValue(kind)).toBe("aggregate");
    expect(pickerNames(kind)).toEqual(SOFTWARE_DESIGN_NAMES);
    fireEvent.change(within(form).getByLabelText("Text"), { target: { value: "Basket" } });
    fireEvent.click(within(form).getByRole("button", { name: "Save" }));
    expect(listStickies(session.doc).find((s) => s.id === aggregate.id)).toMatchObject({
      kind: "aggregate",
      text: "Basket",
    });

    setFormat(remote, "software-design");
    sync(remote, session.doc);
    expect(paletteNames()).toEqual(SOFTWARE_DESIGN_NAMES);
  });

  it("AC-2: the edit form offers the format kinds plus the sticky's own kind", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Place order", kind: "command", x: 0, y: 0 });
    render(<CanvasPage canvasId="form-canvas" session={session} />);
    openStickies();

    fireEvent.click(screen.getByRole("button", { name: "Edit Command: Place order" }));
    const kind = within(screen.getByRole("form", { name: "Edit sticky" })).getByLabelText("Kind");
    expect(pickerNames(kind)).toEqual([
      "Domain event",
      "Command",
      "Actor",
      "External system",
      "Hotspot",
      "Opportunity",
      "Value created",
      "Value destroyed",
      "Glossary",
    ]);
  });

  it("AC-2: a viewer sees the select disabled, and it follows remote changes", () => {
    const remote = new Y.Doc();
    const session = createSession({ state: "granted", readOnly: true });
    render(<CanvasPage canvasId="viewer-canvas" session={session} />);
    openStickies();

    expect(formatSwitch().disabled).toBe(true);
    setFormat(remote, "software-design");
    sync(remote, session.doc);

    expect(selectedFormat()).toBe("Software Design");
    expect(formatSwitch().disabled).toBe(true);
    expect(legendNames()).toEqual(SOFTWARE_DESIGN_NAMES);
  });

  it("the palette falls back to the first format kind when the format drops the chosen kind", () => {
    const session = createSession();
    setFormat(session.doc, "software-design");
    render(<CanvasPage canvasId="fallback-canvas" session={session} />);
    openStickies();

    chooseKind(screen.getByRole("combobox", { name: "Sticky kind" }), "aggregate");
    pickFormat("Big Picture");
    expect(pickerValue(screen.getByRole("combobox", { name: "Sticky kind" }))).toBe("domain-event");
    fireEvent.change(screen.getByRole("textbox", { name: "Sticky text" }), {
      target: { value: "Order placed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));
    expect(listStickies(session.doc).map((sticky) => sticky.kind)).toEqual(["domain-event"]);
  });
});

describe("0000193 the workshop format names", () => {
  it("names the switch Workshop format and never calls the setting a phase", () => {
    render(<CanvasPage canvasId="format-name-canvas" session={createSession()} />);

    const group = formatSwitch();
    expect(group.querySelector("legend")?.textContent).toBe("Workshop format");
    expect(group.className).toContain("format-switch");
    expect(group.textContent).not.toMatch(/phase/i);
    expect(screen.queryByRole("group", { name: /phase/i })).toBeNull();
    expect(document.querySelector(".board-top-bar")?.textContent ?? "").not.toMatch(/phase/i);
  });
});
