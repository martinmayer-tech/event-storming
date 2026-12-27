import { addSticky, listStickies, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the page gets an empty scene.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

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

const MOVE_NAME = "Move Command: Place order";

function setup(readOnly = false) {
  const session = createSession(readOnly);
  const sticky = addSticky(session.doc, {
    kind: "command",
    text: "Place order",
    x: 40,
    y: 40,
  });
  render(<CanvasPage canvasId="move" session={session} />);
  openStickies();
  const position = () => {
    const current = listStickies(session.doc).find((entry) => entry.id === sticky.id);
    return { x: current?.x, y: current?.y };
  };
  return { session, sticky, position };
}

/** The polite live region that reads each new position. */
function liveRegion(): HTMLElement {
  const region = document.querySelector<HTMLElement>('[aria-live="polite"].visually-hidden');
  if (!region) {
    throw new Error("No polite live region");
  }
  return region;
}

afterEach(() => {
  cleanup();
});

describe("0000011 REQ-002 keyboard move", () => {
  it("AC-1: arrow keys nudge a sticky in move mode and the live region reads its place", () => {
    const { session, sticky, position } = setup();
    act(() => {
      updateSticky(session.doc, sticky.id, { note: "Runs on Kafka" });
    });
    const move = screen.getByRole("button", { name: MOVE_NAME });
    expect(move.getAttribute("aria-pressed")).toBe("false");
    // Move comes before Edit in the list item.
    const edit = screen.getByRole("button", { name: "Edit Command: Place order" });
    expect(move.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    move.focus();
    fireEvent.click(move);
    expect(move.getAttribute("aria-pressed")).toBe("true");

    expect(fireEvent.keyDown(move, { key: "ArrowRight" })).toBe(false);
    expect(position()).toEqual({ x: 50, y: 40 });
    expect(fireEvent.keyDown(move, { key: "ArrowDown", shiftKey: true })).toBe(false);
    expect(position()).toEqual({ x: 50, y: 90 });

    const region = liveRegion();
    expect(region.getAttribute("role")).toBeNull();
    expect(region.textContent).toBe("Command Place order at x 50, y 90");
    expect(region.textContent).not.toContain("Runs on Kafka");
  });

  it("AC-1: arrow keys outside move mode leave the sticky in place", () => {
    const { position } = setup();
    const move = screen.getByRole("button", { name: MOVE_NAME });
    move.focus();
    expect(fireEvent.keyDown(move, { key: "ArrowRight" })).toBe(true);
    expect(position()).toEqual({ x: 40, y: 40 });
  });

  it("AC-1: the live region reads whole numbers", () => {
    const { session, sticky } = setup();
    act(() => {
      updateSticky(session.doc, sticky.id, { x: 40.4, y: 39.6 });
    });
    const move = screen.getByRole("button", { name: MOVE_NAME });
    fireEvent.click(move);
    fireEvent.keyDown(move, { key: "ArrowLeft" });
    fireEvent.keyDown(move, { key: "ArrowUp" });
    expect(liveRegion().textContent).toBe("Command Place order at x 30, y 30");
  });

  for (const endKey of ["Escape", "Enter"]) {
    it(`AC-2: ${endKey} ends move mode and keeps focus on the button`, () => {
      const { position } = setup();
      const move = screen.getByRole("button", { name: MOVE_NAME });
      move.focus();
      fireEvent.click(move);
      fireEvent.keyDown(move, { key: "ArrowRight" });
      fireEvent.keyDown(move, { key: "ArrowDown", shiftKey: true });
      expect(position()).toEqual({ x: 50, y: 90 });

      fireEvent.keyDown(move, { key: endKey });
      expect(move.getAttribute("aria-pressed")).toBe("false");
      expect(document.activeElement).toBe(move);
      fireEvent.keyDown(move, { key: "ArrowLeft" });
      expect(position()).toEqual({ x: 50, y: 90 });
    });
  }

  it("AC-2: a blur ends move mode", () => {
    const { position } = setup();
    const move = screen.getByRole("button", { name: MOVE_NAME });
    move.focus();
    fireEvent.click(move);
    expect(move.getAttribute("aria-pressed")).toBe("true");
    fireEvent.blur(move);
    expect(move.getAttribute("aria-pressed")).toBe("false");
    fireEvent.keyDown(move, { key: "ArrowRight" });
    expect(position()).toEqual({ x: 40, y: 40 });
  });

  it("AC-1: one sticky at most holds move mode", () => {
    const { session } = setup();
    act(() => {
      addSticky(session.doc, { kind: "domain-event", text: "Order placed", x: 300, y: 40 });
    });
    const first = screen.getByRole("button", { name: MOVE_NAME });
    const second = screen.getByRole("button", { name: "Move Domain event: Order placed" });
    fireEvent.click(first);
    fireEvent.click(second);
    expect(first.getAttribute("aria-pressed")).toBe("false");
    expect(second.getAttribute("aria-pressed")).toBe("true");
  });

  it("AC-3: a viewer gets no Move button", () => {
    setup(true);
    expect(screen.queryAllByRole("button", { name: /^Move / })).toHaveLength(0);
  });
});

describe("0000064 REQ-002 move clamp (ADR-0080)", () => {
  it("AC-1: a nudge at the edge of the coordinate range keeps the sticky there", () => {
    const { session, sticky, position } = setup();
    act(() => {
      updateSticky(session.doc, sticky.id, { x: 1e8, y: -1e8 });
    });
    const move = screen.getByRole("button", { name: MOVE_NAME });
    move.focus();
    fireEvent.click(move);
    expect(() => fireEvent.keyDown(move, { key: "ArrowRight" })).not.toThrow();
    expect(() => fireEvent.keyDown(move, { key: "ArrowUp", shiftKey: true })).not.toThrow();
    expect(position()).toEqual({ x: 1e8, y: -1e8 });
    expect(fireEvent.keyDown(move, { key: "ArrowLeft" })).toBe(false);
    expect(position()).toEqual({ x: 1e8 - 10, y: -1e8 });
  });
});

describe("0000067 move target per axis (ADR-0083)", () => {
  /** Puts the sticky where an older canvas held it, past the range (ADR-0080). */
  function setFar(session: CanvasSession, id: string, x: number, y: number): void {
    act(() => {
      const map = session.doc.getMap<Y.Map<unknown>>("stickies").get(id);
      session.doc.transact(() => {
        map?.set("x", x);
        map?.set("y", y);
      });
    });
  }

  function startMove(): HTMLElement {
    const move = screen.getByRole("button", { name: MOVE_NAME });
    move.focus();
    fireEvent.click(move);
    return move;
  }

  it("REQ-001 AC-1: an edge nudge reads the edge, not the position the key asked for", () => {
    const { session, sticky, position } = setup();
    act(() => {
      updateSticky(session.doc, sticky.id, { x: 1e8, y: 0 });
    });
    const move = startMove();
    fireEvent.keyDown(move, { key: "ArrowRight" });
    expect(position()).toEqual({ x: 1e8, y: 0 });
    expect(liveRegion().textContent).toBe("Command Place order at x 100000000, y 0");
  });

  it("REQ-002 AC-1: a far sticky never moves against the key", () => {
    const { session, sticky, position } = setup();
    setFar(session, sticky.id, 2e8, 0);
    const move = startMove();
    expect(fireEvent.keyDown(move, { key: "ArrowRight" })).toBe(false);
    expect(position()).toEqual({ x: 2e8, y: 0 });
    expect(liveRegion().textContent).toBe("Command Place order at x 200000000, y 0");
    fireEvent.keyDown(move, { key: "ArrowLeft" });
    expect(position()).toEqual({ x: 1e8, y: 0 });
    expect(liveRegion().textContent).toBe("Command Place order at x 100000000, y 0");
  });

  it("REQ-002 AC-2: a nudge leaves a far value on the other axis alone", () => {
    const { session, sticky, position } = setup();
    setFar(session, sticky.id, 40, 2e8);
    const move = startMove();
    fireEvent.keyDown(move, { key: "ArrowRight" });
    expect(position()).toEqual({ x: 50, y: 2e8 });
    expect(liveRegion().textContent).toBe("Command Place order at x 50, y 200000000");
  });
});
