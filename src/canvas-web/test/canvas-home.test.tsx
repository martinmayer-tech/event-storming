import { CANVAS_ROOT, nameOf, setCanvasName } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import { createCanvasListApi, CanvasListError, type CanvasEntry, type CanvasListApi } from "../src/canvasListApi";
import { editedLabel, HomePage } from "../src/HomePage";
import type { CanvasAccess, CanvasSession } from "../src/session";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

/** 0000165: the home page and the canvas name on the board (ADR-0181). */

const NOW = new Date("2026-12-27T12:00:00.000Z");

function entry(overrides: Partial<CanvasEntry>): CanvasEntry {
  return {
    canvasId: "c-1",
    name: "Checkout flow",
    role: "owner",
    format: "software-design",
    changedAt: "2026-12-27T11:58:00.000Z",
    preview: ["domain-event", "command"],
    invited: false,
    ...overrides,
  };
}

const ENTRIES: CanvasEntry[] = [
  entry({}),
  entry({ canvasId: "c-2", name: "Warehouse returns", role: "editor", format: "process-modelling", changedAt: "2026-12-26T09:00:00.000Z" }),
  entry({ canvasId: "c-3", name: "Billing incidents", role: "viewer", format: "big-picture", changedAt: "2026-12-18T09:00:00.000Z", preview: [], invited: true }),
  entry({ canvasId: "c-4", name: "Loyalty points", role: "owner", format: "process-modelling", changedAt: "2026-11-12T09:00:00.000Z" }),
];

function fakeApi(result: Promise<CanvasEntry[]>): CanvasListApi {
  return { list: () => result, rename: (_id, name) => Promise.resolve(name) };
}

function cardNames(): string[] {
  const list = screen.queryByRole("list", { name: "Canvases" });
  if (!list) return [];
  return within(list)
    .getAllByRole("listitem")
    .map((item) => item.querySelector(".home-card-name")?.textContent ?? "");
}

function createSession(access: CanvasAccess = { state: "granted", readOnly: false }, doc = new Y.Doc()): CanvasSession {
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

afterEach(() => {
  cleanup();
});

describe("0000165 REQ-003 the home page", () => {
  it("AC-1: shows the header, the title, the New canvas link, the filter, and the search box", async () => {
    render(<HomePage api={fakeApi(Promise.resolve(ENTRIES))} account={<nav aria-label="Account">menu</nav>} now={() => NOW} />);
    expect(screen.getByRole("banner")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Event Storming" }).getAttribute("href")).toBe("/");
    expect(screen.getByRole("navigation", { name: "Account" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 1, name: "Your canvases" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "New canvas" }).getAttribute("href")).toBe("/new");
    const show = screen.getByRole("group", { name: "Show" });
    expect(within(show).getAllByRole("button").map((button) => button.textContent)).toEqual(["All", "Owned by you", "Shared with you"]);
    expect(within(show).getByRole("button", { name: "All" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("searchbox", { name: "Search canvases" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Loading your canvases");
    await waitFor(() => expect(cardNames()).toHaveLength(4));
    expect(document.title).toBe("Your canvases · Event Storming");
  });

  it("AC-2: each card opens its canvas and shows the name, the role, the format, and the change time", async () => {
    render(<HomePage api={fakeApi(Promise.resolve(ENTRIES))} now={() => NOW} />);
    await waitFor(() => expect(cardNames()).toEqual(["Checkout flow", "Warehouse returns", "Billing incidents", "Loyalty points"]));
    const cards = within(screen.getByRole("list", { name: "Canvases" })).getAllByRole("link");
    expect(cards.map((card) => card.getAttribute("href"))).toEqual(["/c/c-1", "/c/c-2", "/c/c-3", "/c/c-4"]);
    // The link takes its name from the card's name and details, so a screen reader hears the whole card.
    const named = (pattern: RegExp) => screen.getByRole("link", { name: pattern });
    expect(named(/^Checkout flow Owner Software Design Edited 2 minutes ago$/)).toBe(cards[0]);
    expect(named(/^Warehouse returns Editor Process Modelling Edited yesterday$/)).toBe(cards[1]);
    expect(named(/^Billing incidents Viewer Invited Big Picture Edited last week$/)).toBe(cards[2]);
    expect(named(/^Loyalty points Owner Process Modelling Edited 2026-11-12$/)).toBe(cards[3]);
    const items = within(screen.getByRole("list", { name: "Canvases" })).getAllByRole("listitem");
    expect(items[0]?.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-27T11:58:00.000Z");
    // The preview draws each kind with its colour and the thin outline, and hides from screen readers.
    const preview = cards[0]?.querySelector(".home-preview");
    expect(preview?.getAttribute("aria-hidden")).toBe("true");
    const shapes = [...(preview?.querySelectorAll("polygon") ?? [])];
    expect(shapes.map((shape) => shape.getAttribute("fill"))).toEqual(["#ff9f1c", "#4fa3f7"]);
    expect(shapes.every((shape) => shape.getAttribute("stroke") === "#1a1a1a" && shape.getAttribute("stroke-opacity") === "0.35")).toBe(true);
    expect(cards[2]?.querySelectorAll("polygon")).toHaveLength(0);
  });

  it("AC-3: the filter shows owned or shared canvases, and the search matches names in any case", async () => {
    render(<HomePage api={fakeApi(Promise.resolve(ENTRIES))} now={() => NOW} />);
    await waitFor(() => expect(cardNames()).toHaveLength(4));
    fireEvent.click(screen.getByRole("button", { name: "Owned by you" }));
    expect(cardNames()).toEqual(["Checkout flow", "Loyalty points"]);
    expect(screen.getByRole("button", { name: "Owned by you" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe("2 canvases");
    fireEvent.click(screen.getByRole("button", { name: "Shared with you" }));
    expect(cardNames()).toEqual(["Warehouse returns", "Billing incidents"]);
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.change(screen.getByRole("searchbox", { name: "Search canvases" }), { target: { value: "  WARE" } });
    expect(cardNames()).toEqual(["Warehouse returns"]);
    expect(screen.getByRole("status").textContent).toBe("1 canvas");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search canvases" }), { target: { value: "nothing" } });
    expect(cardNames()).toEqual([]);
    expect(screen.getByText("No canvas matches “nothing”.")).toBeTruthy();
  });

  it("AC-4: a clear empty state for no canvases, none shared, and none owned", async () => {
    render(<HomePage api={fakeApi(Promise.resolve([]))} now={() => NOW} />);
    await waitFor(() => expect(screen.getByText(/You have no canvases yet/)).toBeTruthy());
    expect(screen.queryByRole("list", { name: "Canvases" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Shared with you" }));
    expect(screen.getByText("Nobody has shared a canvas with you yet. When someone does, it shows here.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Owned by you" }));
    expect(screen.getByText(/You own no canvases yet/)).toBeTruthy();
  });

  it("AC-4: a failed list shows an alert", async () => {
    render(<HomePage api={fakeApi(Promise.reject(new CanvasListError(500)))} now={() => NOW} />);
    expect((await screen.findByRole("alert")).textContent).toBe("Your canvases could not load. Reload the page to try again.");
  });

  it("AC-2: the change time reads as the artboard words it", () => {
    const at = (ms: number) => new Date(NOW.getTime() - ms).toISOString();
    expect(editedLabel(at(10_000), NOW)).toBe("Edited just now");
    expect(editedLabel(at(60_000), NOW)).toBe("Edited 1 minute ago");
    expect(editedLabel(at(3 * 3_600_000), NOW)).toBe("Edited 3 hours ago");
    expect(editedLabel(at(30 * 3_600_000), NOW)).toBe("Edited yesterday");
    expect(editedLabel(at(3 * 86_400_000), NOW)).toBe("Edited 3 days ago");
    expect(editedLabel(at(9 * 86_400_000), NOW)).toBe("Edited last week");
    expect(editedLabel("2026-11-30T08:00:00.000Z", NOW)).toBe("Edited 2026-11-30");
    // A server clock ahead of the browser never reads as the future.
    expect(editedLabel(at(-60_000), NOW)).toBe("Edited just now");
  });

  it("AC-5: the client reads the list with the bearer token and reports a refusal", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ canvases: ENTRIES }), { status: 200 }));
    const api = createCanvasListApi("http://127.0.0.1:1234", () => "token-a", fetchMock as unknown as typeof fetch);
    expect(await api.list()).toEqual(ENTRIES);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer token-a");
    const refused = createCanvasListApi("http://x", () => "t", (async () => new Response("{}", { status: 401 })) as typeof fetch);
    await expect(refused.list()).rejects.toMatchObject({ status: 401 });
  });

  it("0000193: the client reads format, and falls back to phase from an older server (ADR-0198)", async () => {
    const wire = [
      { ...ENTRIES[0], format: "process-modelling", phase: "process-modelling" },
      { canvasId: "c-old", name: "Old server", role: "owner", phase: "software-design", changedAt: "2026-12-27T11:58:00.000Z", preview: [], invited: false },
      { canvasId: "c-bad", name: "No format", role: "owner", changedAt: "2026-12-27T11:58:00.000Z", preview: [], invited: false },
    ];
    const api = createCanvasListApi("http://x", () => "t", (async () => new Response(JSON.stringify({ canvases: wire }), { status: 200 })) as typeof fetch);
    const listed = await api.list();
    expect(listed.map((canvas) => canvas.format)).toEqual(["process-modelling", "software-design", "big-picture"]);
    expect(listed.every((canvas) => !("phase" in canvas))).toBe(true);
  });

  it("0000193: a card shows the format label and never the word phase", async () => {
    render(<HomePage api={fakeApi(Promise.resolve(ENTRIES))} now={() => NOW} />);
    await waitFor(() => expect(cardNames()).toHaveLength(4));
    const list = screen.getByRole("list", { name: "Canvases" });
    expect(list.querySelector(".home-card-format")?.textContent).toBe("Software Design");
    expect(list.textContent).not.toMatch(/phase/i);
  });
});

describe("0000165 REQ-004 the canvas name on the board", () => {
  it("AC-1: the board heading shows the name, follows a remote rename, and names the tab", () => {
    const doc = new Y.Doc();
    render(<CanvasPage canvasId="9f6c2a4e-1111-4222-8333-444455556666" session={createSession(undefined, doc)} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Untitled canvas");
    expect(screen.queryByText("9f6c2a4e-1111-4222-8333-444455556666")).toBeNull();
    // Reading the name writes no canvas root.
    expect(doc.share.has(CANVAS_ROOT)).toBe(false);
    const remote = new Y.Doc();
    setCanvasName(remote, "Driver app");
    act(() => Y.applyUpdate(doc, Y.encodeStateAsUpdate(remote)));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Driver app");
    expect(document.title).toBe("Driver app · Event Storming");
  });

  it("AC-2: an editor renames the canvas inline with Enter, and focus returns to Rename", () => {
    const doc = new Y.Doc();
    render(<CanvasPage canvasId="c-1" session={createSession(undefined, doc)} />);
    fireEvent.click(screen.getByRole("button", { name: "Rename canvas" }));
    const form = screen.getByRole("form", { name: "Rename canvas" });
    const field = within(form).getByLabelText<HTMLInputElement>("Canvas name");
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("Untitled canvas");
    fireEvent.change(field, { target: { value: "  Checkout flow  " } });
    fireEvent.submit(form);
    expect(nameOf(doc)).toBe("Checkout flow");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Checkout flow");
    expect(screen.queryByRole("form", { name: "Rename canvas" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Rename canvas" }));
  });

  it("AC-2: Escape leaves the name, and a bad name shows the rule and keeps the field", () => {
    const doc = new Y.Doc();
    setCanvasName(doc, "Kept");
    render(<CanvasPage canvasId="c-1" session={createSession(undefined, doc)} />);
    fireEvent.click(screen.getByRole("button", { name: "Rename canvas" }));
    const field = screen.getByLabelText<HTMLInputElement>("Canvas name");
    fireEvent.change(field, { target: { value: "Changed" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(nameOf(doc)).toBe("Kept");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Rename canvas" }));

    fireEvent.click(screen.getByRole("button", { name: "Rename canvas" }));
    const again = screen.getByLabelText<HTMLInputElement>("Canvas name");
    fireEvent.change(again, { target: { value: "   " } });
    fireEvent.submit(screen.getByRole("form", { name: "Rename canvas" }));
    expect(screen.getByRole("alert").textContent).toBe("Use 1 to 80 characters, with no line breaks or control characters.");
    expect(again.getAttribute("aria-invalid")).toBe("true");
    expect(nameOf(doc)).toBe("Kept");
  });

  it("AC-3: a viewer sees the name and no Rename button, and a refused person sees no name", () => {
    const doc = new Y.Doc();
    setCanvasName(doc, "Billing incidents");
    render(<CanvasPage canvasId="c-1" session={createSession({ state: "granted", readOnly: true }, doc)} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Billing incidents");
    expect(screen.queryByRole("button", { name: "Rename canvas" })).toBeNull();
    cleanup();
    render(<CanvasPage canvasId="c-1" session={createSession({ state: "denied", reason: "forbidden" }, doc)} />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Canvas");
  });
});
