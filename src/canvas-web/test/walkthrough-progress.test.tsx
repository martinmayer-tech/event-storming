// 0000175 bundle 2 (ADR-0191): the walk-through toggles, the hotspot status in Pain points, the
// Progress section of the Workshop panel, and the walk-through badge on the board.
import { addSticky, getSticky, updateSticky } from "@event-storming/board-model";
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
const VIEWER = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function sessionAs(self: SelfInfo, readOnly = false): CanvasSession {
  return { ...createSession({ state: "granted", readOnly }), self, onSelf: () => () => {} };
}

function owner(): CanvasSession {
  return sessionAs({ id: ALICE, name: "Alice", role: "owner" });
}

function openDockPanel(name: string): void {
  const dock = screen.getByRole("navigation", { name: "Panels" });
  fireEvent.click(within(dock).getByRole("button", { name }));
}

function badges(node: FakeNode): FakeNode | undefined {
  return node.children.find((child) => child.label === "badges");
}

describe("the walk-through toggles in the edit menu", () => {
  it("toggles Validated on a domain event through Yjs and announces it", async () => {
    const session = owner();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    const menu = screen.getByRole("group", { name: /Edit menu for Domain event: Order paid/ });
    const toggle = within(menu).getByRole("button", { name: "Validated" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    const names = within(menu).getAllByRole("button").map((button) => button.getAttribute("aria-label") ?? button.textContent);
    expect(names.indexOf("Validated")).toBeLessThan(names.indexOf("Duplicate"));
    fireEvent.click(toggle);
    expect(getSticky(session.doc, sticky.id)?.validated).toBe(true);
    expect(within(menu).getByRole("button", { name: "Validated" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Marked Domain event: Order paid as validated")).toBeTruthy();
    fireEvent.click(within(menu).getByRole("button", { name: "Validated" }));
    expect(getSticky(session.doc, sticky.id)?.validated).not.toBe(true);
    expect(within(menu).queryByRole("button", { name: "Resolved" })).toBeNull();
  });

  it("toggles Resolved on a hotspot through Yjs", async () => {
    const session = owner();
    const sticky = addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    const menu = screen.getByRole("group", { name: /Edit menu for Hotspot: Slow refunds/ });
    const toggle = within(menu).getByRole("button", { name: "Resolved" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(getSticky(session.doc, sticky.id)?.resolved).toBe(true);
    expect(within(menu).getByRole("button", { name: "Resolved" }).getAttribute("aria-pressed")).toBe("true");
    expect(within(menu).queryByRole("button", { name: "Validated" })).toBeNull();
  });

  it("offers neither toggle on a command", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Pay", kind: "command", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    expect(screen.queryByRole("button", { name: "Validated" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Resolved" })).toBeNull();
  });
});

describe("the hotspot status in Pain points", () => {
  it("shows the open count and marks a hotspot resolved and open again", async () => {
    const session = owner();
    const slow = addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 0 });
    addSticky(session.doc, { text: "Lost parcels", kind: "hotspot", x: 0, y: 300, resolved: true });
    addSticky(session.doc, { text: "Loyalty scheme", kind: "opportunity", x: 0, y: 600 });
    await renderBoard(session);
    openDockPanel("Pain points");
    expect(screen.getByText("1 open of 2 hotspots")).toBeTruthy();
    const list = screen.getByRole("list", { name: "Pain points" });
    expect(within(list).getAllByText("Open")).toHaveLength(1);
    expect(within(list).getAllByText("Resolved")).toHaveLength(1);
    expect(within(list).queryByRole("button", { name: /Loyalty scheme resolved/ })).toBeNull();
    fireEvent.click(within(list).getByRole("button", { name: "Mark Slow refunds resolved" }));
    expect(getSticky(session.doc, slow.id)?.resolved).toBe(true);
    expect(screen.getByText("0 open of 2 hotspots")).toBeTruthy();
    fireEvent.click(within(list).getByRole("button", { name: "Reopen Slow refunds" }));
    expect(getSticky(session.doc, slow.id)?.resolved).not.toBe(true);
  });

  it("shows no open count without hotspots", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Loyalty scheme", kind: "opportunity", x: 0, y: 0 });
    await renderBoard(session);
    openDockPanel("Pain points");
    expect(screen.queryByText(/open of/)).toBeNull();
  });

  it("shows a viewer the status but no resolve button", async () => {
    const session = sessionAs({ id: VIEWER, name: "Vic", role: "viewer" }, true);
    addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 0 });
    await renderBoard(session);
    openDockPanel("Pain points");
    const list = screen.getByRole("list", { name: "Pain points" });
    expect(within(list).getByText("Open")).toBeTruthy();
    expect(within(list).queryByRole("button", { name: /resolved|Reopen/ })).toBeNull();
  });
});

describe("the Progress section of the Workshop panel", () => {
  it("counts validated events and open hotspots, and follows changes", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0, validated: true });
    const paid = addSticky(session.doc, { text: "Order paid", x: 300, y: 0 });
    addSticky(session.doc, { text: "Order shipped", x: 600, y: 0 });
    addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 300 });
    await renderBoard(session);
    openDockPanel("Workshop");
    const section = screen.getByRole("heading", { name: "Progress" }).closest("section")!;
    expect(within(section).getByText("Validated events: 1 of 3")).toBeTruthy();
    expect(within(section).getByText("Open hotspots: 1 of 1")).toBeTruthy();
    const bar = within(section).getByRole("progressbar", { name: /Validated events/ });
    expect(bar.getAttribute("value")).toBe("1");
    expect(bar.getAttribute("max")).toBe("3");
    act(() => updateSticky(session.doc, paid.id, { validated: true }));
    expect(within(section).getByText("Validated events: 2 of 3")).toBeTruthy();
  });
});

describe("the walk-through badge on the board", () => {
  it("draws a mark for a validated event and a resolved hotspot, and nothing for a plain sticky", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order paid", x: 0, y: 0, validated: true });
    addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 300, y: 0, resolved: true });
    addSticky(session.doc, { text: "Plain", x: 600, y: 0 });
    await renderBoard(session);
    expect(badges(kit.node(0))?.children.length ?? 0).toBeGreaterThan(0);
    expect(badges(kit.node(1))?.children.length ?? 0).toBeGreaterThan(0);
    expect(badges(kit.node(2))?.children.length ?? 0).toBe(0);
  });
});
