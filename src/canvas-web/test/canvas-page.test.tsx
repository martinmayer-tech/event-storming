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
import { RenewalError } from "../src/auth";
import {
  connectCanvas,
  type CanvasSession,
  type ProviderConfig,
  type TokenSource,
} from "../src/session";
import { openMenu, openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

type ConnectionStatus = CanvasSession["status"];

type FakeSession = CanvasSession & {
  emit(status: ConnectionStatus): void;
  emitUnsynced(count: number): void;
};

function createFakeSession(
  status: ConnectionStatus = "connected",
): FakeSession {
  const doc = new Y.Doc();
  const listeners = new Set<(s: ConnectionStatus) => void>();
  const countListeners = new Set<(count: number) => void>();
  const session: FakeSession = {
    doc,
    status,
    access: { state: "granted", readOnly: false },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    onUnsyncedChanges(listener) {
      countListeners.add(listener);
      return () => {
        countListeners.delete(listener);
      };
    },
    destroy() {
      listeners.clear();
      countListeners.clear();
      doc.destroy();
    },
    emit(next) {
      session.status = next;
      for (const listener of listeners) {
        listener(next);
      }
    },
    emitUnsynced(count) {
      session.unsyncedChanges = count;
      for (const listener of countListeners) {
        listener(count);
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
    openStickies();

    expect(within(stickiesList()).queryAllByRole("listitem")).toHaveLength(0);
  });

  it("AC-2: the facilitator adds a sticky with the typed text", () => {
    const session = createFakeSession();
    render(<CanvasPage canvasId="add-canvas" session={session} />);
    openStickies();

    fireEvent.change(screen.getByRole("textbox", { name: "Sticky text" }), {
      target: { value: "Order placed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));

    expect(stickyLabels()).toContain("Domain event: Order placed");
    expect(listStickies(session.doc).map((sticky) => sticky.text)).toEqual([
      "Order placed",
    ]);
  });

  it("0000200 (ADR-0200): the add form packs new stickies 176 across and 116 down, 5 to a row", () => {
    const session = createFakeSession();
    render(<CanvasPage canvasId="dense-canvas" session={session} />);
    openStickies();
    for (let i = 0; i < 6; i += 1) {
      fireEvent.change(screen.getByRole("textbox", { name: "Sticky text" }), { target: { value: `Event ${i}` } });
      fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));
    }
    const spots = new Map(listStickies(session.doc).map((sticky) => [sticky.text, { x: sticky.x, y: sticky.y }]));
    expect(spots.get("Event 0")).toEqual({ x: 40, y: 40 });
    expect(spots.get("Event 1")).toEqual({ x: 40 + 176, y: 40 });
    expect(spots.get("Event 4")).toEqual({ x: 40 + 4 * 176, y: 40 });
    expect(spots.get("Event 5")).toEqual({ x: 40, y: 40 + 116 });
  });

  it("AC-3: the status line follows the connection status", () => {
    const session = createFakeSession("reconnecting");
    render(<CanvasPage canvasId="status-canvas" session={session} />);
    openStickies();

    expect(screen.getByRole("status").textContent).toBe("Reconnecting");

    act(() => {
      session.emit("connected");
    });

    expect(screen.getByRole("status").textContent).toBe("Connected");
  });

  it("a sticky added by another collaborator appears in the list", () => {
    const session = createFakeSession();
    render(<CanvasPage canvasId="remote-canvas" session={session} />);
    openStickies();

    act(() => {
      addSticky(session.doc, { text: "Payment taken", x: 40, y: 80 });
    });

    expect(stickyLabels()).toEqual(["Domain event: Payment taken"]);
  });
});

describe("REQ-002 zoom group on the canvas page", () => {
  it("AC-1: the zoom buttons stay disabled while the scene is not running", () => {
    render(<CanvasPage canvasId="no-scene" session={createFakeSession()} />);
    openStickies();

    const group = screen.getByRole("group", { name: "Zoom" });
    for (const name of ["Zoom out", "Zoom in", /^Reset view/]) {
      expect(
        within(group).getByRole("button", { name }).hasAttribute("disabled"),
      ).toBe(true);
    }
    expect(screen.getByLabelText(/zoom level/i).textContent).toBe("100%");
    expect(screen.getByRole("status").textContent).toBe("Connected");
  });
});

describe("req-005 viewer and req-003 access messages", () => {
  function sessionWith(access: CanvasSession["access"]): FakeSession {
    const session = createFakeSession();
    session.access = access;
    return session;
  }

  it("AC-2: shows a viewer the View only badge and no edit controls", () => {
    const session = sessionWith({ state: "granted", readOnly: true });
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    render(<CanvasPage canvasId="viewer-canvas" session={session} />);
    openStickies();
    expect(screen.getByText("View only")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add sticky" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit / })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Delete / })).toBeNull();
    openMenu();
    expect(screen.queryByRole("button", { name: "Import JSON" })).toBeNull();
    expect(screen.getByRole("button", { name: "Export JSON" })).toBeTruthy();
    expect(screen.getByText("Order placed")).toBeTruthy();
  });

  it("AC-1: shows an access message when the server refuses a non-member", () => {
    const session = sessionWith({ state: "denied", reason: "forbidden" });
    render(<CanvasPage canvasId="closed-canvas" session={session} />);
    expect(screen.getByRole("alert").textContent).toBe(
      "You do not have access to this canvas. Ask its owner to share it with you.",
    );
    expect(screen.queryByRole("list", { name: "Stickies" })).toBeNull();
    // The menu stays, so a refused person can sign out, but it offers no canvas file.
    openMenu();
    expect(screen.queryByRole("button", { name: "Export JSON" })).toBeNull();
  });

  it("keeps the edit controls for an editor", () => {
    render(<CanvasPage canvasId="editor-canvas" session={sessionWith({ state: "granted", readOnly: false })} />);
    openStickies();
    expect(screen.queryByText("View only")).toBeNull();
    expect(screen.getByRole("button", { name: "Add sticky" })).toBeTruthy();
    openMenu();
    expect(screen.getByRole("button", { name: "Import JSON" })).toBeTruthy();
  });
});

describe("req-001 link state on the canvas page", () => {
  function unsyncedText(): string {
    return screen.getByTestId("unsynced-count").textContent ?? "";
  }

  it("AC-3: shows Offline with the unsynced count, and Add sticky stays enabled", () => {
    const session = createFakeSession("connected");
    render(<CanvasPage canvasId="offline-canvas" session={session} />);
    openStickies();

    act(() => {
      session.emit("offline");
      session.emitUnsynced(2);
    });

    expect(screen.getByRole("status").textContent).toBe("Offline");
    expect(unsyncedText()).toBe("2 unsynced changes");
    const add = screen.getByRole("button", { name: "Add sticky" });
    expect(add.hasAttribute("disabled")).toBe(false);
  });

  it("0000050 REQ-001 AC-2: shows Not syncing once the session stops (ADR-0066)", () => {
    const session = createFakeSession("connected");
    render(<CanvasPage canvasId="stopped-canvas" session={session} />);
    openStickies();

    act(() => {
      session.emit("stopped");
    });

    const line = screen.getByRole("status");
    expect(line.textContent).toBe("Not syncing");
    expect(line.className).toBe("status status-stopped");
  });

  it("0000052 REQ-001 AC-1 and AC-2: a stopped page drops its edit controls (ADR-0068)", () => {
    const session = createFakeSession("connected");
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    render(<CanvasPage canvasId="stopped-edits" session={session} />);
    openStickies();
    expect(screen.getByRole("button", { name: "Add sticky" })).toBeTruthy();

    act(() => {
      session.emit("stopped");
    });

    expect(screen.queryByRole("button", { name: "Add sticky" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit / })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Delete / })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Move / })).toBeNull();
    openMenu();
    expect(screen.queryByRole("button", { name: "Import JSON" })).toBeNull();
    expect(screen.getByRole("group", { name: "Workshop format" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Export JSON" })).toBeTruthy();
    expect(screen.getByText("Order placed")).toBeTruthy();
    expect(screen.queryByText("View only")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("Not syncing");
  });

  it("AC-3: shows Reconnecting, then exactly Connected with the count in its own element", () => {
    const session = createFakeSession("offline");
    session.unsyncedChanges = 1;
    render(<CanvasPage canvasId="reconnect-canvas" session={session} />);
    openStickies();
    expect(unsyncedText()).toBe("1 unsynced change");

    act(() => session.emit("reconnecting"));
    expect(screen.getByRole("status").textContent).toBe("Reconnecting");

    act(() => {
      session.emit("connected");
      session.emitUnsynced(0);
    });
    expect(screen.getByRole("status").textContent).toBe("Connected");
    expect(unsyncedText()).toBe("0 unsynced changes");
  });
});

describe("req-001 token refusal on the canvas page", () => {
  type Opened = { session: CanvasSession; config: ProviderConfig };

  function openCanvas(getToken: TokenSource): Opened {
    let config: ProviderConfig | undefined;
    const session = connectCanvas("renew-canvas", "ws://sync.test", getToken, {
      target: new EventTarget(),
      isOnline: () => true,
      createProvider(next) {
        config = next;
        return {
          connect: async () => {},
          disconnect: () => {},
          authenticate: async () => {},
          setAwarenessField: () => {},
          destroy: () => {},
        };
      },
    });
    if (!config) throw new Error("expected a provider");
    return { session, config };
  }

  async function sendToken(config: ProviderConfig): Promise<void> {
    const token = config.token;
    if (typeof token !== "function") throw new Error("expected a token function");
    try {
      await token();
    } catch (error) {
      config.onAuthenticationFailed?.({ reason: `Failed to get token: ${String(error)}` });
    }
  }

  it("AC-2: an invalid-token refusal keeps the canvas mounted and editable while renewal runs", () => {
    const { session, config } = openCanvas(() => new Promise<string>(() => {}));
    render(<CanvasPage canvasId="renew-canvas" session={session} />);
    openStickies();
    act(() => config.onAuthenticated?.({ scope: "read-write" }));

    act(() => config.onAuthenticationFailed?.({ reason: "invalid-token" }));

    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: "Sticky text" }), {
      target: { value: "Order placed" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add sticky" }));
    expect(stickyLabels()).toEqual(["Domain event: Order placed"]);
    session.destroy();
  });

  it("AC-2: a renewal that fails while offline shows no reload prompt", async () => {
    const { session, config } = openCanvas(async () => {
      throw new RenewalError(true);
    });
    render(<CanvasPage canvasId="renew-canvas" session={session} />);
    openStickies();
    act(() => config.onAuthenticated?.({ scope: "read-write" }));

    await act(() => sendToken(config));

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: "Add sticky" })).toBeTruthy();
    session.destroy();
  });

  it("AC-2: the reload prompt appears only when the provider refuses the renewal", async () => {
    const { session, config } = openCanvas(async () => {
      throw new RenewalError(false, true);
    });
    render(<CanvasPage canvasId="renew-canvas" session={session} />);
    openStickies();
    act(() => config.onAuthenticated?.({ scope: "read-write" }));

    await act(() => sendToken(config));

    expect(screen.getByRole("alert").textContent).toBe(
      "Your sign-in has expired. Reload the page to sign in again.",
    );
    session.destroy();
  });

  it("req-004 AC-2: an invalid-update close replaces the canvas with a reload prompt", () => {
    const { session, config } = openCanvas(async () => "token-a");
    render(<CanvasPage canvasId="refused-canvas" session={session} />);
    openStickies();
    act(() => config.onAuthenticated?.({ scope: "read-write" }));
    expect(screen.getByRole("button", { name: "Add sticky" })).toBeTruthy();

    act(() => config.onClose?.({ event: { code: 1000, reason: "invalid-update" } }));

    expect(screen.getByRole("alert").textContent).toBe(
      "The server refused a change from this page. Reload the page to continue.",
    );
    expect(screen.queryByRole("button", { name: "Add sticky" })).toBeNull();
    session.destroy();
  });
});
