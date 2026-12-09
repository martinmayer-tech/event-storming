// REGRESSION-CANDIDATE: covers the canvas page DOM contract (sticky list, add, status), tagged for human review
import { addSticky, listStickies } from "@event-storming/board-model";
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
import type { CanvasSession } from "../src/session";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

type ConnectionStatus = CanvasSession["status"];

type FakeSession = CanvasSession & {
  emit(status: ConnectionStatus): void;
};

function createFakeSession(
  status: ConnectionStatus = "connected",
): FakeSession {
  const doc = new Y.Doc();
  const listeners = new Set<(s: ConnectionStatus) => void>();
  const session: FakeSession = {
    doc,
    status,
    access: { state: "granted", readOnly: false },
    onAccess: () => () => {},
    onStatus(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    destroy() {
      listeners.clear();
      doc.destroy();
    },
    emit(next) {
      session.status = next;
      for (const listener of listeners) {
        listener(next);
      }
    },
  };
  return session;
}

function stickiesList(): HTMLElement {
  return screen.getByRole("list", { name: "Stickies" });
}

/** The "Kind: text" label of each item, without its Edit and Delete buttons. */
function stickyLabels(): string[] {
  return within(stickiesList())
    .getAllByRole("listitem")
    .map((item) => item.querySelector(".sticky-label")?.textContent ?? "");
}

afterEach(() => {
  cleanup();
});

describe("req-003-canvas-page", () => {
  it("AC-1: an empty canvas shows no stickies in the list", () => {
    const session = createFakeSession();
    render(<CanvasPage canvasId="empty-canvas" session={session} />);

    expect(within(stickiesList()).queryAllByRole("listitem")).toHaveLength(0);
  });

  it("AC-2: the facilitator adds a sticky with the typed text", () => {
    const session = createFakeSession();
    render(<CanvasPage canvasId="add-canvas" session={session} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Sticky text" }), {
      target: { value: "Order placed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));

    expect(stickyLabels()).toContain("Domain event: Order placed");
    expect(listStickies(session.doc).map((sticky) => sticky.text)).toEqual([
      "Order placed",
    ]);
  });

  it("AC-3: the status line follows the connection status", () => {
    const session = createFakeSession("disconnected");
    render(<CanvasPage canvasId="status-canvas" session={session} />);

    expect(screen.getByRole("status").textContent).toBe("Disconnected");

    act(() => {
      session.emit("connected");
    });

    expect(screen.getByRole("status").textContent).toBe("Connected");
  });

  it("a sticky added by another collaborator appears in the list", () => {
    const session = createFakeSession();
    render(<CanvasPage canvasId="remote-canvas" session={session} />);

    act(() => {
      addSticky(session.doc, { text: "Payment taken", x: 40, y: 80 });
    });

    expect(stickyLabels()).toEqual(["Domain event: Payment taken"]);
  });
});

describe("REQ-002 zoom group on the canvas page", () => {
  it("AC-1: the zoom buttons stay disabled while the scene is not running", () => {
    render(<CanvasPage canvasId="no-scene" session={createFakeSession()} />);

    const group = screen.getByRole("group", { name: "Zoom" });
    for (const name of ["Zoom out", "Zoom in", "Reset view"]) {
      expect(
        within(group).getByRole("button", { name }).hasAttribute("disabled"),
      ).toBe(true);
    }
    expect(screen.getByLabelText("Zoom level").textContent).toBe("100%");
    expect(screen.getByRole("status").textContent).toBe("Connected");
  });
});
