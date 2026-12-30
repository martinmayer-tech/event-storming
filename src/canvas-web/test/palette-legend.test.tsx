import {
  STICKY_KINDS,
  listStickies,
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
import type { CanvasSession } from "../src/session";
import { STICKY_STYLES, outlinePoints } from "../src/stickyStyles";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

const LEGEND_NAMES = [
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

function createSession(readOnly = false): CanvasSession {
  const doc = new Y.Doc();
  // Software Design offers all eleven kinds (0000010 ADR-0024).
  setFormat(doc, "software-design");
  return {
    doc,
    status: "connected",
    access: { state: "granted", readOnly },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

function stickyItems(): string[] {
  const list = screen.getByRole("list", { name: "Stickies" });
  return within(list)
    .queryAllByRole("listitem")
    .map((item) => item.querySelector(".sticky-label")?.textContent ?? "");
}

function kindPicker(): HTMLButtonElement {
  return screen.getByRole("combobox", { name: "Sticky kind" });
}

afterEach(() => {
  cleanup();
});

describe("req-002-palette-legend", () => {
  it("AC-1: the palette sets the kind of the added sticky", () => {
    const session = createSession();
    render(<CanvasPage canvasId="palette-canvas" session={session} />);
    openStickies();

    chooseKind(kindPicker(), "command");
    fireEvent.change(screen.getByRole("textbox", { name: "Sticky text" }), {
      target: { value: "Place order" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));

    expect(stickyItems()).toEqual(["Command: Place order"]);
    expect(listStickies(session.doc).map((sticky) => sticky.kind)).toEqual([
      "command",
    ]);
  });

  it("AC-2: the legend names every kind in legend order", () => {
    // A viewer gets the legend in place of the tool rail (ADR-0183).
    render(<CanvasPage canvasId="legend-canvas" session={createSession(true)} />);
    openStickies();

    const legend = screen.getByRole("list", { name: "Legend" });
    const names = within(legend)
      .getAllByRole("listitem")
      .map((item) => item.textContent);
    expect(names).toEqual(LEGEND_NAMES);
  });

  it("req-004 AC-2: each legend item draws its outline at one tenth size", () => {
    render(<CanvasPage canvasId="shape-canvas" session={createSession(true)} />);
    openStickies();

    const legend = screen.getByRole("list", { name: "Legend" });
    const items = within(legend).getAllByRole("listitem");
    // The legend explains the sticky colours, so the bare label of ADR-0190 stays out of it.
    const legendKinds = STICKY_KINDS.filter((kind) => kind !== "label");
    expect(items).toHaveLength(legendKinds.length);
    items.forEach((item, index) => {
      const kind = legendKinds[index]!;
      const style = STICKY_STYLES[kind];
      const swatches = item.querySelectorAll("svg");
      expect(swatches, kind).toHaveLength(1);
      const swatch = swatches[0]!;
      // The swatch is decorative. The kind name stays as text.
      expect(swatch.getAttribute("aria-hidden")).toBe("true");
      expect(swatch.textContent).toBe("");
      expect(item.textContent).toBe(style.name);

      const polygon = swatch.querySelector("polygon");
      expect(polygon?.getAttribute("fill")).toBe(style.fill);
      // The aggregate draws its own darker teal edge at full alpha, and every other kind the grey outline (ADR-0205).
      expect(polygon?.getAttribute("stroke"), kind).toBe(style.edge ?? "#1a1a1a");
      if (style.edge) expect(polygon?.getAttribute("stroke-opacity"), kind).toBe("1");
      const drawn = (polygon?.getAttribute("points") ?? "")
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      const expected = outlinePoints(style).map((value) => value / 10);
      expect(drawn).toHaveLength(expected.length);
      drawn.forEach((value, at) => {
        expect(value, `${kind} point ${at}`).toBeCloseTo(expected[at]!, 2);
      });
    });
  });

  it("AC-2: the palette lists the kinds and starts on Domain event", () => {
    render(<CanvasPage canvasId="picker-canvas" session={createSession()} />);
    openStickies();

    const picker = kindPicker();
    expect(pickerNames(picker)).toEqual(LEGEND_NAMES);
    expect(pickerValue(picker)).toBe("domain-event");
    expect(picker.textContent).toBe("Domain event");
  });

  it("a stored kind outside the eleven ids shows as a domain event", () => {
    const session = createSession();
    render(<CanvasPage canvasId="unknown-canvas" session={session} />);
    openStickies();

    act(() => {
      const entry = new Y.Map<unknown>(
        Object.entries({
          id: "raw-1",
          kind: "banana",
          text: "Odd sticky",
          x: 0,
          y: 0,
          createdAt: 1,
        }),
      );
      session.doc.getMap("stickies").set("raw-1", entry);
    });

    expect(stickyItems()).toEqual(["Domain event: Odd sticky"]);
  });
});
