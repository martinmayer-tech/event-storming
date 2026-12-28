import {
  addSticky,
  deleteSticky,
  listStickies,
  updateSticky,
  type Sticky,
} from "@event-storming/board-model";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import { sortHotspots } from "../src/PainPointsPanel";
import type { CanvasAccess, CanvasSession } from "../src/session";
import type { SceneNavigation } from "../src/StickyScene";

const controls = vi.hoisted(() => ({
  zoomBy: vi.fn(),
  reset: vi.fn(),
  centreOnSticky: vi.fn(),
    centreOnPoint: vi.fn(),
  panBy: vi.fn(),
  fit: vi.fn(),
  reveal: vi.fn(),
  viewCentre: vi.fn(() => ({ x: 0, y: 0 })),
}));

// jsdom has no WebGL. The stub hands the page fake view controls.
vi.mock("../src/StickyScene", () => {
  function FakeScene({
    onViewReady,
  }: {
    onViewReady?: (value: SceneNavigation | null) => void;
  }) {
    useEffect(() => {
      onViewReady?.(controls);
      return () => onViewReady?.(null);
    }, [onViewReady]);
    return null;
  }
  return { StickyScene: FakeScene, default: FakeScene };
});

function createSession(
  access: CanvasAccess = { state: "granted", readOnly: false },
): CanvasSession {
  const doc = new Y.Doc();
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

function panelButton(): HTMLButtonElement {
  return screen.getByRole("button", { name: "Pain points" });
}

function painPoints(): string[] {
  const list = screen.getByRole("list", { name: "Pain points" });
  return within(list)
    .queryAllByRole("listitem")
    // Each item's own button names it. The vote and resolve controls follow it (ADR-0191).
    .map((item) => item.querySelector(".pain-point")?.textContent ?? "");
}

function hotspot(id: string, text: string, x: number, y: number): Sticky {
  return { id, kind: "hotspot", text, x, y, createdAt: 1 };
}

beforeEach(() => {
  controls.centreOnSticky.mockClear();
});

afterEach(() => {
  cleanup();
});

describe("0000010 req-002-pain-points-panel", () => {
  it("AC-1: a canvas with no hotspot reads No hotspots or opportunities yet (ADR-0188)", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Order paid", kind: "domain-event", x: 240, y: 0 });
    render(<CanvasPage canvasId="calm-canvas" session={session} />);

    expect(panelButton().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("list", { name: "Pain points" })).toBeNull();
    fireEvent.click(panelButton());

    expect(panelButton().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("No hotspots or opportunities yet")).toBeTruthy();
    expect(painPoints()).toEqual([]);

    fireEvent.click(panelButton());
    expect(panelButton().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("No hotspots or opportunities yet")).toBeNull();
  });

  it("AC-2: lists hotspots in reading order and follows live changes", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 400, y: 100 });
    addSticky(session.doc, { text: "Lost orders", kind: "hotspot", x: 100, y: 300 });
    addSticky(session.doc, { text: "   ", kind: "hotspot", x: 100, y: 100 });
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    render(<CanvasPage canvasId="painful-canvas" session={session} />);
    fireEvent.click(panelButton());

    expect(painPoints()).toEqual(["Hotspot: Untitled", "Hotspot: Slow refunds", "Hotspot: Lost orders"]);
    expect(screen.queryByText("No hotspots or opportunities yet")).toBeNull();

    let added: Sticky | undefined;
    act(() => {
      added = addSticky(session.doc, { text: "Stock gaps", kind: "hotspot", x: 0, y: 0 });
    });
    expect(painPoints()).toEqual([
      "Hotspot: Stock gaps",
      "Hotspot: Untitled",
      "Hotspot: Slow refunds",
      "Hotspot: Lost orders",
    ]);

    act(() => {
      updateSticky(session.doc, added!.id, { kind: "domain-event" });
    });
    expect(painPoints()).toEqual(["Hotspot: Untitled", "Hotspot: Slow refunds", "Hotspot: Lost orders"]);

    const [untitled] = sortHotspots(listStickies(session.doc));
    act(() => {
      updateSticky(session.doc, untitled!.id, { text: "Late invoices", y: 500 });
    });
    expect(painPoints()).toEqual(["Hotspot: Slow refunds", "Hotspot: Lost orders", "Hotspot: Late invoices"]);

    act(() => {
      deleteSticky(session.doc, untitled!.id);
    });
    expect(painPoints()).toEqual(["Hotspot: Slow refunds", "Hotspot: Lost orders"]);
  });

  it("AC-2: the sort breaks ties on y, then x, then id", () => {
    const sorted = sortHotspots([
      hotspot("b", "B", 100, 100),
      hotspot("a", "A", 100, 100),
      hotspot("c", "C", 50, 100),
      hotspot("d", "D", 0, 200),
      { id: "e", kind: "domain-event", text: "E", x: 0, y: 0, createdAt: 1 },
    ]);
    expect(sorted.map((sticky) => sticky.id)).toEqual(["c", "a", "b", "d"]);
  });

  it("AC-2: choosing a hotspot centres the view on it", () => {
    const session = createSession();
    const target = addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 4000, y: 3000 });
    render(<CanvasPage canvasId="centre-canvas" session={session} />);
    fireEvent.click(panelButton());

    const list = screen.getByRole("list", { name: "Pain points" });
    const item = within(list).getByRole("button", { name: "Hotspot: Slow refunds" });
    item.focus();
    expect(document.activeElement).toBe(item);
    fireEvent.click(item);

    expect(controls.centreOnSticky).toHaveBeenCalledWith(target.id);
  });

  it("renders hotspot text as text, and a viewer sees the panel", () => {
    const session = createSession({ state: "granted", readOnly: true });
    addSticky(session.doc, { text: "<b>x</b>", kind: "hotspot", x: 0, y: 0 });
    render(<CanvasPage canvasId="viewer-canvas" session={session} />);
    fireEvent.click(panelButton());

    expect(painPoints()).toEqual(["Hotspot: <b>x</b>"]);
    const list = screen.getByRole("list", { name: "Pain points" });
    expect(list.querySelector("b")).toBeNull();
  });

  it("0000011 REQ-003: the heading labels the panel, and Escape closes it", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 0 });
    render(<CanvasPage canvasId="escape-canvas" session={session} />);
    fireEvent.click(panelButton());

    const region = screen.getByRole("region", { name: "Pain points" });
    const heading = within(region).getByRole("heading", { level: 2, name: "Pain points" });
    expect(document.activeElement).toBe(heading);

    fireEvent.keyDown(heading, { key: "Escape" });

    expect(screen.queryByRole("region", { name: "Pain points" })).toBeNull();
    expect(panelButton().getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(panelButton());
  });
});
