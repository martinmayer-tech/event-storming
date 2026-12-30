// 0000203 (ADR-0205): an agent's sticky carries no spark. Its name reads "Agent: " and the token name,
// along the bottom edge of the shape, and the name turns with a hotspot or opportunity diamond.
// 0000191 REQ-006 (ADR-0197): a batch lands as finished work, so its stickies draw no dashed outline.
import { addSticky, addStickyBatch, setPersonName, togglePin, updateSticky } from "@event-storming/board-model";
import { nameSpot, pinSpots } from "@event-storming/board-model/image/badgeLook";
import { act, cleanup } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CanvasSession } from "../src/session";
import { badgeKey } from "../src/stickyBadges";
import { STICKY_STYLES } from "../src/stickyStyles";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BOB = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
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

describe("0000203 U2: an agent's sticky reads Agent: and its token name", () => {
  it("draws no spark, and writes Agent: in front of the token name at the normal inset", async () => {
    const session = owner();
    setPersonName(session.doc, AGENT, "Claude");
    setPersonName(session.doc, ALICE, "Alice");
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: AGENT });
    addSticky(session.doc, { text: "Order paid", x: 300, y: 0, author: ALICE });
    await renderBoard(session);
    expect(mark(kit.node(0), "agent-badge")).toBeUndefined();
    const name = mark(kit.node(0), "author-name");
    expect(name?.text).toBe("Agent: Claude");
    expect(name?.x).toBe(nameSpot(STICKY_STYLES["domain-event"]).x);
    expect(mark(kit.node(1), "author-name")?.text).toBe("Alice");
  });

  it("draws the name and no dashed outline on each sticky of an agent batch", async () => {
    const session = owner();
    setPersonName(session.doc, AGENT, "Claude");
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
      expect(mark(kit.node(index), "agent-badge")).toBeUndefined();
      expect(mark(kit.node(index), "author-name")?.text).toBe("Agent: Claude");
    }
  });

  it("does not draw the name again when the sticky only moves or its text changes", async () => {
    const session = owner();
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: AGENT });
    await renderBoard(session);
    const before = mark(kit.node(0), "author-name");
    expect(before).toBeTruthy();
    act(() => updateSticky(session.doc, sticky.id, { x: 40, text: "Order was placed" }));
    kit.frame();
    expect(mark(kit.node(0), "author-name")).toBe(before);
  });

  it("draws no badge for an agent sticky off screen", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Far away", x: 90000, y: 90000, author: AGENT });
    await renderBoard(session);
    expect(badges(kit.node(0))).toBeUndefined();
  });
});

describe("0000203 U1: the name and the pins turn with a diamond", () => {
  it("turns the author's name and the pin avatars with a hotspot, along its lower edge", async () => {
    const session = owner();
    setPersonName(session.doc, ALICE, "Alice");
    const sticky = addSticky(session.doc, { text: "When does it expire?", kind: "hotspot", x: 0, y: 0, author: ALICE });
    togglePin(session.doc, BOB, sticky.id);
    await renderBoard(session);
    const style = STICKY_STYLES.hotspot;
    const name = mark(kit.node(0), "author-name");
    const spot = nameSpot(style);
    expect(name?.text).toBe("Alice");
    expect(name?.angle).toBe(45);
    expect(name?.x).toBeCloseTo(spot.x, 6);
    expect(name?.y).toBeCloseTo(spot.y, 6);
    const pin = mark(kit.node(0), "pin-avatar");
    const pinSpot = pinSpots(style, 1)[0]!;
    expect(pin?.angle).toBe(45);
    expect(pin?.x).toBeCloseTo(pinSpot.x, 6);
    expect(pin?.y).toBeCloseTo(pinSpot.y, 6);
  });

  it("keeps an upright sticky's name flat", async () => {
    const session = owner();
    setPersonName(session.doc, ALICE, "Alice");
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: ALICE });
    await renderBoard(session);
    const name = mark(kit.node(0), "author-name");
    expect(name?.angle ?? 0).toBe(0);
    expect(name?.y).toBe(nameSpot(STICKY_STYLES["domain-event"]).y);
  });
});

describe("the badge key of an agent sticky", () => {
  it("is empty for an agent sticky with author names off, and ignores a batch mark or a move", () => {
    const sticky = addSticky(createSession().doc, { text: "Order placed", x: 0, y: 0 });
    expect(badgeKey(sticky, undefined, null)).toBe("");
    // With no spark, an agent sticky with no name to show draws no badge.
    expect(badgeKey({ ...sticky, author: AGENT }, undefined, null)).toBe("");
    const named = badgeKey({ ...sticky, author: AGENT }, undefined, "Claude");
    expect(named).not.toBe("");
    // A person with the same name keys apart, since the agent's line carries the prefix.
    expect(badgeKey({ ...sticky, author: ALICE }, undefined, "Claude")).not.toBe(named);
    expect(badgeKey({ ...sticky, author: AGENT, batch: BATCH }, undefined, "Claude")).toBe(named);
    expect(badgeKey({ ...sticky, author: AGENT, batch: BATCH, x: 500 }, undefined, "Claude")).toBe(named);
  });
});
