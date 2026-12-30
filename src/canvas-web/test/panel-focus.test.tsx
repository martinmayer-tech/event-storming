import { addSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { HistoryApi } from "../src/historyApi";
import type { CanvasSession } from "../src/session";
import type { ShareApi } from "../src/shareApi";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

afterEach(cleanup);

function createSession(doc = new Y.Doc()): CanvasSession {
  return {
    doc,
    status: "connected",
    access: { state: "granted", readOnly: false },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

const shareApi: ShareApi = {
  listAccess: vi.fn(async () => ({
    canvasId: "focus-canvas",
    role: "owner" as const,
    members: [{ subject: "sub-alice", email: "alice@example.test", role: "owner" as const }],
    invites: [],
  })),
  putInvite: vi.fn(async () => {}),
  deleteInvite: vi.fn(async () => {}),
  removeMember: vi.fn(async () => {}),
  listAgentTokens: vi.fn(async () => []),
  issueAgentToken: vi.fn(),
  revokeAgentToken: vi.fn(async () => {}),
  rotateAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    renameAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
};

const historyApi: HistoryApi = {
  listHistory: vi.fn(async () => ({ entries: [], next: null })),
};

/** Renders the canvas page with every panel closed and one hotspot on the board. */
function renderPage(): CanvasSession {
  const session = createSession();
  addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
  addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 200, y: 0 });
  render(
    <CanvasPage canvasId="focus-canvas" session={session} shareApi={shareApi} historyApi={historyApi} />,
  );
  openStickies();
  return session;
}

function toggle(name: string): HTMLButtonElement {
  return screen.getByRole("button", { name, expanded: false });
}

/** Presses Enter on a toggle. A browser turns Enter on a button into a click, so the test does the same. */
async function pressEnterOn(button: HTMLButtonElement): Promise<void> {
  button.focus();
  fireEvent.keyDown(button, { key: "Enter" });
  await act(async () => {
    fireEvent.click(button);
  });
}

// Share opens a dialog titled with the canvas name. The other panels open as side panels (ADR-0183).
const PANELS = [
  { toggle: "Share", heading: /^Share “/, role: "dialog" },
  { toggle: "History", heading: "History", role: "region" },
  { toggle: "Pain points", heading: "Pain points", role: "region" },
] as const;

describe("0000011 req-003-panel-focus", () => {
  it("AC-1: opening each panel moves focus to its heading", async () => {
    renderPage();
    for (const panel of PANELS) {
      await pressEnterOn(toggle(panel.toggle));
      const heading = screen.getByRole("heading", { level: 2, name: panel.heading });
      expect(heading.tabIndex).toBe(-1);
      expect(document.activeElement).toBe(heading);
    }
  });

  it("AC-1: each heading labels its panel", async () => {
    renderPage();
    for (const panel of PANELS) {
      await pressEnterOn(toggle(panel.toggle));
    }
    for (const panel of PANELS) {
      const region = screen.getByRole(panel.role, { name: panel.heading });
      expect(within(region).getByRole("heading", { level: 2, name: panel.heading })).toBeTruthy();
    }
  });

  it("AC-2: Escape on a hotspot button closes Pain points and focuses its toggle", async () => {
    renderPage();
    const button = toggle("Pain points");
    await pressEnterOn(button);
    const list = screen.getByRole("list", { name: "Pain points" });
    const item = within(list).getByRole("button", { name: "Hotspot: Slow refunds" });
    item.focus();

    fireEvent.keyDown(item, { key: "Escape" });

    expect(screen.queryByRole("list", { name: "Pain points" })).toBeNull();
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(button);
  });

  it("AC-2: Escape inside Share and History closes each and focuses its toggle", async () => {
    renderPage();
    for (const panel of [PANELS[0], PANELS[1]]) {
      const button = toggle(panel.toggle);
      await pressEnterOn(button);
      const heading = screen.getByRole("heading", { level: 2, name: panel.heading });

      fireEvent.keyDown(heading, { key: "Escape" });

      expect(screen.queryByRole("heading", { level: 2, name: panel.heading })).toBeNull();
      expect(button.getAttribute("aria-expanded")).toBe("false");
      expect(document.activeElement).toBe(button);
    }
  });

  it("AC-2: Escape outside every panel changes no panel", async () => {
    renderPage();
    const button = toggle("Pain points");
    await pressEnterOn(button);
    const textBox = screen.getByLabelText("Sticky text");
    textBox.focus();

    fireEvent.keyDown(textBox, { key: "Escape" });

    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("heading", { level: 2, name: "Pain points" })).toBeTruthy();
  });

  it("AC-3: Escape in the edit form text field cancels with no write", () => {
    const session = renderPage();
    const editButton = screen.getByRole("button", { name: "Edit Domain event: Order placed" });
    let updates = 0;
    session.doc.on("update", () => {
      updates += 1;
    });
    fireEvent.click(editButton);
    const form = screen.getByRole("form", { name: "Edit sticky" });
    const text = within(form).getByLabelText("Text");
    fireEvent.change(text, { target: { value: "Order sent" } });

    fireEvent.keyDown(text, { key: "Escape" });

    expect(screen.queryByRole("form", { name: "Edit sticky" })).toBeNull();
    expect(updates).toBe(0);
    expect(screen.getByRole("button", { name: "Edit Domain event: Order placed" })).toBe(editButton);
    expect(document.activeElement).toBe(editButton);
  });
});
