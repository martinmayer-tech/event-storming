// 0000242 REQ-003 (ADR-0248): the mind map tool, Tab and Enter, the toolbar actions, and a drag of a whole map.
import { ITEMS_ROOT, addItem, getItem, listItems, type Item } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { createItemController, NEW_TOPIC_TEXT, ROOT_TOPIC_TEXT, type ItemPreview } from "../src/itemTools";

function setup() {
  const doc = new Y.Doc();
  const origin = { source: "test" };
  const undo = new Y.UndoManager([doc.getMap(ITEMS_ROOT)], { trackedOrigins: new Set([origin]), captureTimeout: 0 });
  const steps: string[] = [];
  const previews: Item[][] = [];
  const view: ItemPreview = {
    preview: (items) => previews.push([...items]),
    endPreview: () => undefined,
    liveStroke: () => undefined,
    hide: () => undefined,
    showAll: () => undefined,
  };
  const controller = createItemController({
    doc,
    items: () => listItems(doc),
    step: (name, _ids, write) => {
      steps.push(name);
      doc.transact(write, origin);
    },
    canEdit: () => true,
  });
  controller.attach({ scale: () => 1, touchActive: () => false, view });
  return { doc, undo, steps, previews, controller };
}

const press = (x: number, y: number) => ({ x, y, button: 0, shift: false, pointerType: "mouse" });

function overlap(a: Item, b: Item): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

function noOverlap(items: readonly Item[]): void {
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) expect(overlap(items[i]!, items[j]!), `${items[i]!.text} and ${items[j]!.text}`).toBe(false);
}

describe("0000242 REQ-003 mind maps on the page", () => {
  it("the Mind map tool places a central topic on the press, selects it, and opens its text", () => {
    const { doc, controller, steps } = setup();
    controller.setTool("mindmap");
    controller.down(press(400, 300));
    controller.up({ x: 400, y: 300 });
    const [root] = listItems(doc);
    expect(root).toMatchObject({ type: "topic", text: ROOT_TOPIC_TEXT });
    expect(root!.parent).toBeUndefined();
    expect(Math.abs(root!.x + root!.width / 2 - 400)).toBeLessThan(120);
    expect(controller.getState()).toMatchObject({ tool: "select", editing: root!.id });
    expect(steps).toEqual(["add"]);
  });

  it("AC-1: Tab, Tab, and Enter add a child, a grandchild, and a second grandchild with no overlap", () => {
    const { doc, controller } = setup();
    const root = addItem(doc, { type: "topic", text: "Launch", x: 0, y: 0 });
    controller.select([root.id]);
    // Tab from a focused control moves focus, so only a key on the board grows the map.
    expect(controller.key("Tab", { onBoard: false })).toBe(false);
    expect(controller.key("Tab", { onBoard: true, shift: true })).toBe(false);
    expect(controller.key("Tab", { onBoard: true })).toBe(true);
    const child = controller.getState().editing!;
    expect(getItem(doc, child)).toMatchObject({ parent: root.id, text: NEW_TOPIC_TEXT });
    controller.commitText(child, "Marketing");
    controller.key("Tab", { onBoard: true });
    const grandchild = controller.getState().editing!;
    controller.commitText(grandchild, "Blog");
    controller.key("Enter", { onBoard: true });
    const second = controller.getState().editing!;
    controller.commitText(second, "Video");
    expect(getItem(doc, grandchild)?.parent).toBe(child);
    expect(getItem(doc, second)?.parent).toBe(child);
    noOverlap(listItems(doc));
    expect(getItem(doc, second)!.y).toBeGreaterThan(getItem(doc, grandchild)!.y);
  });

  it("AC-2: a child whose text grows to three lines pushes its sibling clear", () => {
    const { doc, controller } = setup();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const a = addItem(doc, { type: "topic", text: "A", parent: root.id, side: "right", x: 0, y: 0 });
    const b = addItem(doc, { type: "topic", text: "B", parent: root.id, side: "right", x: 0, y: 0 });
    controller.select([a.id]);
    controller.openEditor(a.id);
    controller.commitText(a.id, "A much longer line of text\nthat runs on\nto a third line");
    expect(getItem(doc, a.id)!.height).toBeGreaterThan(a.height);
    noOverlap([getItem(doc, a.id)!, getItem(doc, b.id)!]);
  });

  it("the toolbar actions add a child and a sibling, and Enter on the root adds a child", () => {
    const { doc, controller } = setup();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    controller.select([root.id]);
    controller.addTopic("sibling");
    const first = controller.getState().editing!;
    expect(getItem(doc, first)?.parent).toBe(root.id);
    controller.commitText(first, "One");
    controller.addTopic("sibling");
    const next = controller.getState().editing!;
    expect(getItem(doc, next)).toMatchObject({ parent: root.id, side: getItem(doc, first)!.side });
  });

  it("a drag of any topic moves the whole map as one step, writing the root only", () => {
    const { doc, controller, steps, previews, undo } = setup();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const child = addItem(doc, { type: "topic", text: "Child", parent: root.id, x: 0, y: 0 });
    const before = getItem(doc, child.id)!;
    const at = { x: before.x + 10, y: before.y + 10 };
    controller.down(press(at.x, at.y));
    controller.move([{ x: at.x + 100, y: at.y + 50 }]);
    expect(previews.at(-1)?.map((item) => item.id).sort()).toEqual([root.id, child.id].sort());
    controller.up({ x: at.x + 100, y: at.y + 50 });
    expect(getItem(doc, root.id)).toMatchObject({ x: 100, y: 50 });
    expect(getItem(doc, child.id)).toMatchObject({ x: before.x + 100, y: before.y + 50 });
    expect(steps).toEqual(["move"]);
    undo.undo();
    expect(getItem(doc, child.id)).toMatchObject({ x: before.x, y: before.y });
  });

  it("a topic shows no resize handle, so a press on its corner moves the map", () => {
    const { doc, controller, steps } = setup();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    controller.select([root.id]);
    controller.down(press(root.width - 1, root.height - 1));
    controller.move([{ x: root.width + 40, y: root.height + 40 }]);
    controller.up({ x: root.width + 40, y: root.height + 40 });
    expect(getItem(doc, root.id)).toMatchObject({ width: root.width, height: root.height, x: 41, y: 41 });
    expect(steps).toEqual(["move"]);
  });
});
