import * as Y from "yjs";
import { itemsOf, listItems, type Item } from "./items";

/**
 * Mind maps (ADR-0248): a tree of `topic` items. Every topic but the root names its `parent`, and a
 * first-level topic names its `side`. The writer lays the whole map out in the transaction that
 * changes it, so the places live in the document and every reader draws the same map.
 */

export const TOPIC_SIDES = ["left", "right"] as const;
export type TopicSide = (typeof TOPIC_SIDES)[number];

export function isTopicSide(value: unknown): value is TopicSide {
  return value === "left" || value === "right";
}

/** The gap between a topic and its children, and between two siblings, in canvas pixels. */
export const TOPIC_GAP_X = 64;
export const TOPIC_GAP_Y = 16;
/** The text size of a root topic and of every other topic. */
export const ROOT_TOPIC_FONT_SIZE = 20;
export const TOPIC_FONT_SIZE = 16;
/** The room between a topic's edge and its text. */
export const TOPIC_PADDING = { x: 16, y: 10 };
/** The narrowest and widest topic. A longer text wraps. */
export const MIN_TOPIC_WIDTH = 80;
export const MAX_TOPIC_WIDTH = 320;
/** The line height of topic text, as a share of its font size. */
export const TOPIC_LINE_HEIGHT = 1.3;
/** The width of an average character, as a share of the font size. The page wraps at the same width. */
const CHAR_WIDTH = 0.56;

/** The font size of a topic: larger for a root, which names no parent. */
export function topicFontSize(root: boolean): number {
  return root ? ROOT_TOPIC_FONT_SIZE : TOPIC_FONT_SIZE;
}

/**
 * The size of a topic from its text (ADR-0248). It estimates the width of each line from an average
 * character, so the server and every page agree without measuring a font.
 */
export function topicSize(text: string, root: boolean): { width: number; height: number } {
  const fontSize = topicFontSize(root);
  const charWidth = fontSize * CHAR_WIDTH;
  const room = MAX_TOPIC_WIDTH - TOPIC_PADDING.x * 2;
  const perLine = Math.max(1, Math.floor(room / charWidth));
  let lines = 0;
  let widest = 0;
  for (const line of text.split("\n")) {
    const count = [...line].length;
    lines += Math.max(1, Math.ceil(count / perLine));
    widest = Math.max(widest, Math.min(count, perLine));
  }
  const width = Math.min(MAX_TOPIC_WIDTH, Math.max(MIN_TOPIC_WIDTH, Math.ceil(widest * charWidth) + TOPIC_PADDING.x * 2));
  const height = lines * Math.round(fontSize * TOPIC_LINE_HEIGHT) + TOPIC_PADDING.y * 2;
  return { width, height };
}

type Tree = {
  byId: Map<string, Item>;
  rootOf(id: string): string;
  children(id: string): Item[];
};

const byCreation = (a: Item, b: Item) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/**
 * Builds the topic tree of a list of items. A topic whose parent names no topic is a root of its own.
 * In a loop the topic with the lowest id is the root, so every reader picks the same one.
 */
function treeOf(items: readonly Item[]): Tree {
  const byId = new Map<string, Item>();
  for (const item of items) if (item.type === "topic") byId.set(item.id, item);
  const roots = new Map<string, string>();
  const rootOf = (id: string): string => {
    const known = roots.get(id);
    if (known !== undefined) return known;
    const path: string[] = [];
    const onPath = new Set<string>();
    let current = id;
    let root: string;
    for (;;) {
      const cached = roots.get(current);
      if (cached !== undefined) {
        root = cached;
        break;
      }
      path.push(current);
      onPath.add(current);
      const parent = byId.get(current)?.parent;
      if (parent === undefined || !byId.has(parent)) {
        root = current;
        break;
      }
      if (onPath.has(parent)) {
        const loop = path.slice(path.indexOf(parent));
        root = loop.reduce((lowest, member) => (member < lowest ? member : lowest));
        break;
      }
      current = parent;
    }
    for (const member of path) roots.set(member, root);
    return root;
  };
  const children = new Map<string, Item[]>();
  for (const topic of [...byId.values()].sort(byCreation)) {
    const parent = topic.parent;
    if (parent === undefined || !byId.has(parent) || rootOf(topic.id) === topic.id) continue;
    const list = children.get(parent);
    if (list) list.push(topic);
    else children.set(parent, [topic]);
  }
  return { byId, rootOf, children: (id) => children.get(id) ?? [] };
}

/** The id of the root of the map that holds a topic, or the id itself for any other item. */
export function mindMapRoot(items: readonly Item[], id: string): string {
  const tree = treeOf(items);
  return tree.byId.has(id) ? tree.rootOf(id) : id;
}

/** The ids of every topic of the map under a root, the root first. */
export function mindMapMembers(items: readonly Item[], rootId: string): string[] {
  const tree = treeOf(items);
  if (!tree.byId.has(rootId)) return [];
  const out: string[] = [];
  const stack = [rootId];
  const seen = new Set<string>();
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    for (const child of tree.children(id)) stack.push(child.id);
  }
  return out;
}

export type TopicPlace = { x: number; y: number; width: number; height: number };

/**
 * Lays out the map under a root as a tidy tree (ADR-0248). The root keeps its place. Children stack
 * top to bottom in creation order, each branch takes the height of its subtree, and a parent centres
 * on its children. A first-level topic without a side goes right.
 */
export function layoutMindMap(items: readonly Item[], rootId: string): Map<string, TopicPlace> {
  return layoutTree(treeOf(items), rootId);
}

function layoutTree(tree: Tree, rootId: string): Map<string, TopicPlace> {
  const out = new Map<string, TopicPlace>();
  const root = tree.byId.get(rootId);
  if (!root) return out;
  const sizes = new Map<string, { width: number; height: number }>();
  const sizeOf = (topic: Item) => {
    let size = sizes.get(topic.id);
    if (!size) {
      size = topicSize(topic.text ?? "", topic.parent === undefined);
      sizes.set(topic.id, size);
    }
    return size;
  };
  const heights = new Map<string, number>();
  // The children lists hold no loop, since a loop's root leaves its parent's list.
  const heightOf = (topic: Item): number => {
    const held = heights.get(topic.id);
    if (held !== undefined) return held;
    const kids = tree.children(topic.id);
    const block = kids.reduce((sum, child) => sum + heightOf(child), 0) + TOPIC_GAP_Y * Math.max(0, kids.length - 1);
    const height = Math.max(sizeOf(topic).height, block);
    heights.set(topic.id, height);
    return height;
  };
  const placed = new Set<string>([rootId]);
  const place = (list: readonly Item[], side: TopicSide, edge: number, centre: number) => {
    const kids = list.filter((child) => !placed.has(child.id));
    const total = kids.reduce((sum, child) => sum + heightOf(child), 0) + TOPIC_GAP_Y * Math.max(0, kids.length - 1);
    let top = centre - total / 2;
    for (const child of kids) {
      placed.add(child.id);
      const size = sizeOf(child);
      const branch = heightOf(child);
      const middle = top + branch / 2;
      const x = side === "right" ? edge + TOPIC_GAP_X : edge - TOPIC_GAP_X - size.width;
      out.set(child.id, { x: Math.round(x), y: Math.round(middle - size.height / 2), ...size });
      place(tree.children(child.id), side, side === "right" ? x + size.width : x, middle);
      top += branch + TOPIC_GAP_Y;
    }
  };
  const rootSize = sizeOf(root);
  out.set(rootId, { x: root.x, y: root.y, ...rootSize });
  const centre = root.y + rootSize.height / 2;
  const first = tree.children(rootId);
  place(first.filter((child) => child.side !== "left"), "right", root.x + rootSize.width, centre);
  place(first.filter((child) => child.side === "left"), "left", root.x, centre);
  return out;
}

/**
 * Lays out the maps that hold the given topics, inside the caller's transaction. A first-level topic
 * with no side first takes the side with fewer first-level topics, right on a tie.
 */
export function relayoutAfter(doc: Y.Doc, ids: readonly string[]): void {
  const root = itemsOf(doc);
  let tree = treeOf(listItems(doc));
  const roots = new Set<string>();
  for (const id of ids) if (tree.byId.has(id)) roots.add(tree.rootOf(id));
  let sided = false;
  for (const rootId of roots) {
    const first = tree.children(rootId);
    let right = first.filter((child) => child.side === "right").length;
    let left = first.filter((child) => child.side === "left").length;
    for (const child of first) {
      if (child.side !== undefined) continue;
      const side: TopicSide = left < right ? "left" : "right";
      if (side === "left") left++;
      else right++;
      root.get(child.id)?.set("side", side);
      sided = true;
    }
  }
  if (sided) tree = treeOf(listItems(doc));
  for (const rootId of roots) {
    for (const [id, place] of layoutTree(tree, rootId)) {
      const entry = root.get(id);
      if (!(entry instanceof Y.Map)) continue;
      for (const field of ["x", "y", "width", "height"] as const) {
        if (entry.get(field) !== place[field]) entry.set(field, place[field]);
      }
    }
  }
}

/**
 * The items a delete takes (ADR-0248): the chosen ones and every topic below a chosen topic. Also
 * gives the parents left behind, whose maps lay out again.
 */
export function topicBranch(items: readonly Item[], chosen: readonly string[]): { gone: string[]; parents: string[] } {
  const tree = treeOf(items);
  const gone = new Set<string>();
  const stack = [...chosen];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (gone.has(id)) continue;
    gone.add(id);
    for (const child of tree.children(id)) stack.push(child.id);
  }
  const parents = new Set<string>();
  for (const id of chosen) {
    const parent = tree.byId.get(id)?.parent;
    if (parent !== undefined && tree.byId.has(parent) && !gone.has(parent)) parents.add(parent);
  }
  return { gone: [...gone], parents: [...parents] };
}

/** The colour, width, and alpha of a branch line, on the page and in the image. */
export const BRANCH_LOOK = { color: "#57606a", width: 2, alpha: 0.9 };
/** The corner radius of a topic box, and the edge of a non-root topic. */
export const TOPIC_RADIUS = 10;
export const TOPIC_EDGE = { color: "#1f2328", width: 1.5, alpha: 0.6 };

/**
 * The curve of a branch from a parent box to a child box (ADR-0248): a cubic from the parent's
 * facing edge to the child's near edge, with both handles level, so the line leaves and lands flat.
 */
export function branchCurve(parent: TopicPlace, child: TopicPlace): { from: [number, number]; c1: [number, number]; c2: [number, number]; to: [number, number] } {
  const right = child.x + child.width / 2 >= parent.x + parent.width / 2;
  const from: [number, number] = [right ? parent.x + parent.width : parent.x, parent.y + parent.height / 2];
  const to: [number, number] = [right ? child.x : child.x + child.width, child.y + child.height / 2];
  const bend = (to[0] - from[0]) / 2;
  return { from, c1: [from[0] + bend, from[1]], c2: [to[0] - bend, to[1]], to };
}
