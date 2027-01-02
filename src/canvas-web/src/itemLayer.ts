/**
 * The board items on the scene (ADR-0240, ADR-0241, ADR-0242): shapes, strokes, free text, plain
 * stickies, mind map topics (ADR-0248), and images, file cards, link cards, and tables (ADR-0252 to ADR-0254), above the sticky layer and bottom to top. One node stands for each item. A node draws on
 * its first show and again only when its item object changes, and it shows only while it lies in the
 * culled area, so an idle board costs nothing (ADR-0186).
 */
import {
  ITEM_BODY_FONT_SIZE,
  ITEM_LINE_HEIGHT,
  ITEM_PALETTE,
  BRANCH_LOOK,
  LINK_IMAGE_HEIGHT,
  tableCellBox,
  STROKE_LOOK,
  TOPIC_EDGE,
  TOPIC_PADDING,
  TOPIC_RADIUS,
  branchCurve,
  hasTag,
  shapeOutline,
  topicFontSize,
  shapeTextBox,
  type Item,
  type ItemColour,
  type StrokeTool,
} from "@event-storming/board-model";
import { fileSize } from "@event-storming/board-model/image";
import { Container, Graphics, Sprite, Text, type Texture } from "pixi.js";
import { LINK_COLOUR, RICH_TAG_STYLES, taggedText } from "./richTextStyle";
import { overlaps } from "./sceneCulling";
import { drawTagChips, tagsKey } from "./tagChips";
import type { ViewRect } from "./viewport";

/** The edge of a shape: thin and dark, so every fill reads against the board. */
const SHAPE_EDGE = { width: 1.5, color: "#1f2328", alpha: 0.8 };
/** The side of the resize handle, in screen pixels. The tools share it for the hit test. */
export const ITEM_HANDLE_SIZE = 12;
/** The side of the lock mark, in canvas pixels. */
const LOCK_SIZE = 14;
/** The shadow under a plain sticky: a soft offset square. */
const STICKY_SHADOW = { offset: 4, alpha: 0.12 };
const FONT_FAMILY = "system-ui, sans-serif";
/** The opacity of an item that a tag filter leaves out, as for stickies (ADR-0250). */
const FILTER_ALPHA = 0.2;

export type ItemNode = {
  id: string;
  node: Container;
  /** The fill, the edge, or the line. */
  body: Graphics;
  text: Text | null;
  /** The selection outline and the handle, made on first selection. */
  outline: Graphics | null;
  handle: Graphics | null;
  lock: Graphics | null;
  /** The tag chips under the item, or null with no tag (ADR-0250). */
  chips: Container | null;
  /** The picture, card text, or cell text of an image, file, link, or table, or null (ADR-0252 to ADR-0254). */
  extra: Container | null;
  /** The item as the layer holds it now, and the item the node last drew, or null before the first draw. */
  item: Item;
  drawn: Item | null;
  /** Hidden while the eraser passes over the stroke. */
  hidden: boolean;
  /** The box the layer last told the scene about, as "x,y,width,height". */
  placed: string;
};

/** The hooks the draw tools call to show their work before it writes (ADR-0242). */
export type ItemPreview = {
  /** Draws these items in place of the held ones until endPreview. */
  preview(items: readonly Item[]): void;
  /**
   * Ends the preview. After a write, `settle` keeps each previewed item until the list brings its new
   * object, so the node never shows its old place for a frame.
   */
  endPreview(settle?: boolean): void;
  /** Draws the stroke in progress, in canvas points, or hides it. */
  liveStroke(points: readonly number[] | null, look?: { tool: StrokeTool; color: ItemColour }): void;
  hide(ids: Iterable<string>): void;
  showAll(): void;
};

export type ItemLayer = ItemPreview & {
  container: Container;
  nodes: Map<string, ItemNode>;
  sync(items: readonly Item[]): void;
  cull(area: ViewRect | null): void;
  setSelection(ids: ReadonlySet<string>): void;
  /** Keeps the handle at one screen size as the view zooms. Only the selected nodes change. */
  setScale(scale: number): void;
  /** Dims every item without the tag, or none for null (ADR-0250). */
  setFilter(tag: string | null): void;
  /** The box an item shows at now, a preview included, or undefined. */
  boxOf(id: string): { x: number; y: number; width: number; height: number } | undefined;
};

/**
 * The stored board images the layer draws (ADR-0252). `get` answers a loaded texture, or null while it loads
 * or after it fails. `load` starts a fetch once. `onLoad` hears each file that finished.
 */
export type BoardImages = {
  get(fileId: string): Texture | null;
  load(fileId: string): void;
  onLoad(listener: (fileId: string) => void): () => void;
};

type Options = {
  invalidate: () => void;
  /** Draws images and link pictures. Without it they draw as empty frames. */
  images?: BoardImages;
  selectedColour: string;
  /** Hears an item that shows at a new place or size, or leaves, so the connectors at it draw again (ADR-0243). */
  moved?: (id: string, box: { x: number; y: number; width: number; height: number } | null) => void;
};

/** Tells whether two items draw the same, apart from their place. */
function sameLook(a: Item, b: Item): boolean {
  if (
    a.type !== b.type ||
    a.width !== b.width ||
    a.height !== b.height ||
    a.color !== b.color ||
    a.shape !== b.shape ||
    a.text !== b.text ||
    a.tool !== b.tool ||
    a.thickness !== b.thickness ||
    a.fontSize !== b.fontSize ||
    a.locked !== b.locked ||
    a.parent !== b.parent ||
    a.file !== b.file ||
    a.name !== b.name ||
    a.size !== b.size ||
    a.url !== b.url ||
    a.title !== b.title ||
    a.description !== b.description ||
    a.site !== b.site ||
    a.image !== b.image ||
    (a.cells !== b.cells && JSON.stringify(a.cells) !== JSON.stringify(b.cells)) ||
    tagsKey(a.tags) !== tagsKey(b.tags)
  ) {
    return false;
  }
  const p = a.points;
  const q = b.points;
  if (p === q) return true;
  if (!p || !q || p.length !== q.length) return false;
  for (let index = 0; index < p.length; index++) if (p[index] !== q[index]) return false;
  return true;
}

function boxOf(item: Item): ViewRect {
  return { x: item.x, y: item.y, width: item.width, height: item.height };
}

function drawStrokeLine(target: Graphics, points: readonly number[], tool: StrokeTool, color: ItemColour, thickness: number): void {
  if (points.length < 2) return;
  target.moveTo(points[0]!, points[1]!);
  // A dot is a stroke of two equal points. A tiny step draws its round cap.
  if (points.length < 4 || (points.length === 4 && points[0] === points[2] && points[1] === points[3])) {
    target.lineTo(points[0]! + 0.01, points[1]!);
  }
  for (let index = 2; index + 1 < points.length; index += 2) target.lineTo(points[index]!, points[index + 1]!);
  target.stroke({ width: thickness, color: ITEM_PALETTE[color].fill, alpha: STROKE_LOOK[tool].alpha, cap: "round", join: "round" });
}

function textStyle(fontSize: number, fill: string, width: number, align: "center" | "left", bold = false) {
  return {
    tagStyles: undefined as typeof RICH_TAG_STYLES | undefined,
    fontFamily: FONT_FAMILY,
    fontSize,
    fontWeight: bold ? ("700" as const) : ("400" as const),
    fill,
    wordWrap: true,
    breakWords: true,
    wordWrapWidth: Math.max(1, width),
    lineHeight: Math.round(fontSize * ITEM_LINE_HEIGHT),
    align,
  };
}

/**
 * Makes or updates the text of a node, or takes it away for an empty text. The stored markup draws as
 * styled runs (ADR-0251), and typed tags draw as text.
 */
function placeText(entry: ItemNode, stored: string, plainStyle: ReturnType<typeof textStyle>, at: { x: number; y: number }, centred: boolean): void {
  const tagged = taggedText(stored);
  // Without tag styles, PixiJS draws every character as typed.
  const value = tagged.rich ? tagged.value : stored;
  const style = tagged.rich ? { ...plainStyle, tagStyles: RICH_TAG_STYLES } : plainStyle;
  if (value === "") {
    if (entry.text) {
      entry.node.removeChild(entry.text);
      entry.text.destroy();
      entry.text = null;
    }
    return;
  }
  if (!entry.text) {
    entry.text = new Text({ text: value, style });
    entry.text.label = "item-text";
    entry.node.addChildAt(entry.text, 1);
  } else {
    entry.text.text = value;
    entry.text.style = style as never;
  }
  if (centred) entry.text.anchor.set(0.5);
  else entry.text.anchor.set(0);
  entry.text.position.set(at.x, at.y);
}

function drawShape(entry: ItemNode, item: Item): void {
  const { body } = entry;
  const { width, height } = item;
  const kind = item.shape ?? "rectangle";
  const palette = ITEM_PALETTE[item.color];
  const outline = shapeOutline(kind, width, height);
  if (outline) body.poly(outline, true);
  else if (kind === "circle") body.ellipse(width / 2, height / 2, width / 2, height / 2);
  else if (kind === "rounded") body.roundRect(0, 0, width, height, Math.min(16, width / 4, height / 4));
  else body.rect(0, 0, width, height);
  body.fill({ color: palette.fill }).stroke(SHAPE_EDGE);
  const box = shapeTextBox(kind, width, height);
  placeText(
    entry,
    item.text ?? "",
    textStyle(ITEM_BODY_FONT_SIZE, palette.text, box.width, "center"),
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
    true,
  );
}

function drawPlainSticky(entry: ItemNode, item: Item): void {
  const { body } = entry;
  const palette = ITEM_PALETTE[item.color];
  body
    .rect(STICKY_SHADOW.offset, STICKY_SHADOW.offset, item.width, item.height)
    .fill({ color: "#000000", alpha: STICKY_SHADOW.alpha })
    .rect(0, 0, item.width, item.height)
    .fill({ color: palette.fill });
  if (item.color === "white") body.stroke({ width: 1, color: "#1f2328", alpha: 0.25 });
  const inset = 12;
  placeText(
    entry,
    item.text ?? "",
    textStyle(ITEM_BODY_FONT_SIZE, palette.text, item.width - inset * 2, "center"),
    { x: item.width / 2, y: item.height / 2 },
    true,
  );
}

function drawFreeText(entry: ItemNode, item: Item): void {
  // The box takes no fill, so the text shows with no card. An empty box still takes a press.
  entry.body.rect(0, 0, item.width, item.height).fill({ color: "#ffffff", alpha: 0.001 });
  const fontSize = item.fontSize ?? 24;
  placeText(entry, item.text ?? "", textStyle(fontSize, ITEM_PALETTE[item.color].fill, item.width, "left"), { x: 0, y: 0 }, false);
}

/** A mind map topic: a rounded box with its text centred, and a root in bold with a thicker edge (ADR-0248). */
function drawTopic(entry: ItemNode, item: Item): void {
  const root = item.parent === undefined;
  const palette = ITEM_PALETTE[item.color];
  entry.body
    .roundRect(0, 0, item.width, item.height, TOPIC_RADIUS)
    .fill({ color: palette.fill })
    .stroke({ width: root ? 2.5 : TOPIC_EDGE.width, color: TOPIC_EDGE.color, alpha: TOPIC_EDGE.alpha });
  placeText(
    entry,
    item.text ?? "",
    textStyle(topicFontSize(root), palette.text, item.width - TOPIC_PADDING.x * 2, "center", root),
    { x: item.width / 2, y: item.height / 2 },
    true,
  );
}

/** The look of the image, file, and link cards, as the board image draws them. */
const CARD = { fill: "#ffffff", radius: 6, text: "#1f2328", muted: "#57606a", frame: "#eef1f4" };

/** Puts a new holder for the extra parts of a node, above the body and under the outline. */
function freshExtra(entry: ItemNode): Container {
  if (entry.extra) {
    entry.node.removeChild(entry.extra);
    entry.extra.destroy({ children: true });
  }
  const extra = new Container();
  extra.label = "item-extra";
  entry.node.addChildAt(extra, 1);
  entry.extra = extra;
  return extra;
}

function dropExtra(entry: ItemNode): void {
  if (!entry.extra) return;
  entry.node.removeChild(entry.extra);
  entry.extra.destroy({ children: true });
  entry.extra = null;
}

/** A line of plain card text. Typed tags stay text, as the node takes no tag styles. */
function cardText(holder: Container, value: string, at: { x: number; y: number; width: number }, size: number, fill: string, bold = false): Text {
  const text = new Text({ text: value, style: { ...textStyle(size, fill, at.width, "left", bold), wordWrap: true } });
  text.label = "item-card-text";
  text.position.set(at.x, at.y);
  holder.addChild(text);
  return text;
}

/** Fits a texture into a box, keeping its shape, centred. */
function fittedSprite(texture: Texture, box: { x: number; y: number; width: number; height: number }): Sprite {
  const sprite = new Sprite({ texture });
  sprite.label = "item-picture";
  const scale = Math.min(box.width / Math.max(1, texture.width), box.height / Math.max(1, texture.height));
  sprite.width = texture.width * scale;
  sprite.height = texture.height * scale;
  sprite.position.set(box.x + (box.width - sprite.width) / 2, box.y + (box.height - sprite.height) / 2);
  return sprite;
}

/** An image item: the checked picture in its box, or a pale frame while it loads (ADR-0252). */
function drawImage(entry: ItemNode, item: Item, images: BoardImages | undefined): void {
  entry.body.rect(0, 0, item.width, item.height).fill({ color: CARD.frame });
  const extra = freshExtra(entry);
  const texture = item.file && images ? images.get(item.file) : null;
  if (item.file && images && !texture) images.load(item.file);
  if (texture) extra.addChild(fittedSprite(texture, { x: 0, y: 0, width: item.width, height: item.height }));
  else cardText(extra, item.name ?? "", { x: 8, y: 8, width: item.width - 16 }, 13, CARD.muted);
}

/** A file card: a page mark, the name, and the size (ADR-0252). */
function drawFileCard(entry: ItemNode, item: Item): void {
  entry.body.roundRect(0, 0, item.width, item.height, CARD.radius).fill({ color: CARD.fill }).stroke(SHAPE_EDGE);
  // A page with a folded corner.
  const mark = Math.min(36, item.height - 16);
  const top = (item.height - mark) / 2;
  entry.body
    .poly([12, top, 12 + mark * 0.55, top, 12 + mark * 0.75, top + mark * 0.2, 12 + mark * 0.75, top + mark, 12, top + mark], true)
    .fill({ color: CARD.frame })
    .stroke({ width: 1.5, color: CARD.muted });
  const extra = freshExtra(entry);
  const left = 12 + mark * 0.75 + 12;
  cardText(extra, item.name ?? "", { x: left, y: 10, width: item.width - left - 10 }, ITEM_BODY_FONT_SIZE - 2, CARD.text, true);
  cardText(extra, fileSize(item.size ?? 0), { x: left, y: item.height - 26, width: item.width - left - 10 }, 13, CARD.muted);
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** A link card: the stored preview picture on top when there is one, then the title, description, and site (ADR-0253). */
function drawLinkCard(entry: ItemNode, item: Item, images: BoardImages | undefined): void {
  entry.body.roundRect(0, 0, item.width, item.height, CARD.radius).fill({ color: CARD.fill }).stroke(SHAPE_EDGE);
  const extra = freshExtra(entry);
  let top = 10;
  if (item.image !== undefined) {
    const room = Math.min(LINK_IMAGE_HEIGHT, Math.max(0, item.height - 100));
    const texture = images ? images.get(item.image) : null;
    if (images && !texture) images.load(item.image);
    entry.body.rect(1, 1, item.width - 2, room).fill({ color: CARD.frame });
    if (texture && room > 0) extra.addChild(fittedSprite(texture, { x: 1, y: 1, width: item.width - 2, height: room }));
    top = room + 10;
  }
  const width = item.width - 24;
  const title = cardText(extra, item.title ?? hostOf(item.url ?? ""), { x: 12, y: top, width }, ITEM_BODY_FONT_SIZE - 2, CARD.text, true);
  let below = top + Math.min(title.height || 0, (ITEM_BODY_FONT_SIZE - 2) * ITEM_LINE_HEIGHT * 2) + 4;
  if (item.description && below + 18 < item.height - 20) {
    const description = cardText(extra, item.description, { x: 12, y: below, width }, 13, CARD.muted);
    below += Math.min(description.height || 0, 13 * ITEM_LINE_HEIGHT * 2) + 2;
  }
  cardText(extra, item.site ?? hostOf(item.url ?? ""), { x: 12, y: Math.max(below, item.height - 24), width }, 12, LINK_COLOUR);
}

/** A table: the grid, a shaded first row, and each cell's text in its box (ADR-0254). */
function drawTable(entry: ItemNode, item: Item): void {
  const cells = item.cells ?? [];
  const { body } = entry;
  body.rect(0, 0, item.width, item.height).fill({ color: "#ffffff" });
  const extra = freshExtra(entry);
  cells.forEach((row, rowIndex) =>
    row.forEach((cell, colIndex) => {
      const box = tableCellBox(item, rowIndex, colIndex);
      if (rowIndex === 0) body.rect(box.x, box.y, box.width, box.height).fill({ color: "#f2f4f7" });
      if (cell === "") return;
      const tagged = taggedText(cell);
      const style = { ...textStyle(13, CARD.text, box.width - 12, "left", rowIndex === 0), ...(tagged.rich ? { tagStyles: RICH_TAG_STYLES } : {}) };
      const text = new Text({ text: tagged.rich ? tagged.value : cell, style });
      text.label = "item-cell";
      text.position.set(box.x + 6, box.y + 4);
      // A cell shows the lines that fit its box.
      const mask = new Graphics().rect(box.x, box.y, box.width, box.height).fill({ color: "#ffffff" });
      extra.addChild(mask);
      text.mask = mask;
      extra.addChild(text);
    }),
  );
  const rows = Math.max(1, cells.length);
  const cols = Math.max(1, cells[0]?.length ?? 1);
  for (let index = 1; index < rows; index++) body.moveTo(0, (item.height / rows) * index).lineTo(item.width, (item.height / rows) * index);
  for (let index = 1; index < cols; index++) body.moveTo((item.width / cols) * index, 0).lineTo((item.width / cols) * index, item.height);
  body.stroke({ width: 1, color: "#1f2328", alpha: 0.3 });
  body.rect(0, 0, item.width, item.height).stroke(SHAPE_EDGE);
}

function drawLock(entry: ItemNode, item: Item): void {
  if (!item.locked) {
    if (entry.lock) entry.lock.visible = false;
    return;
  }
  if (!entry.lock) {
    entry.lock = new Graphics();
    entry.lock.label = "item-lock";
    entry.node.addChild(entry.lock);
  }
  const lock = entry.lock;
  lock.visible = true;
  lock.clear();
  // A padlock: a shackle over a body, at the top-right corner of the box.
  const x = Math.max(0, item.width - LOCK_SIZE - 2);
  const y = -LOCK_SIZE - 4;
  lock
    .roundRect(x + 2, y, LOCK_SIZE - 4, LOCK_SIZE * 0.7, 4)
    .stroke({ width: 2, color: "#1f2328" })
    .roundRect(x, y + LOCK_SIZE * 0.4, LOCK_SIZE, LOCK_SIZE * 0.6, 2)
    .fill({ color: "#1f2328" });
}

function draw(entry: ItemNode, item: Item, images?: BoardImages): void {
  entry.body.clear();
  if (item.type !== "image" && item.type !== "file" && item.type !== "link" && item.type !== "table") dropExtra(entry);
  else placeText(entry, "", textStyle(12, "#000", 1, "left"), { x: 0, y: 0 }, false);
  switch (item.type) {
    case "shape":
      drawShape(entry, item);
      break;
    case "stroke":
      drawStrokeLine(entry.body, item.points ?? [], item.tool ?? "pen", item.color, item.thickness ?? STROKE_LOOK[item.tool ?? "pen"].thickness);
      placeText(entry, "", textStyle(12, "#000", 1, "left"), { x: 0, y: 0 }, false);
      break;
    case "text":
      drawFreeText(entry, item);
      break;
    case "sticky":
      drawPlainSticky(entry, item);
      break;
    case "topic":
      drawTopic(entry, item);
      break;
    case "image":
      drawImage(entry, item, images);
      break;
    case "file":
      drawFileCard(entry, item);
      break;
    case "link":
      drawLinkCard(entry, item, images);
      break;
    case "table":
      drawTable(entry, item);
      break;
  }
  drawLock(entry, item);
  drawChips(entry, item);
  entry.drawn = item;
}

function drawChips(entry: ItemNode, item: Item): void {
  if (entry.chips) {
    entry.node.removeChild(entry.chips);
    entry.chips.destroy({ children: true });
    entry.chips = null;
  }
  if (!item.tags || item.tags.length === 0) return;
  const holder = new Container();
  drawTagChips(holder, item.tags, item);
  entry.chips = holder;
  entry.node.addChild(holder);
}

export function createItemLayer({ invalidate, selectedColour, moved, images }: Options): ItemLayer {
  const container = new Container();
  container.label = "items";
  // The tools run their own hit test, so no item takes a PixiJS press or hover (ADR-0242).
  container.eventMode = "none";
  const live = new Graphics();
  live.label = "item-live-stroke";
  live.visible = false;
  // The branches of every mind map, under the items. They redraw only when a topic changes (ADR-0248).
  const branches = new Graphics();
  branches.label = "item-branches";
  let branchKey = "";
  let filter: string | null = null;
  const nodes = new Map<string, ItemNode>();
  let order: string[] = [];
  let culled: ViewRect | null = null;
  let selected: ReadonlySet<string> = new Set();
  let scale = 1;
  let previewing = new Map<string, Item>();
  // The previewed items that wait for their written objects.
  const settling = new Set<string>();
  const hidden = new Set<string>();

  const shown = (entry: ItemNode): Item => previewing.get(entry.id) ?? entry.item;

  /** Shows the node while it lies in the culled area, and draws it on show when its item changed. */
  const place = (entry: ItemNode): void => {
    const item = shown(entry);
    const placed = `${item.x},${item.y},${item.width},${item.height}`;
    if (entry.placed !== placed) {
      entry.placed = placed;
      moved?.(entry.id, { x: item.x, y: item.y, width: item.width, height: item.height });
    }
    const on = !entry.hidden && culled !== null && overlaps(boxOf(item), culled);
    if (entry.node.visible !== on) entry.node.visible = on;
    if (!on) return;
    if (entry.drawn !== item) {
      if (entry.drawn && sameLook(entry.drawn, item)) entry.drawn = item;
      else draw(entry, item, images);
    }
    entry.node.position.set(item.x, item.y);
    const alpha = filter === null || hasTag(item, filter) ? 1 : FILTER_ALPHA;
    if (entry.node.alpha !== alpha) entry.node.alpha = alpha;
    markSelected(entry);
  };

  /** Draws each branch from a topic to its parent again, when a topic box or parent changed. */
  const drawBranches = (): void => {
    const topics = new Map<string, Item>();
    for (const entry of nodes.values()) {
      const item = shown(entry);
      if (item.type === "topic") topics.set(item.id, item);
    }
    let key = "";
    for (const topic of topics.values()) {
      if (topic.parent !== undefined && topics.has(topic.parent)) key += `${topic.id}>${topic.parent}:${topic.x},${topic.y},${topic.width},${topic.height};`;
      else key += `${topic.id}:${topic.x},${topic.y},${topic.width},${topic.height};`;
    }
    if (key === branchKey) return;
    branchKey = key;
    branches.clear();
    let any = false;
    for (const topic of topics.values()) {
      const parent = topic.parent === undefined ? undefined : topics.get(topic.parent);
      if (!parent || hidden.has(topic.id)) continue;
      const { from, c1, c2, to } = branchCurve(parent, topic);
      branches.moveTo(from[0], from[1]).bezierCurveTo(c1[0], c1[1], c2[0], c2[1], to[0], to[1]);
      any = true;
    }
    if (any) branches.stroke({ width: BRANCH_LOOK.width, color: BRANCH_LOOK.color, alpha: BRANCH_LOOK.alpha, cap: "round" });
  };

  const markSelected = (entry: ItemNode): void => {
    const on = selected.has(entry.id);
    if (!on) {
      if (entry.outline) entry.outline.visible = false;
      if (entry.handle) entry.handle.visible = false;
      return;
    }
    const item = shown(entry);
    if (!entry.outline) {
      entry.outline = new Graphics();
      entry.outline.label = "item-selected";
      entry.node.addChild(entry.outline);
    }
    entry.outline.visible = true;
    entry.outline.clear().rect(-2, -2, item.width + 4, item.height + 4).stroke({ width: 2 / scale, color: selectedColour, alpha: 1 });
    // A topic takes its size from its text, so it shows no resize handle (ADR-0248).
    const single = selected.size === 1 && !item.locked && item.type !== "topic";
    if (!single) {
      if (entry.handle) entry.handle.visible = false;
      return;
    }
    if (!entry.handle) {
      entry.handle = new Graphics();
      entry.handle.label = "item-handle";
      entry.handle
        .rect(-ITEM_HANDLE_SIZE / 2, -ITEM_HANDLE_SIZE / 2, ITEM_HANDLE_SIZE, ITEM_HANDLE_SIZE)
        .fill({ color: "#ffffff" })
        .stroke({ width: 2, color: selectedColour });
      entry.node.addChild(entry.handle);
    }
    entry.handle.visible = true;
    entry.handle.position.set(item.width, item.height);
    entry.handle.scale.set(1 / scale);
  };

  const create = (item: Item): ItemNode => {
    const node = new Container();
    node.label = `item-${item.type}`;
    node.visible = false;
    const body = new Graphics();
    body.label = "item-body";
    node.addChild(body);
    const entry: ItemNode = { id: item.id, node, body, text: null, outline: null, handle: null, lock: null, chips: null, extra: null, item, drawn: null, hidden: hidden.has(item.id), placed: "" };
    nodes.set(item.id, entry);
    return entry;
  };

  // A picture that finished loading draws again on each node that shows it.
  images?.onLoad((fileId) => {
    let any = false;
    for (const entry of nodes.values()) {
      const item = shown(entry);
      if (item.file === fileId || item.image === fileId) {
        entry.drawn = null;
        place(entry);
        any = true;
      }
    }
    if (any) invalidate();
  });

  const remove = (id: string): void => {
    const entry = nodes.get(id);
    if (!entry) return;
    container.removeChild(entry.node);
    entry.node.destroy({ children: true });
    nodes.delete(id);
    moved?.(id, null);
  };

  return {
    container,
    nodes,
    sync(items) {
      let changed = false;
      const seen = new Set<string>();
      for (const item of items) {
        seen.add(item.id);
        const held = nodes.get(item.id);
        if (held && held.item === item) continue;
        if (settling.delete(item.id)) previewing.delete(item.id);
        const entry = held ?? create(item);
        entry.item = item;
        place(entry);
        changed = true;
      }
      for (const id of [...nodes.keys()]) {
        if (!seen.has(id)) {
          remove(id);
          changed = true;
        }
      }
      // The children follow the list, bottom to top, with the live stroke on top.
      const next = items.map((item) => item.id);
      if (next.length !== order.length || next.some((id, index) => id !== order[index])) {
        container.removeChildren();
        container.addChild(branches);
        for (const id of next) container.addChild(nodes.get(id)!.node);
        container.addChild(live);
        order = next;
        changed = true;
      }
      if (changed) {
        drawBranches();
        invalidate();
      }
    },
    cull(area) {
      culled = area;
      for (const entry of nodes.values()) place(entry);
      invalidate();
    },
    setSelection(ids) {
      const before = selected;
      selected = ids;
      for (const id of new Set([...before, ...ids])) {
        const entry = nodes.get(id);
        if (entry) markSelected(entry);
      }
      invalidate();
    },
    setFilter(tag) {
      if (tag === filter) return;
      filter = tag;
      branches.alpha = tag === null ? 1 : FILTER_ALPHA;
      for (const entry of nodes.values()) place(entry);
      invalidate();
    },
    boxOf(id) {
      const entry = nodes.get(id);
      if (!entry) return undefined;
      const item = shown(entry);
      return { x: item.x, y: item.y, width: item.width, height: item.height };
    },
    setScale(next) {
      if (next === scale) return;
      scale = next;
      for (const id of selected) {
        const entry = nodes.get(id);
        if (entry) markSelected(entry);
      }
    },
    preview(items) {
      settling.clear();
      const before = previewing;
      previewing = new Map(items.map((item) => [item.id, item]));
      for (const id of new Set([...before.keys(), ...previewing.keys()])) {
        const entry = nodes.get(id);
        if (entry) place(entry);
      }
      drawBranches();
      invalidate();
    },
    endPreview(settle = false) {
      if (previewing.size === 0) return;
      if (settle) {
        for (const id of previewing.keys()) settling.add(id);
        return;
      }
      settling.clear();
      const before = previewing;
      previewing = new Map();
      for (const id of before.keys()) {
        const entry = nodes.get(id);
        if (entry) place(entry);
      }
      drawBranches();
      invalidate();
    },
    liveStroke(points, look) {
      live.clear();
      if (!points || !look || points.length < 2) {
        live.visible = false;
      } else {
        drawStrokeLine(live, points, look.tool, look.color, STROKE_LOOK[look.tool].thickness);
        live.visible = true;
        if (live.parent !== container) container.addChild(live);
      }
      invalidate();
    },
    hide(ids) {
      for (const id of ids) {
        hidden.add(id);
        const entry = nodes.get(id);
        if (entry && !entry.hidden) {
          entry.hidden = true;
          place(entry);
        }
      }
      invalidate();
    },
    showAll() {
      for (const id of hidden) {
        const entry = nodes.get(id);
        if (entry) {
          entry.hidden = false;
          place(entry);
        }
      }
      hidden.clear();
      invalidate();
    },
  };
}
