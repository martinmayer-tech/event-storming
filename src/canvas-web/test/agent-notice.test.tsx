// 0000191 REQ-006 (ADR-0197): an agent batch lands as finished work. The board shows no review bar and
// no Keep step. A short notice says which agent changed the board and what it added, through the polite
// live region, and fades after about 5 seconds with no click. It never takes focus.
import { addSticky, applyStickyBatch, parseStickyBatch, setPersonName } from "@event-storming/board-model";
import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import type { CanvasSession, SelfInfo } from "../src/session";
import { createSession, renderBoard } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const VIEWER = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const PLANNER_TOKEN = "5a1c2b3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const BATCH_ONE = "11111111-2222-4333-8444-555555555555";
const BATCH_TWO = "66666666-7777-4888-9999-aaaaaaaaaaaa";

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

/** Writes a batch on another client's document, then syncs it in, as the sync server would. */
function remoteBatch(doc: Y.Doc, batch: string, body: unknown): void {
  const remote = new Y.Doc();
  Y.applyUpdate(remote, Y.encodeStateAsUpdate(doc));
  applyStickyBatch(remote, parseStickyBatch(body), { author: `agent:${PLANNER_TOKEN}`, batch });
  Y.applyUpdate(doc, Y.encodeStateAsUpdate(remote, Y.encodeStateVector(doc)), "remote");
}

function events(count: number, from = 0) {
  return Array.from({ length: count }, (_, index) => ({
    text: `Event ${from + index + 1}`,
    kind: "domain-event",
    x: (from + index) * 240,
    y: 0,
  }));
}

/** The visible notice's text, or null when no notice shows. The live region repeats it out of sight. */
function noticeText(): string | null {
  return document.querySelector(".agent-notice")?.textContent?.replace(/\s+/g, " ").trim() ?? null;
}

function liveText(): string {
  return Array.from(document.querySelectorAll('[aria-live="polite"]'))
    .map((node) => node.textContent ?? "")
    .join(" ");
}

describe("the agent notice", () => {
  it("shows no review bar and no Keep button for a batch on the board", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(3) });
    await renderBoard(session);
    expect(screen.queryByRole("region", { name: "Agent changes" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Keep / })).toBeNull();
  });

  it("does not show for a batch already on the board when the page opens", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(3) });
    await renderBoard(session);
    expect(noticeText()).toBeNull();
    expect(liveText()).not.toContain("Planner added");
  });

  it("names the agent and counts what a new batch added, and announces it", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderBoard(session);
    act(() => remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(40) }));
    expect(noticeText()).toBe("Planner added 40 stickies");
    expect(liveText()).toContain("Planner added 40 stickies");
  });

  it("counts the lanes and connectors of a batch too", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderBoard(session);
    act(() =>
      remoteBatch(session.doc, BATCH_ONE, {
        layout: "none",
        lanes: [
          { name: "Customer", y: 0 },
          { name: "Warehouse", y: 400 },
        ],
        stickies: [
          { key: "a", text: "Order placed", kind: "domain-event", x: 0, y: 0 },
          { key: "b", text: "Order paid", kind: "domain-event", x: 240, y: 0 },
          { key: "c", text: "Order shipped", kind: "domain-event", x: 480, y: 0 },
        ],
        connectors: [
          { from: "a", to: "b" },
          { from: "b", to: "c" },
        ],
      }),
    );
    expect(noticeText()).toBe("Planner added 3 stickies, 2 lanes, and 2 connectors");
  });

  it("says 'An agent' for an author the page cannot name", async () => {
    const session = owner();
    await renderBoard(session);
    act(() => remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(1) }));
    expect(noticeText()).toBe("An agent added 1 sticky");
  });

  it("fades after about 5 seconds with no click", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderBoard(session);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    act(() => remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(2) }));
    expect(noticeText()).toBe("Planner added 2 stickies");
    act(() => vi.advanceTimersByTime(3000));
    expect(noticeText()).toBe("Planner added 2 stickies");
    act(() => vi.advanceTimersByTime(3000));
    expect(noticeText()).toBeNull();
  });

  it("holds no button and never takes focus", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderBoard(session);
    const before = document.activeElement;
    act(() => remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(2) }));
    expect(noticeText()).toBe("Planner added 2 stickies");
    expect(document.activeElement).toBe(before);
    const box = document.querySelector(".agent-notice");
    expect(box).toBeTruthy();
    expect(box?.querySelectorAll("button, a, input, [tabindex]")).toHaveLength(0);
  });

  it("shows the newest batch when a second one arrives", async () => {
    const session = owner();
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderBoard(session);
    act(() => remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(2) }));
    act(() => remoteBatch(session.doc, BATCH_TWO, { layout: "none", stickies: events(5, 10) }));
    expect(noticeText()).toBe("Planner added 5 stickies");
    expect(liveText()).toContain("Planner added 5 stickies");
  });

  it("shows for a viewer too", async () => {
    const session = sessionAs({ id: VIEWER, name: "Vic", role: "viewer" }, true);
    setPersonName(session.doc, `agent:${PLANNER_TOKEN}`, "Planner");
    await renderBoard(session);
    act(() => remoteBatch(session.doc, BATCH_ONE, { layout: "none", stickies: events(2) }));
    expect(noticeText()).toBe("Planner added 2 stickies");
  });

  it("does not show for a person's own sticky", async () => {
    const session = owner();
    await renderBoard(session);
    act(() => {
      addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0, author: ALICE });
    });
    expect(document.querySelector(".agent-notice")).toBeNull();
  });
});
