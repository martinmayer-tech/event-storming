// 0000135 REQ-001: the page never sends a sticky that the server would refuse (ADR-0151).
import { CanvasFullError, addSticky, listStickies } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasJsonControls } from "../src/CanvasJsonControls";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { openStickies } from "./boardHelpers";

const cap = vi.hoisted(() => ({ full: false }));

// A list of 20,000 stickies is slow in jsdom, so the test sets the answer of the cap check.
vi.mock("@event-storming/board-model", async (original) => {
  const model = await original<typeof import("@event-storming/board-model")>();
  return {
    ...model,
    exceedsCanvasCap: () => cap.full,
    importCanvas: (...args: Parameters<typeof model.importCanvas>) => {
      if (cap.full) throw new CanvasFullError();
      return model.importCanvas(...args);
    },
  };
});
vi.mock("../src/StickyScene", () => ({ StickyScene: () => null, default: () => null }));

beforeEach(() => {
  cap.full = false;
});
afterEach(cleanup);

function createSession(access: CanvasAccess): CanvasSession {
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

describe("req-001-signed-in-user-limits (0000135): a full canvas", () => {
  it("AC-1: the page names the cap and adds nothing", () => {
    const session = createSession({ state: "granted", readOnly: false });
    cap.full = true;
    render(<CanvasPage canvasId="full" session={session} />);
    openStickies();
    expect(screen.getByText(/^This canvas is full/).textContent).toBe(
      "This canvas is full. It holds 20,000 stickies. Delete one to add another.",
    );
    const box = screen.getByRole<HTMLInputElement>("textbox", { name: "Sticky text" });
    fireEvent.change(box, { target: { value: "Late" } });
    fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));
    expect(listStickies(session.doc)).toHaveLength(0);
    expect(box.value).toBe("Late");
  });

  it("AC-1: an undo waits until the canvas has room", () => {
    const session = createSession({ state: "granted", readOnly: false });
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    render(<CanvasPage canvasId="full" session={session} />);
    openStickies();
    fireEvent.click(screen.getByRole("button", { name: "Delete Domain event: Order placed" }));
    cap.full = true;
    act(() => {
      addSticky(session.doc, { text: "Payment taken", x: 0, y: 0 });
    });
    fireEvent.click(screen.getByRole("button", { name: "Undo delete" }));
    expect(listStickies(session.doc).map((sticky) => sticky.text)).toEqual(["Payment taken"]);
  });

  it("AC-1: an import into a full canvas names the reason", async () => {
    cap.full = true;
    render(<CanvasJsonControls doc={new Y.Doc()} canvasId="full" />);
    const text = JSON.stringify({ format: "eventstorming-canvas", version: 2, canvasId: "full", exportedAt: "", stickies: [] });
    const file = new File([text], "canvas.json", { type: "application/json" });
    Object.defineProperty(file, "text", { value: async () => text });
    fireEvent.change(screen.getByLabelText("Canvas JSON file"), { target: { files: [file] } });
    expect((await screen.findByRole("alert")).textContent).toBe("Import failed: a canvas holds at most 20,000 stickies");
  });

  it("AC-2: the page tells a person at the owner cap what to do", () => {
    render(<CanvasPage canvasId="new" session={createSession({ state: "denied", reason: "canvas-limit" })} />);
    expect(screen.getByRole("alert").textContent).toBe(
      "You own the most canvases that one person may have. Open one of your canvases instead.",
    );
  });
});
