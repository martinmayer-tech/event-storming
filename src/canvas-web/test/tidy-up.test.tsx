// 0000191 REQ-007: Tidy up arranges the board as one undo step (ADR-0197).
import {
  STICKY_KINDS,
  STICKY_SIZES,
  addLane,
  addSticky,
  listLanes,
  listStickies,
} from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import { STICKY_STYLES } from "../src/stickyStyles";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

afterEach(cleanup);

function createSession(readOnly = false): CanvasSession {
  const doc = new Y.Doc();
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

/** A messy board: three events piled up in a lane that is too short, with an actor and a hotspot. */
function seed(session: CanvasSession): void {
  addLane(session.doc, { name: "Customer", y: 0, height: 120 });
  addSticky(session.doc, { text: "Ordered", x: 300, y: 10 });
  addSticky(session.doc, { text: "Paid", x: 310, y: 20 });
  addSticky(session.doc, { text: "Shipped", x: 0, y: 30 });
  addSticky(session.doc, { text: "Customer", kind: "actor", x: 320, y: 0 });
  addSticky(session.doc, { text: "Late?", kind: "hotspot", x: 5, y: 40 });
}

function positions(session: CanvasSession): Record<string, { x: number; y: number }> {
  return Object.fromEntries(listStickies(session.doc).map((s) => [s.text, { x: s.x, y: s.y }]));
}

function liveRegion(): string {
  return document.querySelector('[aria-live="polite"].visually-hidden')?.textContent ?? "";
}

function openStructure(): void {
  fireEvent.click(screen.getByRole("button", { name: "Structure" }));
}

/** Presses Tidy up, and opens the Structure panel first when another panel took its place. */
function tidyUp(): void {
  if (screen.queryByRole("button", { name: "Tidy up" }) === null) openStructure();
  fireEvent.click(screen.getByRole("button", { name: "Tidy up" }));
}

function renderBoard(readOnly = false): CanvasSession {
  const session = createSession(readOnly);
  seed(session);
  render(<CanvasPage canvasId="tidy-canvas" session={session} />);
  return session;
}

describe("REQ-007 AC-3: Tidy up in the app", () => {
  it("the layout reads the same sticky sizes that the board draws", () => {
    for (const kind of STICKY_KINDS) {
      expect(STICKY_SIZES[kind]).toEqual({ width: STICKY_STYLES[kind].width, height: STICKY_STYLES[kind].height });
    }
  });

  it("an editor's Tidy up arranges the board and announces it", () => {
    const session = renderBoard();
    const before = positions(session);
    tidyUp();
    const after = positions(session);
    expect(after).not.toEqual(before);
    const events = listStickies(session.doc)
      .filter((s) => s.kind === "domain-event")
      .sort((a, b) => a.x - b.x)
      .map((s) => s.text);
    expect(events).toEqual(["Shipped", "Ordered", "Paid"]);
    expect(listLanes(session.doc)[0]!.height).toBeGreaterThan(120);
    expect(liveRegion()).toBe("Board tidied");
  });

  it("one undo step brings the old layout back, from the Undo button or Ctrl+Z", () => {
    const session = renderBoard();
    const before = positions(session);
    const laneBefore = listLanes(session.doc)[0];
    tidyUp();
    // The Undo button of the Stickies panel names the step.
    openStickies();
    fireEvent.click(screen.getByRole("button", { name: "Undo tidy up" }));
    expect(positions(session)).toEqual(before);
    expect(listLanes(session.doc)[0]).toEqual(laneBefore);

    tidyUp();
    expect(positions(session)).not.toEqual(before);
    act(() => {
      fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    });
    expect(positions(session)).toEqual(before);
    expect(listLanes(session.doc)[0]).toEqual(laneBefore);
    expect(screen.queryByRole("button", { name: "Undo tidy up" })).toBeNull();
  });

  it("a viewer gets no Tidy up", () => {
    renderBoard(true);
    openStructure();
    expect(screen.getByRole("heading", { name: "Structure" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Tidy up" })).toBeNull();
  });
});
