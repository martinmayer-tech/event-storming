// 0000205 U2 (ADR-0207): the Guide panel, its grammar legend, its steps and hints, the next format
// offer, and the soft note on a sticky of a kind outside the format.
import { addFrame, addSticky, formatOf, readWorkshop, setFormat, setGuideStepDone } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CanvasSession, SelfInfo } from "../src/session";
import { createSession, renderBoard, sceneKit } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BOB = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";
const VIC = "7c9e6679-7425-40de-944b-e07fc1f90ae7";

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function sessionAs(self: SelfInfo, readOnly = false): CanvasSession {
  return { ...createSession({ state: "granted", readOnly }), self, onSelf: () => () => {} };
}

const owner = () => sessionAs({ id: ALICE, name: "Alice", role: "owner" });
const editor = () => sessionAs({ id: BOB, name: "Bob", role: "editor" });
const viewer = () => sessionAs({ id: VIC, name: "Vic", role: "viewer" }, true);

function guideButton(): HTMLElement {
  const dock = screen.getByRole("navigation", { name: "Panels" });
  return within(dock).getByRole("button", { name: "Guide" });
}

function openGuide(): HTMLElement {
  fireEvent.click(guideButton());
  return screen.getByRole("heading", { level: 2, name: /guide$/ }).closest("section")!;
}

function rows(list: HTMLElement): string[] {
  return within(list)
    .getAllByRole("listitem")
    .map((item) => item.textContent?.replace(/\s+/g, " ").trim() ?? "");
}

describe("0000205 U2: the Guide panel", () => {
  it("opens from the dock with the format's steps, legend, and hints, and Escape hides it", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    addSticky(session.doc, { kind: "command", text: "Place order", x: 2000, y: 0 });
    await renderBoard(session);
    const button = guideButton();
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toBe("Big Picture, 0 of 6 steps done");
    const panel = openGuide();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement?.textContent).toBe("Big Picture guide");
    const legend = within(panel).getByRole("list", { name: "Big Picture grammar" });
    expect(rows(legend)).toEqual(["Actor or External system", "Domain event", "Hotspot or Opportunity"]);
    expect(legend.getAttribute("aria-describedby")).toBeTruthy();
    const steps = within(panel).getByRole("list", { name: "Big Picture steps" });
    expect(within(steps).getAllByRole("listitem")).toHaveLength(6);
    expect(rows(steps)[0]).toMatch(/^To do Chaotic exploration/);
    const hints = rows(within(panel).getByRole("list", { name: "Big Picture hints" }));
    expect(hints).toEqual([
      "No pivotal event marks a phase yet",
      "1 event is not validated yet",
      "1 sticky is outside the Big Picture kinds",
    ]);
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(screen.queryByRole("heading", { level: 2, name: "Big Picture guide" })).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("follows a format change to the Process Modelling steps and hints", async () => {
    const session = owner();
    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    addSticky(session.doc, { text: "Order shipped", x: 3000, y: 0 });
    addSticky(session.doc, { kind: "command", text: "Place order", x: -150, y: 0 });
    await renderBoard(session);
    openGuide();
    act(() => setFormat(session.doc, "process-modelling"));
    const panel = screen.getByRole("heading", { level: 2, name: "Process Modelling guide" }).closest("section")!;
    expect(rows(within(panel).getByRole("list", { name: "Process Modelling grammar" }))).toEqual([
      "Read model",
      "Actor",
      "Command",
      "External system",
      "Domain event",
      "Policy",
    ]);
    const hints = rows(within(panel).getByRole("list", { name: "Process Modelling hints" }));
    expect(hints).toContain("1 event has no command");
    expect(hints).toContain("1 command has no actor, system, or policy");
    expect(rows(within(panel).getByRole("list", { name: "Process Modelling steps" }))[0]).toMatch(/^Met Pick a flow/);
  });

  it("lets the owner tick a step done, and offers the next format only once every step is done", async () => {
    const session = owner();
    setFormat(session.doc, "process-modelling");
    await renderBoard(session);
    const panel = openGuide();
    expect(within(panel).queryByRole("button", { name: /^Switch to/ })).toBeNull();
    const ticks = within(panel).getAllByRole("checkbox", { name: "Mark done" });
    expect(ticks).toHaveLength(5);
    fireEvent.click(ticks[0]!);
    expect(readWorkshop(session.doc).guideDone).toEqual(["pm-pick-flow"]);
    expect(screen.getByText("Ticked Pick a flow done")).toBeTruthy();
    for (const tick of within(panel).getAllByRole("checkbox", { name: "Mark done" }).slice(1)) fireEvent.click(tick);
    expect(within(panel).getByText("You have finished every Process Modelling step. Software Design comes next.")).toBeTruthy();
    expect(formatOf(session.doc)).toBe("process-modelling");
    fireEvent.click(within(panel).getByRole("button", { name: "Switch to Software Design" }));
    expect(formatOf(session.doc)).toBe("software-design");
    expect(screen.getByRole("heading", { level: 2, name: "Software Design guide" })).toBeTruthy();
    expect(screen.getByText("Switched the workshop format to Software Design")).toBeTruthy();
  });

  it("marks steps met from the board, and says when the last format is done", async () => {
    const session = owner();
    setFormat(session.doc, "software-design");
    addSticky(session.doc, { kind: "aggregate", text: "Order", x: 0, y: 0 });
    addSticky(session.doc, { kind: "command", text: "Place order", x: -150, y: 0 });
    addSticky(session.doc, { kind: "domain-event", text: "Order placed", x: 150, y: 0 });
    addFrame(session.doc, { name: "Sales", x: -500, y: -500, width: 1000, height: 1000 });
    await renderBoard(session);
    const panel = openGuide();
    expect(rows(within(panel).getByRole("list", { name: "Software Design steps" })).every((row) => row.startsWith("Met"))).toBe(true);
    expect(within(panel).queryByRole("checkbox")).toBeNull();
    expect(within(panel).getByText("The board shows no gaps for this format.")).toBeTruthy();
    expect(within(panel).getByText("You have finished every step of the last format.")).toBeTruthy();
  });

  it("gives an editor the next format offer but no tick, and a viewer neither", async () => {
    const session = editor();
    for (const id of ["chaotic-exploration", "enforce-timeline", "people-systems", "walk-through", "problems-opportunities", "vote"] as const) {
      setGuideStepDone(session.doc, id, true);
    }
    await renderBoard(session);
    let panel = openGuide();
    expect(within(panel).queryByRole("checkbox")).toBeNull();
    expect(rows(within(panel).getByRole("list", { name: "Big Picture steps" })).every((row) => row.startsWith("Ticked"))).toBe(true);
    expect(within(panel).getByRole("button", { name: "Switch to Process Modelling" })).toBeTruthy();
    cleanup();
    const watcher = viewer();
    setGuideStepDone(watcher.doc, "vote", true);
    for (const id of ["chaotic-exploration", "enforce-timeline", "people-systems", "walk-through", "problems-opportunities"] as const) {
      setGuideStepDone(watcher.doc, id, true);
    }
    await renderBoard(watcher);
    panel = openGuide();
    expect(within(panel).getByText("You have finished every Big Picture step. Process Modelling comes next.")).toBeTruthy();
    expect(within(panel).queryByRole("button", { name: /^Switch to/ })).toBeNull();
  });
});

describe("0000205 U2: the soft note on a kind outside the format", () => {
  it("names the format in the edit menu and keeps the kind", async () => {
    const session = editor();
    addSticky(session.doc, { kind: "aggregate", text: "Order", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    kit.release();
    const note = screen.getByText("Not in Big Picture");
    const select = screen.getByRole("combobox", { name: "Change kind" });
    expect(select.getAttribute("aria-describedby")).toBe(note.id);
    expect((select as HTMLSelectElement).value).toBe("aggregate");
    act(() => setFormat(session.doc, "software-design"));
    expect(screen.queryByText(/^Not in /)).toBeNull();
  });

  it("shows no note on a label in any format", async () => {
    const session = editor();
    addSticky(session.doc, { kind: "label", text: "Checkout", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    kit.release();
    expect(screen.queryByText(/^Not in /)).toBeNull();
  });
});
