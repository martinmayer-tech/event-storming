// 0000176 bundle 3 (ADR-0193): the glossary kind on the board, the rephrase flag of any sticky, and the
// wrap-up check of the Workshop panel.
import { FORMATS, FORMAT_LABELS, addSticky, getSticky, listStickies, readWorkshop, setAskedMissing, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drawRephraseBadge } from "../src/rephraseBadge";
import type { CanvasSession, SelfInfo } from "../src/session";
import { openStickies } from "./boardHelpers";
import { pickerKinds } from "./kindPicker";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BOB = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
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

function editor(): CanvasSession {
  return sessionAs({ id: BOB, name: "Bob", role: "editor" });
}

function viewer(): CanvasSession {
  return sessionAs({ id: VIEWER, name: "Vic", role: "viewer" }, true);
}

function openDockPanel(name: string): void {
  const dock = screen.getByRole("navigation", { name: "Panels" });
  fireEvent.click(within(dock).getByRole("button", { name }));
}

function badges(node: FakeNode): FakeNode | undefined {
  return node.children.find((child) => child.label === "badges");
}

function rephraseMark(node: FakeNode): FakeNode | undefined {
  return badges(node)?.children.find((child) => child.label === "rephrase");
}

/** The Wrap-up check section of the open Workshop panel. */
function wrapUp(): HTMLElement {
  return screen.getByRole("heading", { name: "Wrap-up check" }).closest("section")!;
}

/** The text of each row of the wrap-up checklist, in order. */
function wrapUpRows(): string[] {
  const list = within(wrapUp()).getByRole("list", { name: "Wrap-up checklist" });
  return within(list)
    .getAllByRole("listitem")
    .map((item) => item.textContent?.replace(/\s+/g, " ").trim() ?? "");
}

describe("the glossary kind on the board", () => {
  it("appears in the rail and the kind picker of every format", async () => {
    const session = owner();
    await renderBoard(session);
    openStickies();
    for (const format of FORMATS) {
      fireEvent.click(screen.getByRole("radio", { name: FORMAT_LABELS[format] }));
      const rail = screen.getByRole("list", { name: "Sticky kinds" });
      expect(within(rail).getByRole("button", { name: "Add Glossary" })).toBeTruthy();
      expect(pickerKinds(screen.getByRole("combobox", { name: "Sticky kind" }))).toContain("glossary");
    }
  });

  it("adds a glossary sticky from the rail", async () => {
    const session = owner();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Add Glossary" }));
    const stickies = listStickies(session.doc);
    expect(stickies).toHaveLength(1);
    expect(stickies[0]?.kind).toBe("glossary");
  });
});

describe("the Rephrase toggle in the edit menu", () => {
  it("sets and clears the flag through Yjs and announces each change", async () => {
    const session = owner();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    const menu = screen.getByRole("group", { name: /Edit menu for Domain event: Order paid/ });
    const toggle = within(menu).getByRole("button", { name: "Rephrase" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(getSticky(session.doc, sticky.id)?.rephrase).toBe(true);
    expect(within(menu).getByRole("button", { name: "Rephrase" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Flagged Domain event: Order paid to rephrase")).toBeTruthy();
    fireEvent.click(within(menu).getByRole("button", { name: "Rephrase" }));
    expect(getSticky(session.doc, sticky.id)?.rephrase).not.toBe(true);
    expect(within(menu).getByRole("button", { name: "Rephrase" }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("Cleared the rephrase flag of Domain event: Order paid")).toBeTruthy();
  });

  it("offers the toggle on a glossary sticky and a command", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Basket: the goods before payment", kind: "glossary", x: 0, y: 0 });
    addSticky(session.doc, { text: "Pay", kind: "command", x: 600, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    expect(screen.getByRole("button", { name: "Rephrase" })).toBeTruthy();
    kit.press(kit.node(1));
    expect(screen.getByRole("button", { name: "Rephrase" })).toBeTruthy();
  });

  it("offers no toggle on a label", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Checkout", kind: "label", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    expect(screen.getByRole("group", { name: /Edit menu for/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Rephrase" })).toBeNull();
  });
});

describe("the rephrase flag on the board", () => {
  it("draws the flag only on a flagged sticky, and follows a change", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order paid", x: 0, y: 0, rephrase: true });
    const plain = addSticky(session.doc, { text: "Plain", x: 600, y: 0 });
    await renderBoard(session);
    expect(rephraseMark(kit.node(0))).toBeTruthy();
    expect(rephraseMark(kit.node(1))).toBeUndefined();
    act(() => updateSticky(session.doc, plain.id, { rephrase: true }));
    kit.frame();
    expect(rephraseMark(kit.node(1))).toBeTruthy();
  });

  it("draws nothing for a sticky whose flag is cleared", async () => {
    // The fake's destroy leaves a node in place, so this checks the drawing on its own.
    const { Container } = await import("pixi.js");
    const container = new Container();
    const sticky = addSticky(createSession().doc, { text: "Order paid", x: 0, y: 0 });
    drawRephraseBadge(container, sticky, { width: 160, height: 120 });
    expect((container as unknown as FakeNode).children).toHaveLength(0);
    drawRephraseBadge(container, { ...sticky, rephrase: true }, { width: 160, height: 120 });
    expect((container as unknown as FakeNode).children.map((child) => child.label)).toEqual(["rephrase"]);
  });
});

describe("the Wrap-up check of the Workshop panel", () => {
  it("reads every row as not met on a sparse board", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(session);
    openDockPanel("Workshop");
    expect(wrapUp().querySelector("p")?.textContent?.trim()).toBeTruthy();
    const rows = wrapUpRows();
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatch(/^Not met/);
    expect(rows[0]).toContain("1 event, the target is 100 to 200");
    expect(rows[1]).toMatch(/^Not met/);
    expect(rows[1]).toContain("0 hotspots marked");
    expect(rows[2]).toMatch(/^Not met/);
    expect(rows[2]).toContain("0 external systems shown");
    expect(rows[3]).toMatch(/^Not met/);
    expect(rows[3]).toContain("What is missing?");
  });

  it("reads every row as met on a full board, and follows changes", async () => {
    const session = owner();
    for (let index = 0; index < 120; index += 1) addSticky(session.doc, { text: `Event ${index}`, x: index * 300, y: 0 });
    addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 0, y: 300 });
    const bank = addSticky(session.doc, { text: "Bank", kind: "external-system", x: 300, y: 300 });
    setAskedMissing(session.doc, true);
    await renderBoard(session);
    openDockPanel("Workshop");
    let rows = wrapUpRows();
    expect(rows[0]).toMatch(/^Met/);
    expect(rows[0]).toContain("120 events, the target is 100 to 200");
    expect(rows[1]).toMatch(/^Met/);
    expect(rows[1]).toContain("1 hotspot marked");
    expect(rows[2]).toMatch(/^Met/);
    expect(rows[2]).toContain("1 external system shown");
    expect(rows[3]).toMatch(/^Met/);
    act(() => updateSticky(session.doc, bank.id, { kind: "actor" }));
    rows = wrapUpRows();
    expect(rows[2]).toMatch(/^Not met/);
  });

  it("reads too many events as not met", async () => {
    const session = owner();
    for (let index = 0; index < 201; index += 1) addSticky(session.doc, { text: `Event ${index}`, x: index * 300, y: 0 });
    await renderBoard(session);
    openDockPanel("Workshop");
    expect(wrapUpRows()[0]).toMatch(/^Not met/);
    expect(wrapUpRows()[0]).toContain("201 events, the target is 100 to 200");
  });

  it("lets the owner tick and clear the what-is-missing check", async () => {
    const session = owner();
    await renderBoard(session);
    openDockPanel("Workshop");
    const box = within(wrapUp()).getByRole("checkbox", { name: /What is missing\?/ }) as HTMLInputElement;
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(readWorkshop(session.doc).askedMissing).toBe(true);
    expect((within(wrapUp()).getByRole("checkbox", { name: /What is missing\?/ }) as HTMLInputElement).checked).toBe(true);
    expect(wrapUpRows()[3]).toMatch(/^Met/);
    fireEvent.click(within(wrapUp()).getByRole("checkbox", { name: /What is missing\?/ }));
    expect(readWorkshop(session.doc).askedMissing).toBe(false);
  });

  it("shows an editor the state but no checkbox", async () => {
    const session = editor();
    setAskedMissing(session.doc, true);
    await renderBoard(session);
    openDockPanel("Workshop");
    expect(within(wrapUp()).queryByRole("checkbox")).toBeNull();
    expect(wrapUpRows()[3]).toMatch(/^Met/);
    expect(wrapUpRows()[3]).toContain("What is missing?");
  });

  it("shows a viewer the state but no checkbox", async () => {
    const session = viewer();
    await renderBoard(session);
    openDockPanel("Workshop");
    expect(within(wrapUp()).queryByRole("checkbox")).toBeNull();
    expect(wrapUpRows()[3]).toMatch(/^Not met/);
  });
});
