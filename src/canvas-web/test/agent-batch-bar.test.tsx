// 0000183 (ADR-0194): the agent batch review bar. An agent adds many stickies in one call, and every
// sticky of that call carries the same batch id. The bar lets a person keep or undo the whole batch.
import { addSticky, addStickyBatch, getSticky, listStickies, setPersonName } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Y from "yjs";
import type { CanvasSession, PresenceActor, SelfInfo } from "../src/session";
import { openStickies } from "./boardHelpers";
import { createSession, renderBoard, sceneKit } from "./sceneKit";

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

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function sessionAs(self: SelfInfo, readOnly = false, presence: PresenceActor[] = []): CanvasSession {
  return { ...createSession({ state: "granted", readOnly }), self, onSelf: () => () => {}, presence };
}

function owner(presence: PresenceActor[] = []): CanvasSession {
  return sessionAs({ id: ALICE, name: "Alice", role: "owner" }, false, presence);
}

function editor(): CanvasSession {
  return sessionAs({ id: BOB, name: "Bob", role: "editor" });
}

function viewer(): CanvasSession {
  return sessionAs({ id: VIEWER, name: "Vic", role: "viewer" }, true);
}

/** Adds `count` stickies as one agent batch, in a row from `x`, `y`. */
function addBatch(doc: Y.Doc, token: string, batch: string, count: number, x = 0, y = 0): void {
  const items = Array.from({ length: count }, (_, index) => ({
    text: `Event ${batch.slice(0, 4)} ${index + 1}`,
    kind: "domain-event" as const,
    x: x + index * 240,
    y,
  }));
  addStickyBatch(doc, items, { author: `agent:${token}`, batch });
}

function bar(): HTMLElement {
  return screen.getByRole("region", { name: "Agent changes" });
}

function rows(): string[] {
  return within(bar())
    .getAllByRole("listitem")
    .map((item) => item.querySelector("p")?.textContent?.replace(/\s+/g, " ").trim() ?? "");
}

function liveText(): string {
  return Array.from(document.querySelectorAll('[aria-live="polite"]'))
    .map((node) => node.textContent ?? "")
    .join(" ");
}

describe("the agent batch bar", () => {
  it("does not show while the board holds no batch", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    expect(screen.queryByRole("region", { name: "Agent changes" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Keep / })).toBeNull();
  });

  it("names the agent from the people list and counts its stickies", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 3);
    await renderBoard(session);
    expect(rows()).toEqual(["Planner added 3 stickies"]);
    expect(within(bar()).getByRole("button", { name: "Keep 3 stickies from Planner" })).toBeTruthy();
    expect(within(bar()).getByRole("button", { name: "Undo 3 stickies from Planner" })).toBeTruthy();
  });

  it("names the agent from presence when the people list lacks it", async () => {
    const session = owner([{ kind: "agent", id: SCRIBE_TOKEN, name: "Scribe", lastSeenAt: "2026-12-28T00:00:00Z" }]);
    addBatch(session.doc, SCRIBE_TOKEN, BATCH_ONE, 2);
    await renderBoard(session);
    expect(rows()).toEqual(["Scribe added 2 stickies"]);
  });

  it("falls back to 'An agent' for an unknown author", async () => {
    const session = owner();
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 1);
    await renderBoard(session);
    expect(rows()).toEqual(["An agent added 1 sticky"]);
  });

  it("appears when a batch arrives after the page opened", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderBoard(session);
    expect(screen.queryByRole("region", { name: "Agent changes" })).toBeNull();
    act(() => addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 2));
    expect(rows()).toEqual(["Planner added 2 stickies"]);
  });

  it("Keep clears the marks, keeps the stickies, hides the bar, and announces it", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 3);
    await renderBoard(session);
    fireEvent.click(within(bar()).getByRole("button", { name: "Keep 3 stickies from Planner" }));
    const stickies = listStickies(session.doc);
    expect(stickies).toHaveLength(3);
    expect(stickies.every((sticky) => sticky.batch === undefined)).toBe(true);
    expect(screen.queryByRole("region", { name: "Agent changes" })).toBeNull();
    expect(liveText()).toContain("Kept 3 stickies from Planner");
  });

  it("Undo removes the batch stickies, leaves the others, and announces it", async () => {
    const session = editor();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    const own = addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 400 });
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 3);
    await renderBoard(session);
    fireEvent.click(within(bar()).getByRole("button", { name: "Undo 3 stickies from Planner" }));
    expect(listStickies(session.doc).map((sticky) => sticky.id)).toEqual([own.id]);
    expect(getSticky(session.doc, own.id)?.text).toBe("Order placed");
    expect(screen.queryByRole("region", { name: "Agent changes" })).toBeNull();
    expect(liveText()).toContain("Removed 3 stickies from Planner");
  });

  it("the page's undo brings an undone batch back in one step", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 3);
    await renderBoard(session);
    fireEvent.click(within(bar()).getByRole("button", { name: "Undo 3 stickies from Planner" }));
    expect(listStickies(session.doc)).toHaveLength(0);
    act(() => {
      fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    });
    const back = listStickies(session.doc);
    expect(back).toHaveLength(3);
    expect(back.every((sticky) => sticky.batch === BATCH_ONE)).toBe(true);
    expect(rows()).toEqual(["Planner added 3 stickies"]);
  });

  it("shows two batches as two rows, newest first", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    setPersonName(session.doc, `agent:${SCRIBE_TOKEN}`, "Scribe");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 2);
    addBatch(session.doc, SCRIBE_TOKEN, BATCH_TWO, 4, 0, 600);
    await renderBoard(session);
    expect(rows()).toEqual(["Scribe added 4 stickies", "Planner added 2 stickies"]);
    fireEvent.click(within(bar()).getByRole("button", { name: "Keep 4 stickies from Scribe" }));
    expect(rows()).toEqual(["Planner added 2 stickies"]);
    expect(listStickies(session.doc).filter((sticky) => sticky.batch === BATCH_ONE)).toHaveLength(2);
  });

  it("Show moves the view to the batch", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 2, 4000, 3000);
    await renderBoard(session);
    const before = { x: kit.layer().position.x, y: kit.layer().position.y };
    fireEvent.click(within(bar()).getByRole("button", { name: "Show 2 stickies from Planner" }));
    const after = { x: kit.layer().position.x, y: kit.layer().position.y };
    expect(after).not.toEqual(before);
  });

  it("0000185: Show fits the whole batch on screen with padding, zooming out as needed", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 6, 4000, 3000);
    await renderBoard(session);
    fireEvent.click(within(bar()).getByRole("button", { name: "Show 6 stickies from Planner" }));
    const layer = kit.layer();
    const scale = layer.scale.x;
    expect(scale).toBeLessThan(1);
    // The first sticky's left edge and the last sticky's right edge, on screen.
    const left = 4000 * scale + layer.position.x;
    const right = (4000 + 5 * 240 + 160) * scale + layer.position.x;
    const top = 3000 * scale + layer.position.y;
    // The fit keeps clear of the rail on the left and the bars above and below, plus its padding.
    expect(left).toBeGreaterThan(112 + 20 * scale);
    expect(right).toBeLessThan(800 - 32 - 20 * scale);
    expect(top).toBeGreaterThan(80);
  });

  it("0000185: Show caps the zoom at 100%, so a one-sticky batch does not fill the screen", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 1, 4000, 3000);
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(kit.layer().scale.x).toBeLessThan(1);
    fireEvent.click(within(bar()).getByRole("button", { name: "Show 1 sticky from Planner" }));
    expect(kit.layer().scale.x).toBe(1);
  });

  it("gives a viewer the text without Keep or Undo", async () => {
    const session = viewer();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 3);
    await renderBoard(session);
    expect(rows()).toEqual(["Planner added 3 stickies"]);
    expect(within(bar()).queryByRole("button", { name: /^Keep / })).toBeNull();
    expect(within(bar()).queryByRole("button", { name: /^Undo / })).toBeNull();
  });

  it("keeps the batch stickies in the Stickies list like any other", async () => {
    const session = owner();
    addBatch(session.doc, PLANNER_TOKEN, BATCH_ONE, 2);
    await renderBoard(session);
    openStickies();
    const list = screen.getByRole("list", { name: "Stickies" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
  });
});
