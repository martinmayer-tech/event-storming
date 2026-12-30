// 0000192 REQ-004 AC-2 (ADR-0202): an agent's tidy lists in the History panel with what it moved, and
// Undo puts each moved sticky and lane back in one step.
import { addLane, addSticky, arrangeBoard, getSticky, listLanes, setPersonName } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CanvasPage } from "../src/CanvasPage";
import type { HistoryApi } from "../src/historyApi";
import type { CanvasSession } from "../src/session";
import { createSession } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const BOB = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const PLANNER_TOKEN = "5a1c2b3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const TIDY = "2d9c1e6f-3b4a-4c5d-8e9f-0a1b2c3d4e5f";
const emptyHistory: HistoryApi = { listHistory: async () => ({ entries: [], next: null }) };

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});
afterEach(() => cleanup());

function editor(): CanvasSession {
  return { ...createSession({ state: "granted", readOnly: false }), self: { id: BOB, name: "Bob", role: "editor" }, onSelf: () => () => {} };
}

function rows(): string[] {
  return within(screen.getByRole("list", { name: "Agent batches" }))
    .getAllByRole("listitem")
    .map((item) => item.querySelector("p")?.textContent?.replace(/\s+/g, " ").trim() ?? "");
}

describe("0000192: an agent's tidy in the History panel", () => {
  it("names what the tidy moved, and Undo puts the board back", async () => {
    const session = editor();
    const doc = session.doc;
    setPersonName(doc, `agent:${PLANNER_TOKEN}`, "Planner");
    addLane(doc, { name: "Customer", y: 0, height: 400 });
    const a = addSticky(doc, { text: "Ordered", x: 300, y: 10 });
    const b = addSticky(doc, { text: "Shipped", x: 0, y: 30 });
    const lanes = listLanes(doc);
    arrangeBoard(doc, { author: `agent:${PLANNER_TOKEN}`, batch: TIDY });
    render(createElement(CanvasPage, { canvasId: "agent-tidy", session, historyApi: emptyHistory }));
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    await act(async () => {
      await Promise.resolve();
    });
    expect(rows()).toEqual(["Planner moved 2 stickies and 1 lane"]);
    const undo = within(screen.getByRole("list", { name: "Agent batches" })).getByRole("button", {
      name: "Undo 2 stickies and 1 lane moved from Planner",
    });
    fireEvent.click(undo);
    expect({ x: getSticky(doc, a.id)!.x, y: getSticky(doc, a.id)!.y }).toEqual({ x: 300, y: 10 });
    expect({ x: getSticky(doc, b.id)!.x, y: getSticky(doc, b.id)!.y }).toEqual({ x: 0, y: 30 });
    expect(listLanes(doc)).toEqual(lanes);
    expect(screen.queryByRole("list", { name: "Agent batches" })).toBeNull();
    expect(document.body.textContent).toContain("Undid 2 stickies and 1 lane moved from Planner");
  });
});
