// 0000185 (ADR-0195): agent stickies carry a small spark badge. The mark follows the badge key of ADR-0191,
// so the scene draws it only for stickies on screen and draws it again only when it changes.
// 0000191 REQ-006 (ADR-0197): a batch lands as finished work, so its stickies draw no dashed outline.
import { addSticky, addStickyBatch, updateSticky } from "@event-storming/board-model";
import { act, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CanvasSession } from "../src/session";
import { badgeKey } from "../src/stickyBadges";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const AGENT = "agent:5a1c2b3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
const BATCH = "11111111-2222-4333-8444-555555555555";

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function owner(): CanvasSession {
  return { ...createSession({ state: "granted", readOnly: false }), self: { id: ALICE, name: "Alice", role: "owner" }, onSelf: () => () => {} };
}

function badges(node: FakeNode): FakeNode | undefined {
  return node.children.find((child) => child.label === "badges");
}

function mark(node: FakeNode, label: string): FakeNode | undefined {
  return badges(node)?.children.find((child) => child.label === label);
}

describe("the agent badge on the board", () => {
  it("draws the badge on a sticky an agent wrote, and not on a person's sticky", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: AGENT });
    addSticky(session.doc, { text: "Order paid", x: 300, y: 0, author: ALICE });
    await renderBoard(session);
    expect(mark(kit.node(0), "agent-badge")).toBeTruthy();
    expect(mark(kit.node(1), "agent-badge")).toBeUndefined();
  });

  it("draws the spark and no dashed outline on each sticky of an agent batch", async () => {
    const session = owner();
    addStickyBatch(
      session.doc,
      [
        { text: "Order placed", kind: "domain-event", x: 0, y: 0 },
        { text: "Order paid", kind: "domain-event", x: 300, y: 0 },
      ],
      { author: AGENT, batch: BATCH },
    );
    await renderBoard(session);
    for (const index of [0, 1]) {
      expect(mark(kit.node(index), "pending-outline")).toBeUndefined();
      expect(mark(kit.node(index), "agent-badge")).toBeTruthy();
    }
  });

  it("does not draw the marks again when the sticky only moves or its text changes", async () => {
    const session = owner();
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: AGENT });
    await renderBoard(session);
    const before = mark(kit.node(0), "agent-badge");
    expect(before).toBeTruthy();
    act(() => updateSticky(session.doc, sticky.id, { x: 40, text: "Order was placed" }));
    kit.frame();
    expect(mark(kit.node(0), "agent-badge")).toBe(before);
  });

  it("draws no badge for an agent sticky off screen", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Far away", x: 90000, y: 90000, author: AGENT });
    await renderBoard(session);
    expect(badges(kit.node(0))).toBeUndefined();
  });
});

describe("the badge key of agent marks", () => {
  it("changes for an agent author even with author colours off, but not for a batch mark or a move", () => {
    const sticky = addSticky(createSession().doc, { text: "Order placed", x: 0, y: 0 });
    expect(badgeKey(sticky, undefined, null)).toBe("");
    const agent = badgeKey({ ...sticky, author: AGENT }, undefined, null);
    expect(agent).not.toBe("");
    expect(badgeKey({ ...sticky, author: ALICE }, undefined, null)).toBe("");
    expect(badgeKey({ ...sticky, author: AGENT, batch: BATCH }, undefined, null)).toBe(agent);
    expect(badgeKey({ ...sticky, author: AGENT, batch: BATCH, x: 500 }, undefined, null)).toBe(agent);
  });
});
