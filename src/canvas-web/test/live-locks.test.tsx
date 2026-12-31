// 0000206 REQ-002 and REQ-003 (ADR-0209): the page draws other people's cursors and outlines, refuses
// a change to a held sticky, names the holder in text, and sends its own edits.
import { addSticky, getSticky, type LiveEditing } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authorColour } from "../src/authorColour";
import type { OwnEdit, RemotePeer } from "../src/livePeers";
import type { CanvasSession } from "../src/session";
import { openStickies } from "./boardHelpers";
import { createSession, renderBoard, sceneKit } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);
const ana = { id: "ana-sub", name: "Ana" };

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

/** A session whose awareness shows Ana, and which records this page's own sends. */
function liveSession() {
  const peers = new Map<number, RemotePeer>();
  const listeners = new Set<() => void>();
  let own: OwnEdit | null = null;
  const editing: Array<LiveEditing | null> = [];
  const cursors: unknown[] = [];
  const session: CanvasSession = {
    ...createSession(),
    self: { id: "me-sub", name: "Me", role: "editor" },
    onSelf: () => () => {},
    peers: () => peers,
    onPeers(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    ownEdit: () => own,
    setEditing(next) {
      editing.push(next);
      own = next === null ? null : { clientId: 1, editing: next, since: null };
    },
    setCursor: (cursor) => cursors.push(cursor),
  };
  return {
    session,
    editing,
    cursors,
    /** Ana's page holds the stickies, or lets them go with an empty list. */
    anaHolds(ids: string[], since = 100) {
      peers.set(2, {
        clientId: 2,
        user: ana,
        colour: authorColour(ana.id),
        cursor: { x: 40, y: 60 },
        cursorAt: Date.now(),
        editing: ids.length === 0 ? null : { ids, mode: "edit", since },
        voice: null,
        seenAt: Date.now(),
      });
      act(() => {
        for (const listener of listeners) listener();
      });
    },
    setOwnSince(since: number) {
      if (own) own = { ...own, since };
    },
  };
}

function liveRegion(): string {
  return document.querySelector('.visually-hidden[aria-live="polite"]')?.textContent ?? "";
}

describe("0000206 REQ-003: a held sticky", () => {
  it("AC-1 and AC-3: shows the outline with the holder's name, and the list names the holder in text", async () => {
    const live = liveSession();
    const held = addSticky(live.session.doc, { text: "Order placed", x: 0, y: 0 });
    addSticky(live.session.doc, { text: "Payment taken", x: 300, y: 0 });
    await renderBoard(live.session);
    live.anaHolds([held.id.toUpperCase()]);
    const outline = document.querySelector<HTMLElement>(".live-outline");
    expect(outline?.dataset.holder).toBe("Ana");
    expect(outline?.style.borderColor).not.toBe("");
    expect(outline?.querySelector(".live-outline-tag")?.textContent).toBe("Ana");
    expect(outline?.querySelector(".live-outline-lock")).not.toBeNull();
    expect(document.querySelector('[data-testid="live-layer"]')?.getAttribute("aria-hidden")).toBe("true");

    openStickies();
    const list = screen.getByRole("list", { name: "Stickies" });
    expect(within(list).getAllByText("Locked: Ana is editing this sticky")).toHaveLength(1);
    const edit = within(list).getByRole("button", { name: "Edit Domain event: Order placed" });
    expect(document.getElementById(edit.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Locked: Ana is editing this sticky");
    expect(within(list).getByRole("button", { name: "Edit Domain event: Payment taken" }).getAttribute("aria-describedby")).toBeNull();
  });

  it("AC-2: the edit form, the delete, and a drag of a held sticky change nothing and say who holds it", async () => {
    const live = liveSession();
    const held = addSticky(live.session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(live.session);
    live.anaHolds([held.id]);
    openStickies();
    const list = screen.getByRole("list", { name: "Stickies" });
    fireEvent.click(within(list).getByRole("button", { name: "Edit Domain event: Order placed" }));
    expect(within(list).queryByRole("button", { name: "Save" })).toBeNull();
    expect(liveRegion()).toBe("Locked: Ana is editing this sticky.");
    fireEvent.click(within(list).getByRole("button", { name: "Delete Domain event: Order placed" }));
    expect(getSticky(live.session.doc, held.id)).toBeDefined();

    kit.press(kit.node(0), kit.screenOf(20, 20));
    kit.moveTo(kit.screenOf(220, 220));
    kit.release(kit.screenOf(220, 220));
    expect(getSticky(live.session.doc, held.id)).toMatchObject({ x: 0, y: 0 });
    expect(live.editing.some((sent) => sent?.mode === "drag")).toBe(false);
  });

  it("AC-3: the edit menu of a selected held sticky offers no edit and names the holder", async () => {
    const live = liveSession();
    const held = addSticky(live.session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(live.session);
    live.anaHolds([held.id]);
    kit.press(kit.node(0), kit.screenOf(20, 20));
    kit.release(kit.screenOf(20, 20));
    const menu = screen.getByRole("group", { name: "Edit menu for Domain event: Order placed" });
    expect(document.getElementById(menu.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Locked: Ana is editing this sticky");
    expect(within(menu).queryByRole("button", { name: "Delete" })).toBeNull();
    expect(within(menu).queryByLabelText("Change kind")).toBeNull();
    expect(liveRegion()).toBe("Locked: Ana is editing this sticky.");
  });

  it("AC-4: when Ana's edit began first, this page closes its own text without a write", async () => {
    const live = liveSession();
    const sticky = addSticky(live.session.doc, { text: "Order placed", x: 0, y: 0 });
    await renderBoard(live.session);
    kit.press(kit.node(0), kit.screenOf(20, 20));
    kit.release(kit.screenOf(20, 20));
    const region = screen.getByRole("region", { name: "Canvas view" });
    fireEvent.keyDown(region, { key: "Enter" });
    const field = screen.getByRole("textbox", { name: "Domain event text" });
    fireEvent.change(field, { target: { value: "Mine" } });
    expect(live.editing.at(-1)).toEqual({ ids: [sticky.id], mode: "edit" });
    live.setOwnSince(500);
    live.anaHolds([sticky.id], 100);
    expect(screen.queryByRole("textbox", { name: "Domain event text" })).toBeNull();
    expect(getSticky(live.session.doc, sticky.id)?.text).toBe("Order placed");
    expect(liveRegion()).toBe("Ana started on this sticky first, so your text was not saved.");
  });
});

describe("0000206 REQ-002: cursors and the page's own edits", () => {
  it("AC-2: draws Ana's cursor with her name in her colour", async () => {
    const live = liveSession();
    await renderBoard(live.session);
    live.anaHolds([]);
    const cursor = document.querySelector<HTMLElement>(".live-cursor");
    expect(cursor?.textContent).toBe("Ana");
    expect(cursor?.querySelector<HTMLElement>(".live-cursor-name")?.style.backgroundColor).not.toBe("");
    expect(cursor?.style.transform).toMatch(/^translate\(/);
  });

  it("AC-1: sends the pointer in board units, null off the board, and a new sticky's text as an add", async () => {
    const live = liveSession();
    await renderBoard(live.session);
    const canvas = document.querySelector(".sticky-scene canvas")!;
    fireEvent.pointerMove(canvas, { clientX: 212, clientY: 180 });
    // A pointer over a panel counts as gone, and so does one that leaves the board.
    fireEvent.pointerMove(screen.getByRole("button", { name: "Stickies" }), { clientX: 212, clientY: 180 });
    expect(live.cursors.at(-1)).toBeNull();
    fireEvent.pointerMove(canvas, { clientX: 212, clientY: 180 });
    fireEvent.pointerLeave(document.querySelector(".board")!);
    expect(live.cursors.at(-2)).toMatchObject({ x: expect.any(Number), y: expect.any(Number) });
    expect(live.cursors.at(-1)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Add Domain event" }));
    expect(live.editing.at(-1)).toMatchObject({ mode: "add" });
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Domain event text" }), { key: "Escape" });
    expect(live.editing.at(-1)).toBeNull();
  });
});
