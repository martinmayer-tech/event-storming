// 0000174 lanes, labels, and frames (ADR-0190): the rail, the scene, the drags, and the Structure panel.
import { addFrame, addLane, addSticky, getSticky, listFrames, listLanes, listStickies } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KIND_GUIDES } from "../src/kindGuide";
import { SELECTED_EDGE_COLOUR } from "../src/StickyScene";
import { STICKY_STYLES } from "../src/stickyStyles";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

/** The first descendant of a node with the label. */
function find(root: FakeNode, label: string): FakeNode {
  const queue = [...root.children];
  while (queue.length > 0) {
    const next = queue.shift()!;
    if (next.label === label) return next;
    queue.push(...next.children);
  }
  throw new Error(`No ${label}`);
}

function lane(index = 0): FakeNode {
  const found = kit.part("lanes").children[index];
  if (!found) throw new Error(`No lane ${index}`);
  return found;
}

function frame(index = 0): FakeNode {
  const found = kit.part("frames").children[index];
  if (!found) throw new Error(`No frame ${index}`);
  return found;
}

function drag(target: FakeNode, from: { x: number; y: number }, to: { x: number; y: number }): void {
  kit.press(target, kit.screenOf(from.x, from.y));
  kit.moveTo(kit.screenOf(to.x, to.y));
  kit.release(kit.screenOf(to.x, to.y));
}

function undoKey(): void {
  act(() => {
    fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
  });
}

describe("REQ-005 AC-1 and AC-4: labels and the structure tools", () => {
  it("the label is a bare kind with its own guide", () => {
    expect(STICKY_STYLES.label).toMatchObject({ name: "Label", bare: true });
    expect(KIND_GUIDES.label.split("\n")[0]).toMatch(/^Label:/);
  });

  it("the rail adds a lane, a frame, and a label at the view centre", async () => {
    const session = createSession();
    await renderBoard(session);
    const tools = screen.getByRole("list", { name: "Board structure" });
    fireEvent.click(within(tools).getByRole("button", { name: "Add Lane" }));
    fireEvent.click(within(tools).getByRole("button", { name: "Add Frame" }));
    expect(listLanes(session.doc).map((entry) => entry.name)).toEqual(["Lane 1"]);
    expect(listFrames(session.doc).map((entry) => entry.name)).toEqual(["Frame 1"]);
    fireEvent.click(within(tools).getByRole("button", { name: "Add Label" }));
    const [label] = listStickies(session.doc);
    expect(label?.kind).toBe("label");
    expect(screen.getByRole("textbox", { name: "Label text" })).toBeTruthy();
  });

  it("a label draws its text with no kind line and no shadow", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Checkout", kind: "label", x: 0, y: 0 });
    await renderBoard(session);
    kit.frame();
    const texts = kit.node(0).children.filter((child) => child.text !== undefined);
    const shown = texts.filter((child) => child.visible).map((child) => child.text);
    expect(shown).toEqual(["Checkout"]);
    const shadowLayer = kit.layer().children[0]!;
    expect(shadowLayer.children.filter((child) => child.visible)).toEqual([]);
  });
});

describe("REQ-005 AC-2: lanes", () => {
  it("draws a named band, moves it by its tab, and resizes it by its handle", async () => {
    const session = createSession();
    const added = addLane(session.doc, { name: "Customer", y: 0, height: 200 });
    await renderBoard(session);
    expect(find(lane(), "lane-tab").children.find((child) => child.text !== undefined)?.text).toBe("Customer");
    drag(find(lane(), "lane-tab"), { x: 10, y: 10 }, { x: 300, y: 110 });
    expect(listLanes(session.doc)[0]).toMatchObject({ id: added.id, y: 100, height: 200 });
    drag(find(lane(), "lane-handle"), { x: 10, y: 300 }, { x: 10, y: 350 });
    expect(listLanes(session.doc)[0]).toMatchObject({ y: 100, height: 250 });
  });

  it("redraws a band only when the lane or the culled area changes", async () => {
    const session = createSession();
    addLane(session.doc, { name: "Customer", y: 0 });
    const other = addSticky(session.doc, { text: "Paid", x: 0, y: 0 });
    await renderBoard(session);
    const band = find(lane(), "lane-band");
    const clears = band.clears;
    act(() => {
      session.doc.getMap<import("yjs").Map<unknown>>("stickies").get(other.id)!.set("text", "Shipped");
    });
    expect(band.clears).toBe(clears);
  });
});

describe("REQ-005 AC-3 and AC-6: frames", () => {
  it("a title drag moves the frame and what lies inside it as one undo step", async () => {
    const session = createSession();
    addFrame(session.doc, { name: "Checkout", x: 0, y: 0, width: 600, height: 400 });
    const inside = addSticky(session.doc, { text: "Inside", x: 100, y: 100 });
    const outside = addSticky(session.doc, { text: "Outside", x: 900, y: 100 });
    await renderBoard(session);
    expect(find(frame(), "frame-title").children.find((child) => child.text !== undefined)?.text).toBe("Checkout");
    drag(find(frame(), "frame-title"), { x: 10, y: -10 }, { x: 60, y: 30 });
    expect(listFrames(session.doc)[0]).toMatchObject({ x: 50, y: 40 });
    expect(getSticky(session.doc, inside.id)).toMatchObject({ x: 150, y: 140 });
    expect(getSticky(session.doc, outside.id)).toMatchObject({ x: 900, y: 100 });
    undoKey();
    expect(listFrames(session.doc)[0]).toMatchObject({ x: 0, y: 0 });
    expect(getSticky(session.doc, inside.id)).toMatchObject({ x: 100, y: 100 });
  });

  it("a handle drag resizes the frame", async () => {
    const session = createSession();
    addFrame(session.doc, { name: "Checkout", x: 0, y: 0, width: 600, height: 400 });
    await renderBoard(session);
    drag(find(frame(), "frame-handle"), { x: 600, y: 400 }, { x: 700, y: 450 });
    expect(listFrames(session.doc)[0]).toMatchObject({ width: 700, height: 450 });
  });

  it("a marquee selects a frame it holds whole, and a group drag carries the frame, its contents, and the rest", async () => {
    const session = createSession();
    addFrame(session.doc, { name: "Checkout", x: 0, y: 0, width: 400, height: 300 });
    const inside = addSticky(session.doc, { text: "Inside", x: 50, y: 50 });
    const beside = addSticky(session.doc, { text: "Beside", x: 500, y: 50 });
    await renderBoard(session);
    drag(kit.app().stage, { x: -20, y: -40 }, { x: 700, y: 360 });
    const body = find(frame(), "frame-body");
    expect(body.strokes?.at(-1)?.color).toBe(SELECTED_EDGE_COLOUR);
    drag(kit.node(1), { x: 510, y: 60 }, { x: 530, y: 90 });
    expect(listFrames(session.doc)[0]).toMatchObject({ x: 20, y: 30 });
    expect(getSticky(session.doc, inside.id)).toMatchObject({ x: 70, y: 80 });
    expect(getSticky(session.doc, beside.id)).toMatchObject({ x: 520, y: 80 });
  });

  it("Delete removes a selected frame, and Ctrl+Z brings it back", async () => {
    const session = createSession();
    addFrame(session.doc, { name: "Checkout", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(find(frame(), "frame-title"), kit.screenOf(10, -10));
    kit.release(kit.screenOf(10, -10));
    fireEvent.keyDown(screen.getByRole("region", { name: "Canvas view" }), { key: "Delete" });
    expect(listFrames(session.doc)).toEqual([]);
    undoKey();
    expect(listFrames(session.doc)).toHaveLength(1);
  });
});

describe("REQ-005 AC-5: the Structure panel", () => {
  it("lists lanes and frames, renames one, centres on one, and deletes one", async () => {
    const session = createSession();
    addLane(session.doc, { name: "Customer", y: 2000 });
    addFrame(session.doc, { name: "Checkout", x: 0, y: 0 });
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Structure" }));
    const lanes = screen.getByRole("list", { name: "Lanes" });
    expect(within(lanes).getByText("Customer")).toBeTruthy();
    fireEvent.click(within(lanes).getByRole("button", { name: "Rename lane Customer" }));
    const field = screen.getByRole("textbox", { name: "Lane name" });
    fireEvent.change(field, { target: { value: "Buyer" } });
    fireEvent.submit(field);
    expect(listLanes(session.doc)[0]?.name).toBe("Buyer");
    const before = kit.layer().y;
    fireEvent.click(within(lanes).getByRole("button", { name: "Go to lane Buyer" }));
    expect(kit.layer().y).not.toBe(before);
    const frames = screen.getByRole("list", { name: "Frames" });
    fireEvent.click(within(frames).getByRole("button", { name: "Delete frame Checkout" }));
    expect(listFrames(session.doc)).toEqual([]);
  });
});
