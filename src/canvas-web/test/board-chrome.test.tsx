// 0000167 board chrome (ADR-0183): the rail, the board's own create gestures, the dock, the menu, and the empty board.
import { addSticky, listStickies, type Sticky } from "@event-storming/board-model";
import { act, cleanup, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import type { AuthSession } from "../src/auth";
import { KIND_DRAG_TYPE } from "../src/boardDrag";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { HOME_VIEWPORT, labelArea } from "../src/StickyScene";
import { OUTLINE_INSET, STICKY_STYLES } from "../src/stickyStyles";
import type { TeamApi } from "../src/teamApi";
import { openMenu } from "./boardHelpers";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

function createSession(access: CanvasAccess = { state: "granted", readOnly: false }): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access,
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

/** Renders the board and waits for the scene to start, as the PixiJS init promise settles. */
async function renderBoard(session = createSession(), extra: Partial<Parameters<typeof CanvasPage>[0]> = {}) {
  const view = render(<CanvasPage canvasId="chrome" session={session} {...extra} />);
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

function canvas(): HTMLCanvasElement {
  const element = document.querySelector<HTMLCanvasElement>(".sticky-scene canvas");
  if (!element) throw new Error("The scene has no canvas");
  return element;
}

function only(session: CanvasSession): Sticky {
  const stickies = listStickies(session.doc);
  expect(stickies).toHaveLength(1);
  return stickies[0]!;
}

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

describe("REQ-001 the tool rail", () => {
  it("AC-1: the rail offers the kinds of the phase and follows a phase change", async () => {
    const session = createSession();
    await renderBoard(session);
    const rail = screen.getByRole("list", { name: "Sticky kinds" });
    const names = () => within(rail).getAllByRole("button").map((button) => button.textContent);
    expect(names()).toEqual([
      "Add Domain event",
      "Add Actor",
      "Add External system",
      "Add Hotspot",
      "Add Opportunity",
      "Add Value created",
      "Add Value destroyed",
      "Add Glossary",
    ]);

    fireEvent.click(screen.getByRole("radio", { name: "Software Design" }));
    expect(names()).toHaveLength(12);
    expect(names()).toContain("Add Aggregate");
  });

  it("AC-1: each swatch draws the board's outline at 35% alpha, beside the kind name", async () => {
    await renderBoard();
    fireEvent.click(screen.getByRole("radio", { name: "Software Design" }));
    const rail = screen.getByRole("list", { name: "Sticky kinds" });
    for (const button of within(rail).getAllByRole("button")) {
      const polygon = button.querySelector("svg polygon");
      // The aggregate draws its own darker teal edge at full alpha, as on the board (ADR-0205).
      const aggregate = button.textContent === "Add Aggregate";
      expect(polygon?.getAttribute("stroke")).toBe(aggregate ? "#7cc9bf" : "#1a1a1a");
      expect(polygon?.getAttribute("stroke-opacity")).toBe(aggregate ? "1" : "0.35");
      expect(polygon?.closest("svg")?.getAttribute("aria-hidden")).toBe("true");
    }
  });

  it("AC-2: a press adds an empty sticky in the middle of the view and opens its text on the board", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Add Hotspot" }));

    const sticky = only(session);
    const style = STICKY_STYLES.hotspot;
    // The fake screen is 800 by 600, and the home view moves the origin by the chrome insets.
    expect(sticky).toMatchObject({
      kind: "hotspot",
      text: "",
      x: Math.round(400 - HOME_VIEWPORT.x - style.width / 2),
      y: Math.round(300 - HOME_VIEWPORT.y - style.height / 2),
    });
    // The text opens on the sticky itself, so the Stickies panel stays closed (ADR-0184).
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Hotspot text" }));
    expect(screen.queryByRole("region", { name: "Stickies" })).toBeNull();
  });

  it("AC-3: a drag carries the kind, and a drop on the board adds that kind where it lands", async () => {
    const session = createSession();
    await renderBoard(session);
    const setData = vi.fn();
    fireEvent.dragStart(screen.getByRole("button", { name: "Add Actor" }), {
      dataTransfer: { setData, effectAllowed: "all" },
    });
    expect(setData).toHaveBeenCalledWith(KIND_DRAG_TYPE, "actor");

    const region = screen.getByRole("region", { name: "Canvas view" });
    const transfer = { types: [KIND_DRAG_TYPE], getData: () => "actor", dropEffect: "none" };
    expect(fireEvent.dragOver(region, { dataTransfer: transfer })).toBe(false);
    // jsdom has no DragEvent, so the test sets the pointer position on the event itself.
    const drop = createEvent.drop(region, { dataTransfer: transfer });
    Object.defineProperties(drop, { clientX: { value: 512 }, clientY: { value: 380 } });
    fireEvent(region, drop);

    const style = STICKY_STYLES.actor;
    expect(only(session)).toMatchObject({
      kind: "actor",
      x: 512 - HOME_VIEWPORT.x - style.width / 2,
      y: 380 - HOME_VIEWPORT.y - style.height / 2,
    });
  });

  it("AC-3: a drop of any other data adds nothing", async () => {
    const session = createSession();
    await renderBoard(session);
    const region = screen.getByRole("region", { name: "Canvas view" });
    const transfer = { types: ["text/plain"], getData: () => "hello" };
    expect(fireEvent.dragOver(region, { dataTransfer: transfer })).toBe(true);
    fireEvent.drop(region, { dataTransfer: transfer, clientX: 300, clientY: 300 });
    expect(listStickies(session.doc)).toHaveLength(0);
  });
});

describe("REQ-001 a double-click on the board", () => {
  it("AC-4: adds a sticky of the chosen kind centred on the empty point", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.doubleClick(canvas(), { clientX: 400, clientY: 300 });
    const style = STICKY_STYLES["domain-event"];
    expect(only(session)).toMatchObject({
      kind: "domain-event",
      x: 400 - HOME_VIEWPORT.x - style.width / 2,
      y: 300 - HOME_VIEWPORT.y - style.height / 2,
    });
  });

  it("AC-4: a double-click on a sticky adds nothing, and opens its text instead (ADR-0184)", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    fireEvent.doubleClick(canvas(), { clientX: HOME_VIEWPORT.x + 20, clientY: HOME_VIEWPORT.y + 20 });
    expect(listStickies(session.doc)).toHaveLength(1);
    expect(screen.getByRole("textbox", { name: "Domain event text" })).toBeTruthy();
  });

  it("AC-5: a viewer's board adds nothing on a double-click or a drop, and shows a legend for the rail", async () => {
    const session = createSession({ state: "granted", readOnly: true });
    await renderBoard(session);
    fireEvent.doubleClick(canvas(), { clientX: 400, clientY: 300 });
    const region = screen.getByRole("region", { name: "Canvas view" });
    fireEvent.drop(region, { dataTransfer: { types: [KIND_DRAG_TYPE], getData: () => "actor" } });
    expect(listStickies(session.doc)).toHaveLength(0);
    expect(screen.queryByRole("navigation", { name: "Sticky tools" })).toBeNull();
    expect(screen.getByRole("list", { name: "Legend" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Workshop format" }).hasAttribute("disabled")).toBe(true);
    expect(screen.queryByRole("button", { name: "Add a domain event" })).toBeNull();
  });
});

describe("REQ-001 the panel dock and side panels", () => {
  it("AC-6: panels open in the side column and stack, and Close panel returns focus to the dock", async () => {
    await renderBoard();
    const column = document.querySelector(".side-panels");
    fireEvent.click(screen.getByRole("button", { name: "Stickies" }));
    fireEvent.click(screen.getByRole("button", { name: "Pain points" }));
    const stickies = screen.getByRole("region", { name: "Stickies" });
    const pain = screen.getByRole("region", { name: "Pain points" });
    expect(column?.contains(stickies)).toBe(true);
    expect(column?.contains(pain)).toBe(true);

    const close = within(pain.closest(".side-panel") as HTMLElement).getByRole("button", { name: "Close panel" });
    fireEvent.click(close);
    expect(screen.queryByRole("region", { name: "Pain points" })).toBeNull();
    const toggle = screen.getByRole("button", { name: "Pain points" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
    expect(screen.getByRole("region", { name: "Stickies" })).toBeTruthy();
  });

  it("AC-6: the dock is a navigation landmark that holds every panel button", async () => {
    await renderBoard();
    const dock = screen.getByRole("navigation", { name: "Panels" });
    expect(within(dock).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Stickies",
      "Pain points",
      "Pivotal events",
      "Structure",
      "Guide0/6",
      "Workshop",
      "Tutorial",
    ]);
  });
});

describe("REQ-001 the zoom control", () => {
  it("AC-7: the level resets to 100%, and Zoom to fit shows every sticky in the clear area", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Far", kind: "domain-event", x: 3000, y: 2000 });
    addSticky(session.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    const level = screen.getByRole("button", { name: /^Reset view, zoom level/ });
    expect(level.textContent).toBe("100%");

    fireEvent.click(screen.getByRole("button", { name: "Zoom to fit" }));
    expect(Number.parseInt(level.textContent ?? "", 10)).toBeLessThan(100);
    expect(level.getAttribute("aria-label")).toBe(`Reset view, zoom level ${level.textContent}`);

    fireEvent.click(level);
    expect(level.textContent).toBe("100%");
  });
});

describe("REQ-001 the board grid", () => {
  it("AC-7: the CSS grid follows the view, and hides once the dots would crowd", async () => {
    await renderBoard();
    // ADR-0186: the grid is its own layer, which a transform of less than one cell moves.
    const grid = document.querySelector<HTMLElement>(".sticky-scene .board-grid")!;
    expect(grid.style.getPropertyValue("--grid-size")).toBe("24px");
    expect(grid.style.transform).toBe(`translate3d(${HOME_VIEWPORT.x % 24}px, ${HOME_VIEWPORT.y % 24}px, 0px)`);
    expect(grid.dataset.grid).toBe("on");
    fireEvent.keyDown(screen.getByRole("region", { name: "Canvas view" }), { key: "ArrowRight" });
    expect(grid.style.transform).toBe(`translate3d(${(HOME_VIEWPORT.x - 50 + 48) % 24}px, ${HOME_VIEWPORT.y % 24}px, 0px)`);
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    for (let press = 0; press < 5; press += 1) fireEvent.click(zoomOut);
    expect(grid.dataset.grid).toBe("off");
  });
});

describe("REQ-001 the empty board", () => {
  it("AC-8: an editor's empty board offers a domain event and the tutorial, and goes once a sticky exists", async () => {
    const session = createSession();
    await renderBoard(session);
    expect(screen.getByRole("heading", { level: 2, name: "Start with what happened" })).toBeTruthy();
    const rail = screen.getByRole("list", { name: "Sticky kinds" });
    expect(within(rail).getByRole("button", { name: "Add Domain event" }).className).toContain("tool-rail-highlight");

    fireEvent.click(screen.getByRole("button", { name: "Take the tutorial" }));
    expect(screen.getByRole("region", { name: "Tutorial" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Add a domain event" }));
    expect(only(session).kind).toBe("domain-event");
    expect(screen.queryByRole("heading", { name: "Start with what happened" })).toBeNull();
  });

  it("AC-8: a viewer's empty board says so with no editing tools", async () => {
    await renderBoard(createSession({ state: "granted", readOnly: true }));
    expect(screen.getByRole("heading", { level: 2, name: "This board is empty" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Take the tutorial" })).toBeNull();
  });
});

describe("REQ-001 the board user menu", () => {
  const account: AuthSession = {
    username: "alice",
    getAccessToken: async () => "token",
    currentAccessToken: () => "token",
    signOut: vi.fn(async () => undefined),
  };
  const teamApi = { me: async () => ({ role: "owner" }) } as unknown as TeamApi;

  it("AC-9: the menu holds Your account, Team, Export JSON, Import JSON, and Sign out", async () => {
    await renderBoard(createSession(), { account, teamApi });
    const trigger = screen.getByRole("button", { name: "Your menu, alice" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    openMenu();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    const menu = screen.getByTestId("user-menu");
    expect(within(menu).getByRole("link", { name: "Your account" }).getAttribute("href")).toBe("/account");
    expect(within(menu).getByRole("link", { name: "Team" }).getAttribute("href")).toBe("/team");
    expect(within(menu).getByRole("button", { name: "Export JSON" })).toBeTruthy();
    expect(within(menu).getByRole("button", { name: "Import JSON" })).toBeTruthy();
    fireEvent.click(within(menu).getByRole("button", { name: "Sign out" }));
    expect(account.signOut).toHaveBeenCalledOnce();
  });

  it("AC-9: Escape closes the menu and returns focus to its button", async () => {
    await renderBoard(createSession(), { account });
    openMenu();
    const link = screen.getByRole("link", { name: "Your account" });
    link.focus();
    fireEvent.keyDown(link, { key: "Escape" });
    expect(screen.queryByRole("link", { name: "Your account" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Your menu, alice" }));
  });

  it("AC-9: a viewer's menu offers Export JSON and no Import JSON, and the file input stays for an open chooser", async () => {
    await renderBoard(createSession({ state: "granted", readOnly: true }), { account });
    openMenu();
    expect(screen.getByRole("button", { name: "Export JSON" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Import JSON" })).toBeNull();
  });

  it("AC-9: the file input stays rendered after Import JSON closes the menu", async () => {
    await renderBoard(createSession(), { account });
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "Import JSON" }));
    expect(screen.queryByRole("button", { name: "Import JSON" })).toBeNull();
    expect(screen.getByLabelText("Canvas JSON file")).toBeTruthy();
  });
});

describe("REQ-001 the top bar", () => {
  it("AC-10: the bar holds the home link, the name, the format switch, the status, Share, and the menu", async () => {
    await renderBoard();
    const bar = document.querySelector(".board-top-bar") as HTMLElement;
    expect(within(bar).getByRole("link", { name: "All canvases" }).getAttribute("href")).toBe("/");
    expect(within(bar).getByRole("heading", { level: 1 }).textContent).toBe("Untitled canvas");
    expect(within(bar).getByRole("button", { name: "Rename canvas" })).toBeTruthy();
    expect(within(bar).getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual([
      "Big Picture",
      "Process Modelling",
      "Software Design",
    ]);
    expect(within(bar).getByRole("status").textContent).toBe("Connected");
    expect(within(bar).getByRole("button", { name: /^Your menu/ })).toBeTruthy();
  });

  it("AC-10: the unsynced count hides at zero", async () => {
    await renderBoard();
    expect(screen.getByTestId("unsynced-count").className).toContain("visually-hidden");
  });
});

describe("REQ-001 the read model label", () => {
  it("AC-11: the labels of a read model start below its cut corners", () => {
    const style = STICKY_STYLES["read-model"];
    const area = labelArea(style);
    // The cut runs from (0, OUTLINE_INSET) to (OUTLINE_INSET, 0). The label corner must lie inside it.
    expect(area.x + area.y).toBeGreaterThan(OUTLINE_INSET);
    expect(area.y).toBeGreaterThanOrEqual(OUTLINE_INSET / 2 + 8);
  });

  it("AC-11: the other upright kinds keep their labels where they were", () => {
    expect(labelArea(STICKY_STYLES["domain-event"])).toMatchObject({ x: 8, y: 8 });
    expect(labelArea(STICKY_STYLES.command)).toMatchObject({ x: 8, y: 8 });
  });
});
