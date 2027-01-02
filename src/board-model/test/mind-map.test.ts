import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  StickyInputError,
  addItem,
  checkItemFields,
  deleteItems,
  getItem,
  itemsOf,
  layoutMindMap,
  listItems,
  mindMapMembers,
  mindMapRoot,
  parseItemInput,
  topicSize,
  updateItem,
  type Item,
} from "../src/index";

function overlaps(a: Item, b: Item): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function noOverlap(items: readonly Item[]): boolean {
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (overlaps(items[i]!, items[j]!)) return false;
  return true;
}

describe("0000242 REQ-003 topic items (ADR-0248)", () => {
  it("adds a root sized from its text", () => {
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Launch", x: 100, y: 200 });
    expect(root).toMatchObject({ type: "topic", x: 100, y: 200, ...topicSize("Launch", true) });
    expect(root.parent).toBeUndefined();
  });

  it("lays children out to the right and then the left, with no overlap, in one step", () => {
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Launch", x: 0, y: 0 });
    let updates = 0;
    doc.on("update", () => updates++);
    const a = addItem(doc, { type: "topic", text: "Marketing", parent: root.id, x: 0, y: 0 });
    expect(updates).toBe(1);
    const b = addItem(doc, { type: "topic", text: "Sales", parent: root.id, x: 0, y: 0 });
    addItem(doc, { type: "topic", text: "Press", parent: a.id, x: 0, y: 0 });
    addItem(doc, { type: "topic", text: "Ads", parent: a.id, x: 0, y: 0 });
    const items = listItems(doc);
    const byId = new Map(items.map((item) => [item.id, item]));
    const first = byId.get(a.id)!;
    const second = byId.get(b.id)!;
    expect(first.side).toBe("right");
    expect(second.side).toBe("left");
    expect(first.x).toBeGreaterThan(root.x + root.width);
    expect(second.x + second.width).toBeLessThan(root.x);
    expect(getItem(doc, root.id)).toMatchObject({ x: 0, y: 0 });
    expect(noOverlap(items)).toBe(true);
  });

  it("lays the map out again when a topic's text grows", () => {
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const a = addItem(doc, { type: "topic", text: "A", parent: root.id, side: "right", x: 0, y: 0 });
    addItem(doc, { type: "topic", text: "B", parent: root.id, side: "right", x: 0, y: 0 });
    updateItem(doc, a.id, { text: "A much longer topic text that wraps over more than one line of the topic box" });
    const grown = getItem(doc, a.id)!;
    expect(grown.height).toBeGreaterThan(topicSize("A", false).height);
    expect(noOverlap(listItems(doc))).toBe(true);
  });

  it("moves the whole map with its root", () => {
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const a = addItem(doc, { type: "topic", text: "A", parent: root.id, x: 0, y: 0 });
    const before = getItem(doc, a.id)!;
    updateItem(doc, root.id, { x: 500, y: 300 });
    expect(getItem(doc, a.id)).toMatchObject({ x: before.x + 500, y: before.y + 300 });
  });

  it("deletes a branch with its topic and closes the gap", () => {
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const a = addItem(doc, { type: "topic", text: "A", parent: root.id, side: "right", x: 0, y: 0 });
    const child = addItem(doc, { type: "topic", text: "A1", parent: a.id, x: 0, y: 0 });
    const b = addItem(doc, { type: "topic", text: "B", parent: root.id, side: "right", x: 0, y: 0 });
    expect(deleteItems(doc, [a.id])).toBe(2);
    expect(getItem(doc, child.id)).toBeUndefined();
    const alone = getItem(doc, b.id)!;
    expect(Math.abs(alone.y + alone.height / 2 - (root.y + root.height / 2))).toBeLessThanOrEqual(1);
  });

  it("finds the root and the members, and treats a loop or a missing parent as a root", () => {
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const a = addItem(doc, { type: "topic", text: "A", parent: root.id, x: 0, y: 0 });
    const items = listItems(doc);
    expect(mindMapRoot(items, a.id)).toBe(root.id);
    expect(mindMapMembers(items, root.id).sort()).toEqual([root.id, a.id].sort());
    const orphan: Item = { ...items[1]!, id: "99999999-2222-4333-8444-555555555555", parent: "88888888-2222-4333-8444-555555555555" };
    expect(mindMapRoot([...items, orphan], orphan.id)).toBe(orphan.id);
    const loopA: Item = { ...orphan, id: "aaaaaaaa-2222-4333-8444-555555555555", parent: "bbbbbbbb-2222-4333-8444-555555555555" };
    const loopB: Item = { ...orphan, id: "bbbbbbbb-2222-4333-8444-555555555555", parent: "aaaaaaaa-2222-4333-8444-555555555555" };
    expect(() => layoutMindMap([loopA, loopB], loopA.id)).not.toThrow();
  });

  it("the update check refuses a parent that is not a UUID and a bad side", () => {
    const doc = new Y.Doc();
    const topic = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const entry = itemsOf(doc).get(topic.id)!;
    entry.set("parent", "not-a-uuid");
    expect(checkItemFields(topic.id, entry)).toMatch(/parent/);
    entry.delete("parent");
    entry.set("side", "up");
    expect(checkItemFields(topic.id, entry)).toMatch(/side/);
    entry.delete("side");
    expect(checkItemFields(topic.id, entry)).toBeNull();
    expect(() => parseItemInput({ type: "topic", parent: "x", x: 0, y: 0 })).toThrow(StickyInputError);
    expect(() => parseItemInput({ type: "shape", shape: "circle", parent: topic.id, x: 0, y: 0 })).toThrow(StickyInputError);
    expect(parseItemInput({ type: "topic", text: "Child", parent: topic.id })).toMatchObject({ x: 0, y: 0 });
  });

  it("lays out a 200-topic map in under 5 milliseconds on average", () => {
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const parents = [root.id];
    for (let index = 0; index < 199; index++) {
      const parent = parents[Math.floor(index / 4)]!;
      parents.push(addItem(doc, { type: "topic", text: `Topic ${index}`, parent, x: 0, y: 0 }).id);
    }
    const items = listItems(doc);
    expect(noOverlap(items)).toBe(true);
    const start = performance.now();
    for (let run = 0; run < 20; run++) layoutMindMap(items, root.id);
    expect((performance.now() - start) / 20).toBeLessThan(5);
  });
});

describe("0000242 REQ-003 topics in the board image (ADR-0248)", () => {
  it("draws each topic and a branch to its parent, and fits a picture to chosen items", async () => {
    const { renderBoardSvg, approximateMeasure } = await import("../src/image/index");
    const doc = new Y.Doc();
    const root = addItem(doc, { type: "topic", text: "Root", x: 0, y: 0 });
    const child = addItem(doc, { type: "topic", text: "Child", parent: root.id, x: 0, y: 0 });
    addItem(doc, { type: "shape", shape: "circle", x: 5000, y: 5000 });
    const measures = { plain: approximateMeasure, bold: approximateMeasure };
    const input = { stickies: [], items: listItems(doc) };
    const { svg } = renderBoardSvg(input, { measures });
    expect(svg.match(/data-item="topic"/g)).toHaveLength(2);
    expect(svg).toContain('class="branch"');
    const fitted = renderBoardSvg(input, { measures, area: { kind: "stickies", ids: [root.id, child.id] } });
    expect(fitted.area.width).toBeLessThan(1000);
    expect(fitted.svg).not.toContain('data-item="shape"');
  });
});
