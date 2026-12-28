// 0000175 bundle 2 (ADR-0191): the shared workshop hooks that the voting, facilitator, walk-through,
// and author rows build on.
import {
  VOTES_ROOT,
  addSticky,
  castVote,
  listStickies,
  setHoldHotspots,
  setPersonName,
  startVote,
  togglePin,
} from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseStatelessMessage, type CanvasSession, type SelfInfo } from "../src/session";
import { badgeKey } from "../src/stickyBadges";
import { createWorkshopStore } from "../src/workshopStore";
import { createSession, renderBoard, sceneKit } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BOB = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

/** A session that knows who it is, as the server's self message tells it. */
function sessionAs(self: SelfInfo): CanvasSession {
  return { ...createSession(), self, onSelf: () => () => {} };
}

describe("the self and follow-view messages", () => {
  it("reads a self message and a follow-view message, and drops a bad one", () => {
    expect(parseStatelessMessage(JSON.stringify({ type: "self", id: ALICE, name: "Alice", role: "owner" }))).toEqual({
      type: "self",
      self: { id: ALICE, name: "Alice", role: "owner" },
    });
    expect(parseStatelessMessage(JSON.stringify({ type: "follow-view", x: 10, y: -5, scale: 0.5 }))).toEqual({
      type: "follow-view",
      view: { x: 10, y: -5, scale: 0.5 },
    });
    expect(parseStatelessMessage(JSON.stringify({ type: "self", id: ALICE, name: "Alice", role: "boss" }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "follow-view", x: "a", y: 0, scale: 1 }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "follow-view", x: 0, y: 0, scale: 99 }))).toBeNull();
  });
});

describe("the workshop store", () => {
  it("reads the state, ballots, pins, and people, and keeps the same object until a workshop root changes", () => {
    const session = createSession();
    const hot = addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    const store = createWorkshopStore(session.doc);
    let calls = 0;
    const stop = store.subscribe(() => {
      calls += 1;
    });
    const before = store.get();
    expect(before.state.vote).toBeNull();
    addSticky(session.doc, { text: "Other", x: 0, y: 0 });
    expect(store.get()).toBe(before);
    startVote(session.doc);
    castVote(session.doc, ALICE, hot.id);
    togglePin(session.doc, BOB, hot.id);
    setPersonName(session.doc, ALICE, "Alice");
    const after = store.get();
    expect(after.state.vote?.state).toBe("open");
    expect(after.ballots.get(ALICE)).toEqual([hot.id]);
    expect(after.pins.get(BOB)).toEqual([hot.id]);
    expect(after.people.get(ALICE)).toBe("Alice");
    expect(calls).toBeGreaterThan(0);
    stop();
  });
});

describe("the badge key", () => {
  it("changes only when what a badge draws changes", () => {
    const sticky = { id: "s", kind: "hotspot" as const, text: "", x: 0, y: 0, createdAt: 0 };
    const base = badgeKey(sticky, undefined, false);
    expect(badgeKey({ ...sticky, x: 50 }, undefined, false)).toBe(base);
    expect(badgeKey({ ...sticky, resolved: true }, undefined, false)).not.toBe(base);
    expect(badgeKey(sticky, { votes: 2 }, false)).not.toBe(base);
    expect(badgeKey({ ...sticky, author: ALICE }, undefined, true)).not.toBe(badgeKey({ ...sticky, author: ALICE }, undefined, false));
  });
});

describe("the page wiring", () => {
  it("opens the Workshop panel from the dock", async () => {
    await renderBoard(sessionAs({ id: ALICE, name: "Alice", role: "owner" }));
    const dock = screen.getByRole("navigation", { name: "Panels" });
    fireEvent.click(within(dock).getByRole("button", { name: "Workshop" }));
    expect(screen.getByRole("heading", { name: "Workshop" })).toBeTruthy();
  });

  it("shows the workshop strip in the top bar to everyone", async () => {
    await renderBoard(sessionAs({ id: BOB, name: "Bob", role: "editor" }));
    expect(screen.getByRole("group", { name: "Workshop steps" })).toBeTruthy();
  });

  it("hides the hotspot kind from an editor while the facilitator holds hotspots, and keeps it for the owner", async () => {
    const editor = sessionAs({ id: BOB, name: "Bob", role: "editor" });
    setHoldHotspots(editor.doc, true);
    await renderBoard(editor);
    expect(screen.queryByRole("button", { name: "Add Hotspot" })).toBeNull();
    cleanup();
    const owner = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    setHoldHotspots(owner.doc, true);
    await renderBoard(owner);
    expect(screen.getByRole("button", { name: "Add Hotspot" })).toBeTruthy();
  });

  it("records the person as the author of a sticky they add", async () => {
    const session = sessionAs({ id: BOB, name: "Bob", role: "editor" });
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Add Domain event" }));
    expect(listStickies(session.doc)[0]?.author).toBe(BOB);
  });

  it("gives a sticky with votes a badge container on the board", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    const hot = addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    await renderBoard(session);
    expect(kit.node(0).children.some((child) => child.label === "badges")).toBe(false);
    act(() => {
      startVote(session.doc);
      castVote(session.doc, ALICE, hot.id);
    });
    expect(session.doc.getMap(VOTES_ROOT).size).toBe(1);
    expect(kit.node(0).children.some((child) => child.label === "badges")).toBe(true);
  });
});
