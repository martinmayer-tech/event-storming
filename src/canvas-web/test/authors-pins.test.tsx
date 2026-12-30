// 0000175 bundle 2 (ADR-0191) U7: the author marks, the interest pins, and the People section.
// 0000191 REQ-003 (ADR-0197) U8: the author name replaces the strip, and the switch reads Show author names.
import { addSticky, pinsOf, setPersonName, togglePin } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authorColour, initialsOf } from "../src/authorColour";
import type { CanvasSession, SelfInfo } from "../src/session";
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

function openWorkshop(): HTMLElement {
  const dock = screen.getByRole("navigation", { name: "Panels" });
  fireEvent.click(within(dock).getByRole("button", { name: "Workshop" }));
  const heading = screen.getByRole("heading", { name: "People" });
  const section = heading.closest("section");
  if (!section) throw new Error("The People heading has no section");
  return section;
}

function uuid(index: number): string {
  return `00000000-0000-4000-8000-${index.toString(16).padStart(12, "0")}`;
}

describe("author colours", () => {
  it("gives the same subject the same colour every time", () => {
    expect(authorColour(ALICE)).toBe(authorColour(ALICE));
    expect(authorColour(ALICE)).toMatch(/^#[0-9a-f]{6}$/iu);
  });

  it("spreads many subjects over at least eight colours that stay apart from the kind fills", () => {
    const colours = new Set(Array.from({ length: 60 }, (_, index) => authorColour(uuid(index))));
    expect(colours.size).toBeGreaterThanOrEqual(8);
    const fills = new Set(Object.values(STICKY_STYLES).map((style) => String(style.fill).toLowerCase()));
    for (const colour of colours) expect(fills.has(colour.toLowerCase())).toBe(false);
  });

  it("takes up to two initials from a name", () => {
    expect(initialsOf("Alice Baker")).toBe("AB");
    expect(initialsOf("  bob  ")).toBe("B");
    expect(initialsOf("Ada Mary Lovelace")).toBe("AM");
    expect(initialsOf("")).toBe("?");
  });
});

describe("REQ-003 AC-2: the author name on the board", () => {
  it("draws the name on a sticky with an author, and hides it when the person turns author names off", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    setPersonName(session.doc, ALICE, "Alice");
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, author: ALICE });
    // A pinned sticky keeps its badges once the name hides, so its container redraws in place.
    const pinned = addSticky(session.doc, { text: "Payment taken", x: 400, y: 0, author: ALICE });
    togglePin(session.doc, BOB, pinned.id);
    await renderBoard(session);
    const container = badges(kit.node(0));
    expect(container?.children.some((child) => child.label === "author-name")).toBe(true);
    const kept = badges(kit.node(1));
    expect(kept?.children.some((child) => child.label === "author-name")).toBe(true);
    expect(container?.children.some((child) => child.label === "author-strip")).toBe(false);
    const destroyed = vi.spyOn(container as unknown as { destroy(): void }, "destroy");

    const people = openWorkshop();
    expect(within(people).queryByRole("checkbox", { name: "Show author colours" })).toBeNull();
    const toggle = within(people).getByRole("checkbox", { name: "Show author names" }) as HTMLInputElement;
    expect(toggle.checked).toBe(true);
    fireEvent.click(toggle);
    expect(toggle.checked).toBe(false);
    // The fake's destroy leaves the node in its parent, where real PixiJS detaches it, so watch the call.
    expect(destroyed).toHaveBeenCalled();
    expect(badges(kit.node(1))).toBe(kept);
    expect(kept?.children.some((child) => child.label === "author-name")).toBe(false);
    expect(kept?.children.some((child) => child.label === "pin-avatar")).toBe(true);
  });

  it("names an agent sticky from the people root when the agent is not present", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    const agent = `agent:${uuid(42)}`;
    setPersonName(session.doc, agent, "Planner Bot");
    addSticky(session.doc, { text: "Board created", x: 0, y: 0, author: agent });
    await renderBoard(session);
    const name = badges(kit.node(0))?.children.find((child) => child.label === "author-name");
    expect(name?.text).toBe("Agent: Planner Bot");
  });
});

describe("the interest pin", () => {
  it("pins and unpins the selected sticky through the edit menu, and draws a pin avatar", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "editor" });
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    kit.release();

    const pin = screen.getByRole("button", { name: "Pin my interest" });
    expect(pin.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(pin);
    expect(pinsOf(session.doc, ALICE)).toEqual([sticky.id]);
    expect(screen.getByRole("button", { name: "Pin my interest" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Pinned your interest on Order placed")).toBeTruthy();
    const container = badges(kit.node(0));
    expect(container?.children.some((child) => child.label === "pin-avatar")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Pin my interest" }));
    expect(pinsOf(session.doc, ALICE)).toEqual([]);
    expect(screen.getByText("Removed your pin from Order placed")).toBeTruthy();
  });

  it("draws three avatars and a more circle for five pins", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    for (let index = 1; index <= 5; index += 1) togglePin(session.doc, uuid(index), sticky.id);
    await renderBoard(session);
    const container = badges(kit.node(0));
    expect(container?.children.filter((child) => child.label === "pin-avatar")).toHaveLength(3);
    const more = container?.children.find((child) => child.label === "pin-more");
    expect(more).toBeTruthy();
    const texts: string[] = [];
    const queue = [...(more?.children ?? [])];
    while (queue.length > 0) {
      const next = queue.shift()!;
      if (next.text !== undefined) texts.push(next.text);
      queue.push(...next.children);
    }
    expect(texts).toContain("+2");
  });

  it("gives a viewer no pin toggle", async () => {
    const session = sessionAs({ id: BOB, name: "Bob", role: "viewer" });
    session.access = { state: "granted", readOnly: true };
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    kit.release();
    expect(screen.queryByRole("button", { name: "Pin my interest" })).toBeNull();
  });
});

describe("the People section", () => {
  it("REQ-003 AC-2: shows no colour dots, and lists people but not agents", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    setPersonName(session.doc, BOB, "Bob");
    setPersonName(session.doc, `agent:${uuid(7)}`, "Planner Bot");
    await renderBoard(session);
    const people = openWorkshop();
    expect(people.querySelector(".people-dot")).toBeNull();
    const rows = within(people).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([expect.stringContaining("Alice"), expect.stringContaining("Bob")]);
    expect(people.textContent).not.toContain("Planner Bot");
  });

  it("lists each person with their name and pin count, and marks the person as you", async () => {
    const session = sessionAs({ id: ALICE, name: "Alice", role: "owner" });
    const first = addSticky(session.doc, { text: "One", x: 0, y: 0 });
    const second = addSticky(session.doc, { text: "Two", x: 300, y: 0 });
    setPersonName(session.doc, BOB, "Bob");
    togglePin(session.doc, BOB, first.id);
    togglePin(session.doc, BOB, second.id);
    togglePin(session.doc, ALICE, first.id);
    await renderBoard(session);
    const people = openWorkshop();
    const rows = within(people).getAllByRole("listitem");
    const alice = rows.find((row) => row.textContent?.includes("Alice"));
    const bob = rows.find((row) => row.textContent?.includes("Bob"));
    expect(alice?.textContent).toContain("(you)");
    expect(alice?.textContent).toContain("1 pin");
    expect(bob?.textContent).toContain("2 pins");
    expect(bob?.textContent).not.toContain("(you)");
    act(() => {
      togglePin(session.doc, BOB, second.id);
    });
    expect(rows.length).toBeGreaterThan(0);
    const bobAfter = within(people)
      .getAllByRole("listitem")
      .find((row) => row.textContent?.includes("Bob"));
    expect(bobAfter?.textContent).toContain("1 pin");
  });
});
