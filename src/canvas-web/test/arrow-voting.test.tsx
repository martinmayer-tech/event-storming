// 0000175 bundle 2, unit U4 (ADR-0191): arrow voting. The facilitator starts, reveals, and ends a vote.
// Owners and editors cast votes on hotspots and opportunities. The board badge shows the votes.
import {
  addSticky,
  ballotOf,
  castVote,
  readWorkshop,
  revealVote,
  startVote,
  type Sticky,
} from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CanvasSession, SelfInfo } from "../src/session";
import { rankPainPoints } from "../src/VotePainPoints";
import type { WorkshopData } from "../src/workshopStore";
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
const CAROL = "16fd2706-8baf-433b-82eb-8c7fada847da";
const OWNER: SelfInfo = { id: ALICE, name: "Alice", role: "owner" };
const EDITOR: SelfInfo = { id: BOB, name: "Bob", role: "editor" };
const VIEWER: SelfInfo = { id: CAROL, name: "Carol", role: "viewer" };

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

/** A session that knows who it is, as the server's self message tells it. */
function sessionAs(self: SelfInfo): CanvasSession {
  const base = self.role === "viewer" ? createSession({ state: "granted", readOnly: true }) : createSession();
  return { ...base, self, onSelf: () => () => {} };
}

function dock() {
  return screen.getByRole("navigation", { name: "Panels" });
}

function openWorkshop() {
  fireEvent.click(within(dock()).getByRole("button", { name: "Workshop" }));
}

function openPainPoints() {
  fireEvent.click(within(dock()).getByRole("button", { name: "Pain points" }));
}

/** The Vote section of the Workshop panel. */
function voteSection(): HTMLElement {
  const section = screen.getByRole("heading", { name: "Vote" }).closest("section");
  if (!section) throw new Error("No Vote section");
  return section;
}

/** The pain point items, in list order. */
function painItems(): HTMLElement[] {
  return within(screen.getByRole("list", { name: "Pain points" })).getAllByRole("listitem");
}

function liveRegion(): HTMLElement {
  const region = document.querySelector('.visually-hidden[aria-live="polite"]');
  if (!region) throw new Error("No live region");
  return region as HTMLElement;
}

function badges(node: FakeNode): FakeNode | undefined {
  return node.children.find((child) => child.label === "badges");
}

function texts(node: FakeNode): string[] {
  const found: string[] = [];
  const queue = [node];
  while (queue.length > 0) {
    const next = queue.shift()!;
    if (typeof next.text === "string") found.push(next.text);
    queue.push(...next.children);
  }
  return found;
}

describe("the vote controls in the Workshop panel", () => {
  it("lets the facilitator start, reveal, and end a vote, and announces each change", async () => {
    const session = sessionAs(OWNER);
    const hot = addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    await renderBoard(session);
    openWorkshop();
    const field = within(voteSection()).getByRole("spinbutton", { name: "Votes each" }) as HTMLInputElement;
    expect(field.value).toBe("2");
    expect(field.min).toBe("1");
    expect(field.max).toBe("10");
    fireEvent.change(field, { target: { value: "3" } });
    fireEvent.click(within(voteSection()).getByRole("button", { name: "Start vote" }));
    expect(readWorkshop(session.doc).vote).toEqual({ state: "open", votesEach: 3 });
    expect(liveRegion().textContent).toMatch(/vote/i);
    expect(within(voteSection()).getByText(/0 people voted/)).toBeTruthy();

    act(() => castVote(session.doc, BOB, hot.id));
    expect(within(voteSection()).getByText(/1 person voted/)).toBeTruthy();

    fireEvent.click(within(voteSection()).getByRole("button", { name: "Reveal votes" }));
    expect(readWorkshop(session.doc).vote?.state).toBe("revealed");
    expect(within(voteSection()).queryByRole("button", { name: "Reveal votes" })).toBeNull();
    expect(liveRegion().textContent).toMatch(/reveal/i);

    fireEvent.click(within(voteSection()).getByRole("button", { name: "End vote" }));
    expect(readWorkshop(session.doc).vote).toBeNull();
    expect(liveRegion().textContent).toMatch(/end/i);
    expect(within(voteSection()).getByRole("button", { name: "Start vote" })).toBeTruthy();
  });

  it("shows an editor the vote state with no controls", async () => {
    const session = sessionAs(EDITOR);
    startVote(session.doc, 2);
    await renderBoard(session);
    openWorkshop();
    const section = voteSection();
    expect(within(section).queryByRole("button")).toBeNull();
    expect(within(section).queryByRole("spinbutton")).toBeNull();
    expect(section.textContent).toMatch(/open/i);
  });
});

describe("the vote parts of the Pain points panel", () => {
  it("lets an editor cast and take back votes, and hides other people's votes before the reveal", async () => {
    const session = sessionAs(EDITOR);
    const slow = addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    const cache = addSticky(session.doc, { text: "Cache", kind: "opportunity", x: 0, y: 200 });
    startVote(session.doc, 2);
    castVote(session.doc, ALICE, cache.id);
    castVote(session.doc, ALICE, cache.id);
    await renderBoard(session);
    openPainPoints();
    expect(screen.getByText("Vote open. You have 2 of 2 votes left.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Take back a vote from Slow" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Vote for Slow" }));
    expect(ballotOf(session.doc, BOB)).toEqual([slow.id]);
    expect(screen.getByText("Vote open. You have 1 of 2 votes left.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Take back a vote from Slow" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Vote for Slow" }));
    expect(screen.getByText("Vote open. You have 0 of 2 votes left.")).toBeTruthy();
    const [slowItem, cacheItem] = painItems();
    expect(slowItem?.textContent).toMatch(/2/);
    // Alice's two votes on Cache stay hidden from Bob.
    expect(cacheItem?.textContent).not.toMatch(/2/);
    expect(cacheItem?.textContent).not.toMatch(/votes?\b/);
    expect((screen.getByRole("button", { name: "Vote for Cache" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Vote for Slow" }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Take back a vote from Slow" }));
    expect(ballotOf(session.doc, BOB)).toEqual([slow.id]);
    expect(screen.getByText("Vote open. You have 1 of 2 votes left.")).toBeTruthy();
    expect(liveRegion().textContent).not.toBe("");
  });

  it("ranks the list by votes after the reveal and shows the totals with no buttons", async () => {
    const session = sessionAs(EDITOR);
    addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    const cache = addSticky(session.doc, { text: "Cache", kind: "opportunity", x: 0, y: 200 });
    const queue = addSticky(session.doc, { text: "Queue", kind: "hotspot", x: 0, y: 400 });
    startVote(session.doc, 3);
    castVote(session.doc, ALICE, cache.id);
    castVote(session.doc, ALICE, cache.id);
    castVote(session.doc, BOB, cache.id);
    castVote(session.doc, BOB, queue.id);
    await renderBoard(session);
    openPainPoints();
    expect(painItems()[0]?.textContent).toMatch(/Slow/);

    act(() => revealVote(session.doc));
    expect(screen.getByText("Votes revealed. The list ranks the results.")).toBeTruthy();
    const items = painItems();
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringMatching(/Cache.*3 votes/),
      expect.stringMatching(/Queue.*1 vote(?!s)/),
      expect.stringMatching(/Slow/),
    ]);
    expect(screen.queryByRole("button", { name: /^Vote for/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Take back a vote/ })).toBeNull();
  });

  it("gives a viewer a line about the vote and no buttons", async () => {
    const session = sessionAs(VIEWER);
    addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    startVote(session.doc, 2);
    await renderBoard(session);
    openPainPoints();
    expect(screen.getByText("Vote open. Viewers do not vote.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Vote for/ })).toBeNull();
  });

  it("shows nothing about votes with no vote running", async () => {
    const session = sessionAs(EDITOR);
    addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    await renderBoard(session);
    openPainPoints();
    expect(screen.queryByText(/^Vote/)).toBeNull();
    expect(screen.queryByRole("button", { name: /^Vote for/ })).toBeNull();
  });
});

describe("rankPainPoints", () => {
  const sticky = (id: string): Sticky => ({ id, kind: "hotspot", text: id, x: 0, y: 0, createdAt: 0 });
  const data = (state: "open" | "revealed" | null, ballots: Record<string, string[]>): WorkshopData => ({
    state: { ...readWorkshop(createSession().doc), vote: state ? { state, votesEach: 3 } : null },
    ballots: new Map(Object.entries(ballots)),
    pins: new Map(),
    people: new Map(),
    reactions: new Map(),
  });

  it("orders by total votes after the reveal and keeps the given order for ties", () => {
    const list = [sticky("a"), sticky("b"), sticky("c"), sticky("d")];
    const ballots = { [ALICE]: ["c", "b"], [BOB]: ["c", "d"] };
    expect(rankPainPoints(list, data("revealed", ballots)).map((item) => item.id)).toEqual(["c", "b", "d", "a"]);
  });

  it("keeps the given order before the reveal", () => {
    const list = [sticky("a"), sticky("b")];
    expect(rankPainPoints(list, data("open", { [ALICE]: ["b"] })).map((item) => item.id)).toEqual(["a", "b"]);
    expect(rankPainPoints(list, data(null, {})).map((item) => item.id)).toEqual(["a", "b"]);
  });
});

describe("the vote badge on the board", () => {
  it("draws the person's own votes before the reveal and the total after it", async () => {
    const session = sessionAs(OWNER);
    addSticky(session.doc, { text: "Slow", kind: "hotspot", x: 0, y: 0 });
    await renderBoard(session);
    openPainPoints();
    act(() => startVote(session.doc, 2));
    fireEvent.click(screen.getByRole("button", { name: "Vote for Slow" }));
    const badge = badges(kit.node(0));
    expect(badge).toBeTruthy();
    expect(badge!.children.length).toBeGreaterThan(0);
    expect(texts(badge!)).toContain("1");
    const ownStrokes = badge!.children.flatMap((child) => child.strokes ?? []).length;

    const hot = session.doc;
    act(() => {
      castVote(hot, BOB, [...ballotOf(hot, ALICE)][0]!);
      revealVote(hot);
    });
    const revealed = badges(kit.node(0));
    expect(texts(revealed!)).toContain("2");
    const totalStrokes = revealed!.children.flatMap((child) => child.strokes ?? []).length;
    // The own-vote badge has an outline, which the total badge draws differently.
    expect(ownStrokes).not.toBe(totalStrokes);
  });
});
