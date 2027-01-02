// 0000237 to 0000240 (ADR-0243 to ADR-0246): the connector tool, connector selection and toolbar,
// item snapping, and the Arrange menu, on the item controller with a fake scene link.
import {
  CONNECTORS_ROOT,
  ITEMS_ROOT,
  addConnector,
  addItem,
  addSticky,
  getItem,
  listConnectors,
  listItems,
  type Item,
} from "@event-storming/board-model";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { ItemToolbar } from "../src/ItemToolbar";
import { SelectionBar } from "../src/SelectionBar";
import { createItemController, type ItemSceneLink } from "../src/itemTools";
import { createDragHandler } from "../src/dragHandler";

afterEach(cleanup);

function setup() {
  const doc = new Y.Doc();
  const origin = { source: "test" };
  const undo = new Y.UndoManager([doc.getMap(ITEMS_ROOT), doc.getMap(CONNECTORS_ROOT)], { trackedOrigins: new Set([origin]), captureTimeout: 0 });
  const steps: string[] = [];
  let saved: boolean | null = null;
  const controller = createItemController({
    doc,
    items: () => listItems(doc),
    step: (name, _ids, write) => {
      steps.push(name);
      doc.transact(write, origin);
    },
    canEdit: () => true,
    loadSnapGrid: () => false,
    saveSnapGrid: (on) => (saved = on),
  });
  const live: Array<string | null> = [];
  const snaps: Array<{ ids: readonly string[]; free: boolean }> = [];
  const inside = (item: Item, p: { x: number; y: number }) => p.x >= item.x && p.x <= item.x + item.width && p.y >= item.y && p.y <= item.y + item.height;
  let line: string | null = null;
  const link: ItemSceneLink = {
    scale: () => 1,
    touchActive: () => false,
    endAt: (p) => [...listItems(doc)].reverse().find((item) => inside(item, p))?.id ?? null,
    stickyAt: () => false,
    connectorAt: () => line,
    liveConnector: (from) => live.push(from),
    snapMove: (ids, offset, free) => {
      snaps.push({ ids, free });
      return free ? offset : { dx: Math.round(offset.dx / 50) * 50, dy: Math.round(offset.dy / 50) * 50 };
    },
    endSnap: () => undefined,
  };
  controller.attach(link);
  return { doc, undo, steps, controller, live, snaps, setLine: (id: string | null) => (line = id), saved: () => saved };
}

const press = (x: number, y: number, extra: { shift?: boolean; alt?: boolean } = {}) => ({ x, y, button: 0, shift: false, pointerType: "mouse", ...extra });

describe("0000237 REQ-003 AC-1: drag to connect", () => {
  it("joins a shape to a plain sticky in the chosen style, as one step, and selects the connector", () => {
    const { doc, controller, steps, live } = setup();
    const shape = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    const note = addItem(doc, { type: "sticky", x: 400, y: 0 });
    controller.setTool("connector");
    controller.setConnectorStyle("curved");
    expect(controller.down(press(50, 50))).toBe(true);
    controller.move([{ x: 300, y: 60 }]);
    controller.up({ x: 450, y: 60 });
    const [connector] = listConnectors(doc);
    expect(connector).toMatchObject({ from: shape.id, to: note.id, style: "curved", arrow: "end" });
    expect(steps).toEqual(["connect"]);
    expect(controller.getState()).toMatchObject({ tool: "select", connector: connector!.id });
    expect(live).toEqual([shape.id, shape.id, null]);
  });

  it("writes nothing for a release on empty board or on the start", () => {
    const { doc, controller } = setup();
    addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    controller.setTool("connector");
    controller.down(press(50, 50));
    controller.up({ x: 900, y: 900 });
    controller.down(press(50, 50));
    controller.up({ x: 60, y: 60 });
    expect(listConnectors(doc)).toEqual([]);
  });
});

describe("0000237 REQ-003 AC-2 and AC-3: select, style, label, delete, and undo", () => {
  it("selects a connector on its line, restyles it, labels it, and deletes it with undo", () => {
    const { doc, controller, undo, setLine } = setup();
    const a = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    const b = addItem(doc, { type: "shape", shape: "rectangle", x: 400, y: 0 });
    const id = addConnector(doc, { from: a.id, to: b.id }).id;
    setLine(id);
    expect(controller.down(press(250, 60))).toBe(true);
    controller.up({ x: 250, y: 60 });
    expect(controller.getState().connector).toBe(id);
    controller.setConnectorStyle("elbow");
    controller.setConnectorArrow("both");
    controller.setConnectorLabel("  pays ");
    expect(listConnectors(doc)[0]).toMatchObject({ style: "elbow", arrow: "both", label: "pays" });
    expect(controller.key("Delete")).toBe(true);
    expect(listConnectors(doc)).toEqual([]);
    expect(controller.getState().connector).toBeNull();
    undo.undo();
    expect(listConnectors(doc)).toHaveLength(1);
  });

  it("shows the connector bar with the label field and the styles", () => {
    const { doc, controller } = setup();
    const a = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    const b = addSticky(doc, { text: "B", x: 400, y: 0 });
    const connector = addConnector(doc, { from: a.id, to: b.id, label: "then" });
    controller.selectConnector(connector.id);
    render(<ItemToolbar controller={controller} items={listItems(doc)} connectors={listConnectors(doc)} />);
    expect(screen.getByRole("toolbar", { name: "Connector style" })).toBeTruthy();
    const field = screen.getByRole("textbox", { name: "Connector label" }) as HTMLInputElement;
    expect(field.value).toBe("then");
    fireEvent.change(field, { target: { value: "and then" } });
    fireEvent.keyDown(field, { key: "Enter" });
    expect(listConnectors(doc)[0]!.label).toBe("and then");
    fireEvent.click(screen.getByRole("button", { name: /Curved/ }));
    expect(listConnectors(doc)[0]!.style).toBe("curved");
  });
});

describe("0000239 REQ-004: item drags snap, and Alt skips the snap", () => {
  it("passes each move through the scene's snap and writes the snapped place", () => {
    const { doc, controller, snaps } = setup();
    const item = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    controller.down(press(10, 10));
    controller.move([{ x: 63, y: 12 }]);
    controller.up({ x: 63, y: 12 });
    expect(getItem(doc, item.id)).toMatchObject({ x: 50, y: 0 });
    expect(snaps.at(-1)).toEqual({ ids: [item.id], free: false });
  });

  it("writes the pointer's place with Alt held", () => {
    const { doc, controller } = setup();
    const item = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    controller.down(press(10, 10, { alt: true }));
    controller.move([{ x: 63, y: 12 }], true);
    controller.up({ x: 63, y: 12 });
    expect(getItem(doc, item.id)).toMatchObject({ x: 53, y: 2 });
  });

  it("keeps the grid choice through the page", () => {
    const { controller, saved } = setup();
    controller.setSnapGrid(true);
    expect(controller.getState().snapGrid).toBe(true);
    expect(saved()).toBe(true);
  });

  it("snaps a sticky drag through the drag handler's snap", () => {
    const writes: Array<{ id: string; x: number; y: number }> = [];
    const drag = createDragHandler((id, position) => writes.push({ id, ...position }));
    drag.setSnap((_ids, offset, free) => (free ? offset : { x: Math.round(offset.x / 50) * 50, y: offset.y }));
    drag.start("s1", { x: 0, y: 0 }, { x: 5, y: 5 });
    expect(drag.positions({ x: 68, y: 9 })).toEqual([{ id: "s1", x: 50, y: 4 }]);
    expect(drag.positions({ x: 68, y: 9 }, true)).toEqual([{ id: "s1", x: 63, y: 4 }]);
    drag.end({ x: 68, y: 9 });
    expect(writes).toEqual([{ id: "s1", x: 50, y: 4 }]);
  });
});

describe("0000240 REQ-005: the Arrange menu", () => {
  it("aligns the selected items left as one step, and undo puts them back", () => {
    const { doc, controller, steps, undo } = setup();
    const ids = [100, 160, 240].map((x, i) => addItem(doc, { type: "shape", shape: "rectangle", x, y: i * 200 }).id);
    controller.select(ids);
    render(<ItemToolbar controller={controller} items={listItems(doc)} />);
    fireEvent.change(screen.getByRole("combobox", { name: "Arrange" }), { target: { value: "align-left" } });
    expect(ids.map((id) => getItem(doc, id)!.x)).toEqual([100, 100, 100]);
    expect(steps).toEqual(["arrange"]);
    undo.undo();
    expect(ids.map((id) => getItem(doc, id)!.x)).toEqual([100, 160, 240]);
  });

  it("offers distribute only for three or more stickies in the selection bar", () => {
    const picks: string[] = [];
    const sticky = (id: string) => ({ id, kind: "domain-event" as const, text: id, x: 0, y: 0, createdAt: 1 });
    render(
      <SelectionBar
        stickies={[sticky("a"), sticky("b")]}
        formatKinds={["domain-event"]}
        onKind={() => undefined}
        onDuplicate={() => undefined}
        onDelete={() => undefined}
        onClear={() => undefined}
        onArrange={(action) => picks.push(action)}
      />,
    );
    const menu = screen.getByRole("combobox", { name: "Arrange" });
    expect((screen.getByRole("option", { name: "Distribute horizontally" }) as HTMLOptionElement).disabled).toBe(true);
    fireEvent.change(menu, { target: { value: "tidy" } });
    expect(picks).toEqual(["tidy"]);
  });
});
