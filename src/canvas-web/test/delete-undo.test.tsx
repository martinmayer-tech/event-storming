// 0000041 REQ-001: an editor undoes their own sticky delete (ADR-0056).
import {
  addSticky,
  exportCanvas,
  importCanvas,
  listStickies,
  updateSticky,
  type Sticky,
} from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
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

function renderWith(readOnly = false): { session: CanvasSession; added: Sticky[] } {
  const session = createSession(readOnly);
  const clock = vi.spyOn(Date, "now");
  clock.mockReturnValue(1_000);
  const first = addSticky(session.doc, { text: "Order placed", x: 40, y: 40 });
  clock.mockReturnValue(1_001);
  const second = addSticky(session.doc, { text: "Payment taken", kind: "command", x: 280, y: 60 });
  clock.mockRestore();
  updateSticky(session.doc, first.id, { note: "Kafka topic" });
  render(<CanvasPage canvasId="undo-canvas" session={session} />);
  openStickies();
  return { session, added: [listStickies(session.doc)[0] as Sticky, second] };
}

function liveRegion(): string {
  return document.querySelector('[aria-live="polite"].visually-hidden')?.textContent ?? "";
}

function undoButton(): HTMLElement | null {
  return screen.queryByRole("button", { name: "Undo delete" });
}

describe("0000041 REQ-001 undo sticky delete (ADR-0056)", () => {
  it("AC-1: Undo delete restores the sticky whole, focuses it, and announces it", () => {
    const { session, added } = renderWith();
    const before = added[0] as Sticky;
    expect(undoButton()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Delete Domain event: Order placed" }));
    expect(listStickies(session.doc).map((s) => s.text)).toEqual(["Payment taken"]);
    expect(liveRegion()).toBe("Deleted Domain event: Order placed");

    fireEvent.click(undoButton() as HTMLElement);
    expect(listStickies(session.doc)).toEqual([before, added[1]]);
    expect(liveRegion()).toBe("Restored Domain event: Order placed");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    expect(undoButton()).toBeNull();
  });

  it("AC-2: Ctrl+Z and Cmd+Z undo outside a text field, latest first", () => {
    const { session } = renderWith();
    fireEvent.click(screen.getByRole("button", { name: "Delete Domain event: Order placed" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Command: Payment taken" }));
    expect(listStickies(session.doc)).toHaveLength(0);

    // Focus sits in the Sticky text box after the last delete: the keys leave the text alone.
    const box = screen.getByRole("textbox", { name: "Sticky text" });
    expect(document.activeElement).toBe(box);
    fireEvent.keyDown(box, { key: "z", ctrlKey: true });
    expect(listStickies(session.doc)).toHaveLength(0);

    act(() => box.blur());
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    expect(listStickies(session.doc).map((s) => s.text)).toEqual(["Payment taken"]);
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    fireEvent.keyDown(document.body, { key: "Z", metaKey: true });
    expect(listStickies(session.doc).map((s) => s.text)).toEqual(["Order placed", "Payment taken"]);
    expect(undoButton()).toBeNull();
  });

  it("AC-3: remote deletes and local moves never enter the stack", () => {
    const { session, added } = renderWith();
    const remote = new Y.Doc();
    Y.applyUpdate(remote, Y.encodeStateAsUpdate(session.doc));
    remote.getMap("stickies").delete((added[1] as Sticky).id);
    act(() => Y.applyUpdate(session.doc, Y.encodeStateAsUpdate(remote), "remote"));
    expect(listStickies(session.doc).map((s) => s.text)).toEqual(["Order placed"]);
    act(() => updateSticky(session.doc, (added[0] as Sticky).id, { x: 500 }));

    expect(undoButton()).toBeNull();
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    expect(listStickies(session.doc).map((s) => [s.text, s.x])).toEqual([["Order placed", 500]]);
  });

  it("0000062 REQ-001: one undo names the sticky it restored after an import re-adds a delete (ADR-0078)", () => {
    const { session } = renderWith();
    const saved = exportCanvas(session.doc, "undo-canvas");
    fireEvent.click(screen.getByRole("button", { name: "Delete Domain event: Order placed" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Command: Payment taken" }));
    // The import writes with no tracked origin, so "Payment taken" returns outside the stack.
    act(() => {
      importCanvas(session.doc, { ...saved, stickies: saved.stickies.filter((s) => s.text === "Payment taken") });
    });
    act(() => (document.activeElement as HTMLElement | null)?.blur());

    // AC-1: the top stack item changes nothing, so Yjs skips it and restores "Order placed".
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    expect(listStickies(session.doc).map((s) => s.text)).toEqual(["Order placed", "Payment taken"]);
    expect(liveRegion()).toBe("Restored Domain event: Order placed");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    expect(undoButton()).toBeNull();

    // AC-2: the next delete and undo stay in step.
    fireEvent.click(screen.getByRole("button", { name: "Delete Domain event: Order placed" }));
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    expect(listStickies(session.doc).map((s) => s.text)).toEqual(["Order placed", "Payment taken"]);
    expect(liveRegion()).toBe("Restored Domain event: Order placed");
  });

  it("a viewer sees no Undo delete, and the keys do nothing", () => {
    const { session } = renderWith(true);
    act(() => session.doc.getMap("stickies").delete(listStickies(session.doc)[0]?.id ?? ""));
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    expect(undoButton()).toBeNull();
    expect(listStickies(session.doc)).toHaveLength(1);
  });
});
