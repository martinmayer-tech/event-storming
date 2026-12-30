// 0000191 REQ-003 (ADR-0197) U3: each sticky shows its author's name in small text, not a colour strip.
import { addSticky, setPersonName } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authorLine } from "../src/authorBadges";
import { authorText } from "../src/CanvasPage";
import type { CanvasSession, SelfInfo } from "../src/session";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const AGENT = "agent:5c0ffee0-0000-4000-8000-000000000001";

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function sessionAs(self: SelfInfo): CanvasSession {
  return { ...createSession(), self, onSelf: () => () => {} };
}

function badges(node: FakeNode): FakeNode | undefined {
  return node.children.find((child) => child.label === "badges");
}

function nameOn(node: FakeNode): (FakeNode & { text?: string }) | undefined {
  return badges(node)?.children.find((child) => child.label === "author-name") as (FakeNode & { text?: string }) | undefined;
}

describe("REQ-003 AC-1: the author's name on the sticky", () => {
  it("draws the person's name at the bottom of the sticky, and no colour strip", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    setPersonName(session.doc, ALICE, "Alice Smith");
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: ALICE });
    await renderBoard(session);
    const name = nameOn(kit.node(0));
    expect(name?.text).toBe("Alice Smith");
    expect(badges(kit.node(0))?.children.some((child) => child.label === "author-strip")).toBe(false);
    // The name sits inside the sticky's lower edge.
    expect(name!.y).toBeGreaterThan(50);
    expect(name!.y).toBeLessThan(100);
  });

  it("draws 'Agent' with no spark when the page does not know the token name (ADR-0205)", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    addSticky(session.doc, { text: "Board created", x: 0, y: 0, author: AGENT });
    await renderBoard(session);
    const container = badges(kit.node(0));
    expect(container?.children.some((child) => child.label === "agent-badge")).toBe(false);
    expect(nameOn(kit.node(0))?.text).toBe("Agent");
  });

  it("draws the name again when the person renames themself", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    setPersonName(session.doc, ALICE, "Alice");
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: ALICE });
    await renderBoard(session);
    expect(nameOn(kit.node(0))?.text).toBe("Alice");
    act(() => setPersonName(session.doc, ALICE, "Ali"));
    expect(nameOn(kit.node(0))?.text).toBe("Ali");
  });

  it("0000211 REQ-002: draws an agent's new name once the server renames it in the people map", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    setPersonName(session.doc, "agent:t1", "Old bot");
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: "agent:t1" });
    await renderBoard(session);
    expect(nameOn(kit.node(0))?.text).toBe("Agent: Old bot");
    act(() => setPersonName(session.doc, "agent:t1", "A renamed agent with a name far too long for one sticky line"));
    const line = nameOn(kit.node(0))?.text ?? "";
    expect(line.startsWith("Agent: A renamed")).toBe(true);
    expect(line.endsWith("…")).toBe(true);
  });

  it("0000211 REQ-004 AC-3: the Stickies list keeps the whole author line", () => {
    const sticky = { id: "s1", kind: "domain-event", text: "Order placed", x: 0, y: 0, createdAt: 1, author: "agent:t1" } as const;
    const names = new Map([["agent:t1", "A renamed agent with a name far too long for one sticky line"]]);
    expect(authorText(sticky, true, names)).toBe("By Agent: A renamed agent with a name far too long for one sticky line");
    expect(authorText(sticky, false, names)).toBeUndefined();
    expect(authorText({ ...sticky, author: ALICE }, true, new Map([[ALICE, "Alice"]]))).toBe("By Alice");
    expect(authorText({ ...sticky, author: undefined }, true, names)).toBeUndefined();
  });

  it("clips a long name to fit the sticky, with an ellipsis", () => {
    const line = authorLine("Bartholomew Montgomery-Fitzwilliam the Third of Somewhere Rather Far Away", 160, false);
    expect(line.endsWith("…")).toBe(true);
    expect(line.length).toBeLessThan(30);
    expect(authorLine("Ann", 160, false)).toBe("Ann");
    // An agent's line keeps its "Agent: " prefix when the token name clips (ADR-0205).
    const agent = authorLine("A very long agent token name for the board", 160, true);
    expect(agent.startsWith("Agent: A")).toBe(true);
    expect(agent.endsWith("…")).toBe(true);
  });
});

describe("REQ-003 AC-3: names draw only on change and only where they can be read", () => {
  it("hides the name below the label scale and shows it again on zoom in, with no redraw", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    setPersonName(session.doc, ALICE, "Alice");
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: ALICE });
    await renderBoard(session);
    const name = nameOn(kit.node(0))!;
    expect(name.visible).not.toBe(false);
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    for (let press = 0; press < 8; press += 1) fireEvent.click(zoomOut);
    kit.frame();
    expect(name.visible).toBe(false);
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    for (let press = 0; press < 8; press += 1) fireEvent.click(zoomIn);
    kit.frame();
    // The same text node shows again: a zoom never draws the name anew.
    expect(nameOn(kit.node(0))).toBe(name);
    expect(name.visible).toBe(true);
  });

  it("leaves a sticky with no author with no name", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(session);
    expect(nameOn(kit.node(0))).toBeUndefined();
  });
});
