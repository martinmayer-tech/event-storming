// 0000191 REQ-006 (ADR-0197): the History panel lists each agent batch, newest first, with the agent's
// name and what it added. Show frames the batch's stickies. Undo, for owners and editors, removes the
// whole batch, and one Ctrl+Z brings back its stickies, lanes, frames, and connectors.
import {
  addSticky,
  applyStickyBatch,
  listConnectors,
  listFrames,
  listLanes,
  listStickies,
  parseStickyBatch,
  setPersonName,
} from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { HistoryApi } from "../src/historyApi";
import type { CanvasSession, SelfInfo } from "../src/session";
import { createSession, sceneKit } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BOB = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const VIEWER = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const PLANNER_TOKEN = "5a1c2b3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const SCRIBE_TOKEN = "6b2d3c4e-5f6a-4b7c-9d8e-0f1a2b3c4d5e";
const BATCH_ONE = "11111111-2222-4333-8444-555555555555";
const BATCH_TWO = "66666666-7777-4888-9999-aaaaaaaaaaaa";

/** A history route with no entries, so the panel shows only the agent batches. */
const emptyHistory: HistoryApi = { listHistory: async () => ({ entries: [], next: null }) };

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

function sessionAs(self: SelfInfo, readOnly = false): CanvasSession {
  return { ...createSession({ state: "granted", readOnly }), self, onSelf: () => () => {} };
}

function owner(): CanvasSession {
  return sessionAs({ id: ALICE, name: "Alice", role: "owner" });
}

function editor(): CanvasSession {
  return sessionAs({ id: BOB, name: "Bob", role: "editor" });
}

function viewer(): CanvasSession {
  return sessionAs({ id: VIEWER, name: "Vic", role: "viewer" }, true);
}

async function renderWithHistory(session: CanvasSession) {
  const view = render(createElement(CanvasPage, { canvasId: "agent-batches", session, historyApi: emptyHistory }));
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

function batch(doc: Y.Doc, token: string, id: string, body: unknown): void {
  applyStickyBatch(doc, parseStickyBatch(body), { author: `agent:${token}`, batch: id });
}

/** `count` events in a row from `x`, `y`, placed by hand. */
function events(count: number, x = 0, y = 0) {
  return Array.from({ length: count }, (_, index) => ({
    key: `e${index}`,
    text: `Event ${index + 1}`,
    kind: "domain-event",
    x: x + index * 240,
    y,
  }));
}

/** A batch of three events, one lane, one frame, and two connectors. */
function fullBatch(doc: Y.Doc): void {
  batch(doc, PLANNER_TOKEN, BATCH_ONE, {
    layout: "none",
    lanes: [{ name: "Customer", y: -200 }],
    stickies: events(3),
    frames: [{ name: "Checkout", around: ["e0", "e1"] }],
    connectors: [
      { from: "e0", to: "e1" },
      { from: "e1", to: "e2" },
    ],
  });
}

async function openHistory(): Promise<void> {
  fireEvent.click(screen.getByRole("button", { name: "History" }));
  await act(async () => {
    await Promise.resolve();
  });
}

function batchList(): HTMLElement {
  return screen.getByRole("list", { name: "Agent batches" });
}

function rows(): string[] {
  return within(batchList())
    .getAllByRole("listitem")
    .map((item) => item.querySelector("p")?.textContent?.replace(/\s+/g, " ").trim() ?? "");
}

function liveText(): string {
  return Array.from(document.querySelectorAll('[aria-live="polite"]'))
    .map((node) => node.textContent ?? "")
    .join(" ");
}

const FULL = "3 stickies, 1 lane, 1 frame, and 2 connectors";

describe("agent batches in the History panel", () => {
  it("lists no batch section while the board holds no batch", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderWithHistory(session);
    await openHistory();
    expect(screen.queryByRole("list", { name: "Agent batches" })).toBeNull();
  });

  it("names the agent and says what the batch added", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    fullBatch(session.doc);
    await renderWithHistory(session);
    await openHistory();
    expect(rows()).toEqual([`Planner added ${FULL}`]);
    expect(within(batchList()).getByRole("button", { name: `Show ${FULL} from Planner` })).toBeTruthy();
    expect(within(batchList()).getByRole("button", { name: `Undo ${FULL} from Planner` })).toBeTruthy();
  });

  it("falls back to 'An agent' for an author the page cannot name", async () => {
    const session = owner();
    batch(session.doc, PLANNER_TOKEN, BATCH_ONE, { layout: "none", stickies: events(1) });
    await renderWithHistory(session);
    await openHistory();
    expect(rows()).toEqual(["An agent added 1 sticky"]);
  });

  it("lists two batches newest first", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    setPersonName(session.doc, `agent:${SCRIBE_TOKEN}`, "Scribe");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.parse("2026-12-28T09:00:00Z"));
    batch(session.doc, PLANNER_TOKEN, BATCH_ONE, { layout: "none", stickies: events(2) });
    vi.setSystemTime(Date.parse("2026-12-28T09:05:00Z"));
    batch(session.doc, SCRIBE_TOKEN, BATCH_TWO, { layout: "none", stickies: events(4, 0, 600) });
    vi.useRealTimers();
    await renderWithHistory(session);
    await openHistory();
    expect(rows()).toEqual(["Scribe added 4 stickies", "Planner added 2 stickies"]);
  });

  it("adds a row when a batch arrives while the panel is open", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderWithHistory(session);
    await openHistory();
    act(() => batch(session.doc, PLANNER_TOKEN, BATCH_ONE, { layout: "none", stickies: events(2) }));
    expect(rows()).toEqual(["Planner added 2 stickies"]);
  });

  it("Undo removes the whole batch, leaves other work, drops the row, and announces it", async () => {
    const session = editor();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    const own = addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 900 });
    fullBatch(session.doc);
    await renderWithHistory(session);
    await openHistory();
    fireEvent.click(within(batchList()).getByRole("button", { name: `Undo ${FULL} from Planner` }));
    expect(listStickies(session.doc).map((sticky) => sticky.id)).toEqual([own.id]);
    expect(listLanes(session.doc)).toHaveLength(0);
    expect(listFrames(session.doc)).toHaveLength(0);
    expect(listConnectors(session.doc)).toHaveLength(0);
    expect(screen.queryByRole("list", { name: "Agent batches" })).toBeNull();
    expect(liveText()).toContain(`Removed ${FULL} from Planner`);
  });

  it("one Ctrl+Z brings back the stickies, lane, frame, and connectors of an undone batch", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    fullBatch(session.doc);
    await renderWithHistory(session);
    await openHistory();
    fireEvent.click(within(batchList()).getByRole("button", { name: `Undo ${FULL} from Planner` }));
    expect(listStickies(session.doc)).toHaveLength(0);
    act(() => {
      fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    });
    const back = listStickies(session.doc);
    expect(back).toHaveLength(3);
    expect(back.every((sticky) => sticky.batch === BATCH_ONE)).toBe(true);
    expect(listLanes(session.doc)).toHaveLength(1);
    expect(listFrames(session.doc)).toHaveLength(1);
    expect(listConnectors(session.doc)).toHaveLength(2);
    expect(rows()).toEqual([`Planner added ${FULL}`]);
    // The page's own undo is no new agent change, so no notice shows.
    expect(document.querySelector(".agent-notice")).toBeNull();
  });

  it("Show moves the view to the batch", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    batch(session.doc, PLANNER_TOKEN, BATCH_ONE, { layout: "none", stickies: events(2, 4000, 3000) });
    await renderWithHistory(session);
    await openHistory();
    const before = { x: kit.layer().position.x, y: kit.layer().position.y };
    fireEvent.click(within(batchList()).getByRole("button", { name: "Show 2 stickies from Planner" }));
    const after = { x: kit.layer().position.x, y: kit.layer().position.y };
    expect(after).not.toEqual(before);
  });

  it("Show fits the whole batch on screen with padding, zooming out as needed", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    batch(session.doc, PLANNER_TOKEN, BATCH_ONE, { layout: "none", stickies: events(6, 4000, 3000) });
    await renderWithHistory(session);
    await openHistory();
    fireEvent.click(within(batchList()).getByRole("button", { name: "Show 6 stickies from Planner" }));
    const layer = kit.layer();
    const scale = layer.scale.x;
    expect(scale).toBeLessThan(1);
    const left = 4000 * scale + layer.position.x;
    const right = (4000 + 5 * 240 + 160) * scale + layer.position.x;
    expect(left).toBeGreaterThan(112 + 20 * scale);
    expect(right).toBeLessThan(800 - 32 - 20 * scale);
  });

  it("names the agent from presence when the people list lacks it", async () => {
    const session: CanvasSession = {
      ...owner(),
      presence: [{ kind: "agent", id: SCRIBE_TOKEN, name: "Scribe", lastSeenAt: "2026-12-28T00:00:00Z" }],
    };
    batch(session.doc, SCRIBE_TOKEN, BATCH_ONE, { layout: "none", stickies: events(2) });
    await renderWithHistory(session);
    await openHistory();
    expect(rows()).toEqual(["Scribe added 2 stickies"]);
  });

  it("gives a viewer the rows and Show without Undo", async () => {
    const session = viewer();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    batch(session.doc, PLANNER_TOKEN, BATCH_ONE, { layout: "none", stickies: events(3) });
    await renderWithHistory(session);
    await openHistory();
    expect(rows()).toEqual(["Planner added 3 stickies"]);
    expect(within(batchList()).getByRole("button", { name: "Show 3 stickies from Planner" })).toBeTruthy();
    expect(within(batchList()).queryByRole("button", { name: /^Undo / })).toBeNull();
  });

  it("keeps the server history list below the batches", async () => {
    const session = owner();
    batch(session.doc, PLANNER_TOKEN, BATCH_ONE, { layout: "none", stickies: events(1) });
    await renderWithHistory(session);
    await openHistory();
    const entries = screen.getByRole("list", { name: "History entries" });
    expect(batchList().compareDocumentPosition(entries) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
