// 0000233 board items (ADR-0240, ADR-0241, ADR-0242): the item store, the draw tools, the item toolbar,
// the rail's Draw tools, and the page wiring on the PixiJS fake.
import { ITEMS_ROOT, addItem, getItem, listItems, updateItem, type Item } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { createItemStore } from "../src/itemStore";
import { createItemController, listenForItemTools, type ItemController, type ItemPreview } from "../src/itemTools";
import { createItemLayer } from "../src/itemLayer";
import { ItemToolbar } from "../src/ItemToolbar";
import { ItemEditor } from "../src/ItemEditor";
import { ToolRail } from "../src/ToolRail";
import { createSession, renderBoard, sceneKit } from "./sceneKit";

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
  vi.restoreAllMocks();
});

/** A controller on a fresh document, with an undo manager that tracks its steps. */
function setup(options: { canEdit?: boolean } = {}) {
  const doc = new Y.Doc();
  const origin = { source: "test" };
  const undo = new Y.UndoManager([doc.getMap(ITEMS_ROOT)], { trackedOrigins: new Set([origin]), captureTimeout: 0 });
  const steps: string[] = [];
  let clock = 1000;
  let touch = false;
  const hidden = new Set<string>();
  const previews: Item[][] = [];
  const view: ItemPreview = {
    preview: (items) => previews.push([...items]),
    endPreview: () => undefined,
    liveStroke: () => undefined,
    hide: (ids) => {
      for (const id of ids) hidden.add(id);
    },
    showAll: () => hidden.clear(),
  };
  const clearedStickies: number[] = [];
  const controller = createItemController({
    doc,
    items: () => listItems(doc),
    step: (name, _ids, write) => {
      steps.push(name);
      doc.transact(write, origin);
    },
    canEdit: () => options.canEdit ?? true,
    onSelectItems: () => clearedStickies.push(1),
    now: () => clock,
  });
  controller.attach({ scale: () => 1, touchActive: () => touch, view });
  return {
    doc,
    undo,
    steps,
    hidden,
    previews,
    clearedStickies,
    controller,
    tick: (ms: number) => (clock += ms),
    setTouch: (on: boolean) => (touch = on),
  };
}

const press = (x: number, y: number, extra: Partial<{ shift: boolean; button: number; pointerType: string }> = {}) => ({
  x,
  y,
  button: extra.button ?? 0,
  shift: extra.shift ?? false,
  pointerType: extra.pointerType ?? "mouse",
});

function drag(controller: ItemController, points: Array<[number, number]>): void {
  const [first, ...rest] = points;
  controller.down(press(first![0], first![1]));
  for (const [x, y] of rest) controller.move([{ x, y }]);
  const last = points.at(-1)!;
  controller.up({ x: last[0], y: last[1] });
}

describe("0000233 REQ-001 the item store", () => {
  it("keeps each unchanged item as the same object and sorts bottom to top", () => {
    const doc = new Y.Doc();
    const store = createItemStore(doc);
    const stop = store.subscribe(() => undefined);
    const a = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    const b = addItem(doc, { type: "sticky", x: 300, y: 0 });
    const first = store.get();
    expect(first.map((item) => item.id)).toEqual([a.id, b.id]);
    updateItem(doc, b.id, { text: "More demos" });
    const second = store.get();
    expect(second).not.toBe(first);
    expect(second[0]).toBe(first[0]);
    expect(second[1]?.text).toBe("More demos");
    // A new z moves the item to the top of the list.
    updateItem(doc, a.id, { z: 10 });
    expect(store.get().map((item) => item.id)).toEqual([b.id, a.id]);
    expect(store.get()[0]).toBe(second[1]);
    stop();
  });

  it("never creates the root while reading, and sees items that arrive later", () => {
    const doc = new Y.Doc();
    const store = createItemStore(doc);
    const stop = store.subscribe(() => undefined);
    expect(store.get()).toEqual([]);
    expect(doc.share.has(ITEMS_ROOT)).toBe(false);
    const other = new Y.Doc();
    addItem(other, { type: "text", text: "Went well", x: 5, y: 5 });
    Y.applyUpdate(doc, Y.encodeStateAsUpdate(other));
    expect(store.get().map((item) => item.text)).toEqual(["Went well"]);
    stop();
  });
});

describe("0000233 REQ-004 pen, highlighter, and eraser", () => {
  it("AC-1: a pen drag writes one stroke as one undo step, and the pen stays on", () => {
    const { doc, controller, steps, undo } = setup();
    controller.setTool("pen");
    drag(controller, [
      [0, 0],
      [10, 10],
      [20, 0],
    ]);
    const [stroke] = listItems(doc);
    expect(stroke).toMatchObject({ type: "stroke", tool: "pen", color: "black" });
    expect(steps).toEqual(["draw"]);
    expect(controller.getState().tool).toBe("pen");
    undo.undo();
    expect(listItems(doc)).toEqual([]);
  });

  it("the highlighter draws in the chosen colour", () => {
    const { doc, controller } = setup();
    controller.setTool("highlighter");
    controller.pickColour("yellow");
    drag(controller, [
      [0, 0],
      [40, 0],
    ]);
    expect(listItems(doc)[0]).toMatchObject({ tool: "highlighter", color: "yellow", thickness: 16 });
  });

  it("AC-3: a second finger ends the stroke and writes nothing", () => {
    const { doc, controller, setTouch } = setup();
    controller.setTool("pen");
    expect(controller.down(press(0, 0, { pointerType: "touch" }))).toBe(true);
    controller.move([{ x: 10, y: 10 }]);
    setTouch(true);
    // The second finger's press passes on to the pan.
    expect(controller.down(press(50, 50, { pointerType: "touch" }))).toBe(false);
    controller.move([{ x: 30, y: 30 }]);
    controller.up({ x: 30, y: 30 });
    expect(listItems(doc)).toEqual([]);
  });

  it("AC-2: the eraser deletes the strokes it touches as one step, hides them at once, and Undo brings them back", () => {
    const { doc, controller, steps, hidden, undo } = setup();
    controller.setTool("pen");
    drag(controller, [
      [0, 0],
      [100, 0],
    ]);
    drag(controller, [
      [0, 200],
      [100, 200],
    ]);
    const [top, bottom] = listItems(doc);
    controller.setTool("eraser");
    controller.down(press(50, -40));
    controller.move([{ x: 50, y: 40 }]);
    expect(hidden.has(top!.id)).toBe(true);
    controller.up({ x: 50, y: 40 });
    expect(listItems(doc).map((item) => item.id)).toEqual([bottom!.id]);
    expect(steps.at(-1)).toBe("erase");
    expect(controller.getState().tool).toBe("eraser");
    undo.undo();
    expect(listItems(doc)).toHaveLength(2);
  });

  it("the eraser leaves a locked stroke, and Escape returns to Select", () => {
    const { doc, controller } = setup();
    controller.setTool("pen");
    drag(controller, [
      [0, 0],
      [100, 0],
    ]);
    const [stroke] = listItems(doc);
    updateItem(doc, stroke!.id, { locked: true });
    controller.setTool("eraser");
    drag(controller, [
      [50, -40],
      [50, 40],
    ]);
    expect(listItems(doc)).toHaveLength(1);
    expect(controller.key("Escape")).toBe(true);
    expect(controller.getState().tool).toBe("select");
  });
});

describe("0000233 REQ-003 and REQ-005 placing shapes, text, and stickies", () => {
  it("AC-1: the shape tool places the chosen shape centred on the press, selects it, opens it, and returns to Select", () => {
    const { doc, controller, steps } = setup();
    controller.setTool("shape");
    controller.pickShape("diamond");
    expect(controller.down(press(100, 100))).toBe(true);
    controller.up({ x: 100, y: 100 });
    const [shape] = listItems(doc);
    expect(shape).toMatchObject({ type: "shape", shape: "diamond", x: 20, y: 40, width: 160, height: 120 });
    const state = controller.getState();
    expect(state.tool).toBe("select");
    expect([...state.selected]).toEqual([shape!.id]);
    expect(state.editing).toBe(shape!.id);
    expect(steps).toEqual(["add"]);
  });

  it("the text tool places free text at its top-left, and the sticky tool a pink square sticky", () => {
    const { doc, controller } = setup();
    controller.setTool("text");
    controller.down(press(10, 20));
    controller.up({ x: 10, y: 20 });
    expect(listItems(doc)[0]).toMatchObject({ type: "text", x: 10, y: 20 });
    controller.setTool("sticky");
    controller.pickColour("pink");
    controller.down(press(200, 200));
    controller.up({ x: 200, y: 200 });
    expect(listItems(doc)[1]).toMatchObject({ type: "sticky", color: "pink", x: 120, y: 120, width: 160, height: 160 });
  });

  it("AC-3: an empty free text goes when its editor commits", () => {
    const { doc, controller } = setup();
    controller.setTool("text");
    controller.down(press(10, 20));
    controller.up({ x: 10, y: 20 });
    const id = controller.getState().editing!;
    controller.commitText(id, "   ");
    expect(listItems(doc)).toEqual([]);
    expect(controller.getState().editing).toBeNull();
  });

  it("a commit writes the text, and a free text grows to fit its lines", () => {
    const { doc, controller, steps } = setup();
    controller.setTool("text");
    controller.down(press(0, 0));
    controller.up({ x: 0, y: 0 });
    const id = controller.getState().editing!;
    controller.commitText(id, "Went well\nShipped\nDemos");
    const text = getItem(doc, id)!;
    expect(text.text).toBe("Went well\nShipped\nDemos");
    expect(text.height).toBeGreaterThanOrEqual(Math.ceil(24 * 1.3 * 3));
    expect(steps.at(-1)).toBe("edit");
  });
});

describe("0000233 REQ-001 select, move, resize, and lock", () => {
  it("a press on an item selects it, and a drag moves the selection as one step on release", () => {
    const { doc, controller, steps, previews, clearedStickies } = setup();
    const item = addItem(doc, { type: "sticky", x: 0, y: 0 });
    expect(controller.down(press(50, 50))).toBe(true);
    expect([...controller.getState().selected]).toEqual([item.id]);
    expect(clearedStickies.length).toBeGreaterThan(0);
    controller.move([{ x: 80, y: 60 }]);
    expect(previews.at(-1)?.[0]).toMatchObject({ id: item.id, x: 30, y: 10 });
    expect(getItem(doc, item.id)).toMatchObject({ x: 0, y: 0 });
    controller.up({ x: 80, y: 60 });
    expect(getItem(doc, item.id)).toMatchObject({ x: 30, y: 10 });
    expect(steps).toEqual(["move"]);
  });

  it("Shift toggles an item, and a miss passes on and clears the selection", () => {
    const { doc, controller } = setup();
    const a = addItem(doc, { type: "sticky", x: 0, y: 0 });
    const b = addItem(doc, { type: "sticky", x: 300, y: 0 });
    controller.down(press(10, 10));
    controller.up({ x: 10, y: 10 });
    controller.down(press(310, 10, { shift: true }));
    controller.up({ x: 310, y: 10 });
    expect(new Set(controller.getState().selected)).toEqual(new Set([a.id, b.id]));
    expect(controller.down(press(1000, 1000))).toBe(false);
    expect(controller.getState().selected.size).toBe(0);
  });

  it("a drag of the corner handle resizes one item to at least 20 pixels a side", () => {
    const { doc, controller, steps } = setup();
    const item = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0, width: 100, height: 100 });
    controller.select([item.id]);
    controller.down(press(100, 100));
    controller.move([{ x: 150, y: 120 }]);
    controller.up({ x: 150, y: 120 });
    expect(getItem(doc, item.id)).toMatchObject({ width: 150, height: 120 });
    controller.down(press(150, 120));
    controller.move([{ x: -50, y: -50 }]);
    controller.up({ x: -50, y: -50 });
    expect(getItem(doc, item.id)).toMatchObject({ width: 20, height: 20 });
    expect(steps).toEqual(["resize", "resize"]);
  });

  it("a second press within 350 ms opens the text of a shape", () => {
    const { doc, controller, tick } = setup();
    const item = addItem(doc, { type: "shape", shape: "circle", x: 0, y: 0 });
    controller.down(press(50, 50));
    controller.up({ x: 50, y: 50 });
    tick(200);
    controller.down(press(50, 50));
    controller.up({ x: 50, y: 50 });
    expect(controller.getState().editing).toBe(item.id);
  });

  it("AC-3: a locked item selects but never moves, resizes, opens, or deletes", () => {
    const { doc, controller, steps, tick } = setup();
    const item = addItem(doc, { type: "sticky", x: 0, y: 0 });
    updateItem(doc, item.id, { locked: true });
    drag(controller, [
      [50, 50],
      [150, 150],
    ]);
    expect(getItem(doc, item.id)).toMatchObject({ x: 0, y: 0 });
    expect([...controller.getState().selected]).toEqual([item.id]);
    controller.down(press(160, 160));
    controller.move([{ x: 300, y: 300 }]);
    controller.up({ x: 300, y: 300 });
    expect(getItem(doc, item.id)).toMatchObject({ width: 160, height: 160 });
    tick(100);
    controller.down(press(50, 50));
    controller.up({ x: 50, y: 50 });
    expect(controller.getState().editing).toBeNull();
    controller.key("Delete");
    expect(getItem(doc, item.id)).toBeDefined();
    expect(steps).toEqual([]);
  });

  it("Delete removes the selected unlocked items as one step", () => {
    const { doc, controller, steps, undo } = setup();
    const a = addItem(doc, { type: "sticky", x: 0, y: 0 });
    const b = addItem(doc, { type: "sticky", x: 300, y: 0 });
    controller.select([a.id, b.id]);
    expect(controller.key("Backspace")).toBe(true);
    expect(listItems(doc)).toEqual([]);
    expect(steps).toEqual(["delete"]);
    undo.undo();
    expect(listItems(doc)).toHaveLength(2);
  });

  it("a viewer gets no tools and no edits", () => {
    const { doc, controller } = setup({ canEdit: false });
    addItem(doc, { type: "sticky", x: 0, y: 0 });
    controller.setTool("pen");
    expect(controller.getState().tool).toBe("select");
    expect(controller.down(press(10, 10))).toBe(false);
    expect(controller.getState().selected.size).toBe(0);
  });
});

describe("0000233 the item layer", () => {
  it("draws one node per item, redraws only a changed item, and culls outside the view", () => {
    const doc = new Y.Doc();
    const layer = createItemLayer({ invalidate: () => undefined, selectedColour: "#2F5BD3" });
    const a = addItem(doc, { type: "shape", shape: "diamond", text: "Approve?", x: 0, y: 0 });
    const b = addItem(doc, { type: "stroke", points: [0, 0, 50, 50], x: 500, y: 0 });
    const area = { x: -100, y: -100, width: 2000, height: 1000 };
    layer.cull(area);
    layer.sync(listItems(doc));
    // The branch layer of the mind maps lies under the items (ADR-0248).
    expect(layer.container.children.filter((child) => child.label !== "item-live-stroke" && child.label !== "item-branches")).toHaveLength(2);
    const body = (id: string) => layer.nodes.get(id)!.body as unknown as { clears: number };
    const before = body(a.id).clears;
    const strokeBefore = body(b.id).clears;
    updateItem(doc, b.id, { color: "red" });
    layer.sync(listItems(doc).map((item) => (item.id === a.id ? layer.nodes.get(a.id)!.item : item)));
    expect(body(a.id).clears).toBe(before);
    expect(body(b.id).clears).toBe(strokeBefore + 1);
    layer.cull({ x: 5000, y: 5000, width: 100, height: 100 });
    expect(layer.nodes.get(a.id)!.node.visible).toBe(false);
  });
});

describe("0000233 the item toolbar", () => {
  it("offers 12 swatches and restyles the selection as one step", () => {
    const { doc, controller, steps } = setup();
    const item = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    act(() => controller.select([item.id]));
    render(<ItemToolbar controller={controller} items={listItems(doc)} />);
    const bar = screen.getByRole("toolbar", { name: "Item style" });
    const swatches = within(bar).getAllByRole("button", { pressed: false }).concat(within(bar).getAllByRole("button", { pressed: true }));
    expect(swatches.length).toBeGreaterThanOrEqual(12);
    expect(within(bar).getByRole("button", { name: "Blue" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(within(bar).getByRole("button", { name: "Green" }));
    fireEvent.click(within(bar).getByRole("button", { name: "Circle" }));
    expect(getItem(doc, item.id)).toMatchObject({ color: "green", shape: "circle" });
    expect(steps).toEqual(["restyle", "restyle"]);
    fireEvent.click(within(bar).getByRole("button", { name: "Lock" }));
    expect(getItem(doc, item.id)?.locked).toBe(true);
    expect(steps.at(-1)).toBe("lock");
  });

  it("shows the text sizes for the text tool and hides while nothing is on", () => {
    const { controller } = setup();
    const view = render(<ItemToolbar controller={controller} items={[]} />);
    expect(screen.queryByRole("toolbar", { name: "Item style" })).toBeNull();
    act(() => controller.setTool("text"));
    view.rerender(<ItemToolbar controller={controller} items={[]} />);
    const sizes = screen.getByRole("group", { name: "Text size" });
    expect(within(sizes).getAllByRole("button")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Diamond" })).toBeNull();
  });
});

describe("0000233 the item editor", () => {
  it("commits on Escape through the controller, with the text limit", () => {
    const { doc, controller } = setup();
    const item = addItem(doc, { type: "sticky", x: 0, y: 0 });
    act(() => controller.openEditor(item.id));
    render(<ItemEditor controller={controller} item={getItem(doc, item.id)!} view={{ x: 0, y: 0, scale: 1 }} origin={{ x: 0, y: 0 }} />);
    const field = screen.getByRole("textbox", { name: "Item text" });
    expect(field.getAttribute("maxlength")).toBe("2000");
    fireEvent.change(field, { target: { value: "More demos" } });
    fireEvent.keyDown(field, { key: "Escape" });
    expect(getItem(doc, item.id)?.text).toBe("More demos");
  });
});

describe("0000233 the rail's Draw tools", () => {
  it("lists the ten tools with the active one pressed", () => {
    const onPick = vi.fn();
    render(<ToolRail kinds={["domain-event"]} onAdd={() => undefined} drawTools={{ active: "pen", onPick }} />);
    const list = screen.getByRole("list", { name: "Draw tools" });
    const names = within(list)
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(names).toEqual(["Select", "Pen", "Highlighter", "Eraser", "Shape", "Text", "Sticky note", "Mind map", "Table", "Connector"]);
    expect(within(list).getByRole("button", { name: "Pen" }).getAttribute("aria-pressed")).toBe("true");
    expect(within(list).getByRole("button", { name: "Select" }).getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(within(list).getByRole("button", { name: "Eraser" }));
    expect(onPick).toHaveBeenCalledWith("eraser");
  });
});

describe("0000233 the page wiring", () => {
  function pointer(name: "pointerdown" | "pointermove" | "pointerup", at: { x: number; y: number }): void {
    act(() => {
      (kit.app() as unknown as { canvas: HTMLCanvasElement }).canvas.dispatchEvent(new PointerEvent(name, { bubbles: true, pointerId: 1, pointerType: "mouse", clientX: at.x, clientY: at.y, button: 0 }));
    });
  }

  it("a pen drag on the canvas writes one stroke, and the layer draws it", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Pen" }));
    expect(screen.getByRole("toolbar", { name: "Item style" })).toBeTruthy();
    const start = kit.screenOf(0, 0);
    pointer("pointerdown", start);
    pointer("pointermove", kit.screenOf(40, 20));
    pointer("pointerup", kit.screenOf(80, 0));
    const items = listItems(session.doc);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ type: "stroke", tool: "pen" });
    expect(kit.part("items").children.filter((child) => child.label === "item-stroke")).toHaveLength(1);
    // The pen stays on, and Ctrl+Z takes the stroke back as the page's own undo step.
    expect(screen.getByRole("button", { name: "Pen" }).getAttribute("aria-pressed")).toBe("true");
    act(() => {
      document.dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true }));
    });
    expect(listItems(session.doc)).toEqual([]);
  });

  it("AC-3: a second finger ends a pen stroke through the page listeners, and no stroke lands", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Pen" }));
    const canvas = (kit.app() as unknown as { canvas: HTMLCanvasElement }).canvas;
    const touch = (name: string, id: number, at: { x: number; y: number }) =>
      act(() => {
        canvas.dispatchEvent(new PointerEvent(name, { bubbles: true, pointerId: id, pointerType: "touch", clientX: at.x, clientY: at.y, button: 0 }));
      });
    touch("pointerdown", 1, kit.screenOf(0, 0));
    touch("pointermove", 1, kit.screenOf(30, 0));
    touch("pointerdown", 2, kit.screenOf(200, 0));
    touch("pointermove", 1, kit.screenOf(30, 40));
    touch("pointermove", 2, kit.screenOf(200, 40));
    touch("pointerup", 1, kit.screenOf(30, 40));
    touch("pointerup", 2, kit.screenOf(200, 40));
    expect(listItems(session.doc)).toEqual([]);
    // The pair panned the view 40 pixels down.
    expect(kit.layer().y).toBe(kit.screenOf(0, 40).y);
  });

  it("a click with the Shape tool places a shape and opens its text, which a blur writes", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Shape" }));
    fireEvent.click(within(screen.getByRole("toolbar", { name: "Item style" })).getByRole("button", { name: "Diamond" }));
    pointer("pointerdown", kit.screenOf(100, 100));
    pointer("pointerup", kit.screenOf(100, 100));
    const field = screen.getByRole("textbox", { name: "Item text" });
    fireEvent.change(field, { target: { value: "Approve?" } });
    fireEvent.blur(field);
    expect(listItems(session.doc)[0]).toMatchObject({ type: "shape", shape: "diamond", text: "Approve?" });
    expect(screen.getByRole("button", { name: "Select" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("a viewer gets no Draw tools", async () => {
    const session = createSession({ state: "granted", readOnly: true });
    await renderBoard(session);
    expect(screen.queryByRole("list", { name: "Draw tools" })).toBeNull();
  });
});

describe("0000235 REQ-004 the item listener counts fingers itself (ADR-0242)", () => {
  it("AC-3: a second finger cancels the stroke even when the touch listener runs after it", () => {
    const canvas = document.createElement("canvas");
    document.body.append(canvas);
    const calls: string[] = [];
    // A controller whose scene never reports two fingers, as when the scene's touch listener registers later.
    const controller = {
      down: () => (calls.push("down"), true),
      move: () => (calls.push("move"), true),
      up: () => (calls.push("up"), true),
      cancel: () => calls.push("cancel"),
      getState: () => ({ tool: "pen" }),
      hits: () => false,
      key: () => false,
    } as unknown as ItemController;
    const stop = listenForItemTools(canvas, controller, (x, y) => ({ x, y }));
    const touch = (name: string, id: number) =>
      canvas.dispatchEvent(new PointerEvent(name, { bubbles: true, pointerId: id, pointerType: "touch", clientX: 10, clientY: 10, button: 0 }));
    touch("pointerdown", 1);
    touch("pointerdown", 2);
    touch("pointermove", 1);
    touch("pointerup", 1);
    touch("pointerup", 2);
    expect(calls).toEqual(["down", "cancel"]);
    // Once every finger lifts, one finger draws again.
    touch("pointerdown", 3);
    expect(calls.at(-1)).toBe("down");
    stop();
    canvas.remove();
  });
});
