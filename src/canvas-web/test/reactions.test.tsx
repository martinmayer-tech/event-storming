// 0000204 U2, U3, and U5 (ADR-0206): the reaction pills on the board, the picker, the accessible pills
// on the selected sticky, the viewer's text, and the facilitator's hide rule.
import { addSticky, reactionsOf, setHideReactions, setPersonName, startVote, toggleReaction } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
const BOB = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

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

function pills(node: FakeNode): FakeNode[] {
  return badges(node)?.children.filter((child) => child.label.startsWith("reaction-")) ?? [];
}

function texts(node: FakeNode): string[] {
  const found: string[] = [];
  const queue = [node];
  while (queue.length > 0) {
    const next = queue.shift()!;
    if (next.text !== undefined) found.push(next.text);
    queue.push(...next.children);
  }
  return found;
}

function select(index = 0): void {
  kit.press(kit.node(index));
  kit.release();
}

describe("0000204 U3: the reaction picker", () => {
  it("opens from the edit menu, offers seven emoji, and toggles the person's reaction", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(session);
    select();
    const open = screen.getByRole("button", { name: "Add a reaction" });
    expect(open.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(open);
    expect(open.getAttribute("aria-expanded")).toBe("true");
    const picker = screen.getByRole("group", { name: "Reactions" });
    const choices = within(picker).getAllByRole("button");
    expect(choices.map((choice) => choice.getAttribute("aria-label"))).toEqual([
      "👍 Thumbs up",
      "👎 Thumbs down",
      "❤️ Heart",
      "😂 Laughing",
      "😮 Surprised",
      "❓ Question",
      "🔥 Fire",
    ]);
    expect(choices[0]!.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(choices[0]!);
    expect(reactionsOf(session.doc, ALICE)).toEqual({ [sticky.id]: ["thumbs-up"] });
    expect(screen.getByText("Reacted 👍 to Order placed")).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Reactions" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Add a reaction" }));
    const again = within(screen.getByRole("group", { name: "Reactions" })).getByRole("button", { name: "👍 Thumbs up" });
    expect(again.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(again);
    expect(reactionsOf(session.doc, ALICE)).toEqual({});
    expect(screen.getByText("Removed your 👍 from Order placed")).toBeTruthy();
  });

  it("closes on Escape and gives focus back to the button", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(session);
    select();
    const open = screen.getByRole("button", { name: "Add a reaction" });
    fireEvent.click(open);
    const picker = screen.getByRole("group", { name: "Reactions" });
    fireEvent.keyDown(within(picker).getAllByRole("button")[2]!, { key: "Escape" });
    expect(screen.queryByRole("group", { name: "Reactions" })).toBeNull();
    expect(document.activeElement).toBe(open);
  });
});

describe("0000204 U2: the pills on the board", () => {
  it("draws a pill with the emoji and count for each reaction, and marks the person's own", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    toggleReaction(session.doc, ALICE, sticky.id, "thumbs-up");
    toggleReaction(session.doc, BOB, sticky.id, "thumbs-up");
    toggleReaction(session.doc, BOB, sticky.id, "heart");
    await renderBoard(session);
    const drawn = pills(kit.node(0));
    expect(drawn.map((pill) => pill.label)).toEqual(["reaction-pill-mine", "reaction-pill"]);
    expect(texts(drawn[0]!)).toEqual(["👍", "2"]);
    expect(texts(drawn[1]!)).toEqual(["❤️", "1"]);
    expect(drawn.every((pill) => (pill.angle ?? 0) === 0)).toBe(true);

    act(() => {
      toggleReaction(session.doc, BOB, sticky.id, "heart");
    });
    expect(pills(kit.node(0)).map((pill) => pill.label)).toEqual(["reaction-pill-mine"]);
  });

  it("turns the pills with a hotspot diamond", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    const hot = addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 0 });
    toggleReaction(session.doc, BOB, hot.id, "fire");
    await renderBoard(session);
    const [pill] = pills(kit.node(0));
    expect(pill?.angle).toBe(45);
  });

  it("folds the reactions that do not fit into a +N pill", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    setPersonName(session.doc, ALICE, "Alice");
    const actor = addSticky(session.doc, { text: "Clerk", kind: "actor", x: 0, y: 0, author: ALICE });
    for (const reaction of ["thumbs-up", "thumbs-down", "heart", "laugh", "surprise", "question", "fire"] as const) {
      toggleReaction(session.doc, BOB, actor.id, reaction);
    }
    await renderBoard(session);
    const drawn = pills(kit.node(0));
    expect(drawn.at(-1)?.label).toBe("reaction-more");
    expect(texts(drawn.at(-1)!)[0]).toMatch(/^\+\d$/);
  });
});

describe("0000204 U3: the accessible pills on the selected sticky", () => {
  it("names each pill with its count and whether the person reacted, and toggles on press", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    setPersonName(session.doc, BOB, "Bob");
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    toggleReaction(session.doc, ALICE, sticky.id, "thumbs-up");
    toggleReaction(session.doc, BOB, sticky.id, "thumbs-up");
    toggleReaction(session.doc, BOB, sticky.id, "heart");
    await renderBoard(session);
    select();
    const group = screen.getByRole("group", { name: "Reactions on Order placed" });
    const mine = within(group).getByRole("button", { name: "👍 2, you reacted" });
    expect(mine.getAttribute("aria-pressed")).toBe("true");
    expect(mine.getAttribute("title")).toBe("Alice, Bob");
    const theirs = within(group).getByRole("button", { name: "❤️ 1" });
    expect(theirs.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(theirs);
    expect(reactionsOf(session.doc, ALICE)).toEqual({ [sticky.id]: ["thumbs-up", "heart"] });
    expect(within(group).getByRole("button", { name: "❤️ 2, you reacted" })).toBeTruthy();
  });

  it("turns the pill buttons with a diamond", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    const hot = addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 0 });
    toggleReaction(session.doc, BOB, hot.id, "fire");
    await renderBoard(session);
    select();
    const pill = within(screen.getByRole("group", { name: "Reactions on Slow refunds" })).getByRole("button", { name: "🔥 1" });
    expect(pill.style.transform).toBe("rotate(45deg)");
  });

  it("opens the picker from the +N pill", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    setPersonName(session.doc, ALICE, "Alice");
    const actor = addSticky(session.doc, { text: "Clerk", kind: "actor", x: 0, y: 0, author: ALICE });
    for (const reaction of ["thumbs-up", "thumbs-down", "heart", "laugh", "surprise", "question", "fire"] as const) {
      toggleReaction(session.doc, BOB, actor.id, reaction);
    }
    await renderBoard(session);
    select();
    const group = screen.getByRole("group", { name: "Reactions on Clerk" });
    fireEvent.click(within(group).getByRole("button", { name: /^\d more reactions?$/ }));
    expect(screen.getByRole("group", { name: "Reactions" })).toBeTruthy();
  });
});

describe("0000204 U3: a viewer", () => {
  it("sees the pills and no picker, and reads the reactions in the Stickies list", async () => {
    const session = sessionAs({ id: BOB, name: "Bob", role: "viewer" });
    session.access = { state: "granted", readOnly: true };
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    toggleReaction(session.doc, ALICE, sticky.id, "thumbs-up");
    await renderBoard(session);
    expect(pills(kit.node(0))).toHaveLength(1);
    select();
    expect(screen.queryByRole("button", { name: "Add a reaction" })).toBeNull();
    const dock = screen.getByRole("navigation", { name: "Panels" });
    fireEvent.click(within(dock).getByRole("button", { name: "Stickies" }));
    const list = screen.getByRole("list", { name: "Stickies" });
    expect(within(list).getByText("Reactions: 👍 1")).toBeTruthy();
  });
});

describe("0000204 U5: hiding reactions during a vote", () => {
  function voteSection(): HTMLElement {
    const section = screen.getByRole("heading", { name: "Vote" }).closest("section");
    if (!section) throw new Error("No Vote section");
    return section;
  }

  it("lets the owner hide the reactions, which hides every pill and the picker while the vote is open", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    // An author keeps the badge container, so the scene redraws it in place and the test reads it.
    setPersonName(session.doc, ALICE, "Alice");
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: ALICE });
    toggleReaction(session.doc, BOB, sticky.id, "heart");
    await renderBoard(session);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Panels" })).getByRole("button", { name: "Workshop" }));
    const hide = within(voteSection()).getByRole("checkbox", { name: "Hide reactions during the vote" }) as HTMLInputElement;
    expect(hide.checked).toBe(false);
    fireEvent.click(hide);
    expect(hide.checked).toBe(true);
    expect(pills(kit.node(0))).toHaveLength(1);
    fireEvent.click(within(voteSection()).getByRole("button", { name: "Start vote" }));
    expect(pills(kit.node(0))).toHaveLength(0);
    expect(within(voteSection()).getByText("Reactions stay hidden until the facilitator reveals the votes.")).toBeTruthy();
    select();
    expect(screen.queryByRole("button", { name: "Add a reaction" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Reactions on Order placed" })).toBeNull();
  });

  it("gives an editor no hide toggle, and hides the pills on the editor's page too", async () => {
    const session = sessionAs({ id: BOB, name: "Bob", role: "editor" });
    setPersonName(session.doc, BOB, "Bob");
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: BOB });
    toggleReaction(session.doc, BOB, sticky.id, "heart");
    await renderBoard(session);
    fireEvent.click(within(screen.getByRole("navigation", { name: "Panels" })).getByRole("button", { name: "Workshop" }));
    expect(within(voteSection()).queryByRole("checkbox", { name: "Hide reactions during the vote" })).toBeNull();
    act(() => {
      setHideReactions(session.doc, true);
      startVote(session.doc, 2);
    });
    expect(pills(kit.node(0))).toHaveLength(0);
  });
});
