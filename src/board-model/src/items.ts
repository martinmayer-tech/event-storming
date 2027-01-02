import * as Y from "yjs";
import { StickyInputError, isStickyCoordinate, nextCreatedAt } from "./index";
import { isBatchId } from "./agentBatch";
import { deleteConnectorsOf } from "./boardObjects";
import { isSubject } from "./workshop";
import { normaliseTags, tagsReason, writeTags } from "./tags";
import { TOPIC_SIDES, isTopicSide, relayoutAfter, topicBranch, topicSize, type TopicSide } from "./mindMap";
import { isLinkAddress } from "./richText";
import {
  DEFAULT_TABLE_SIZE,
  applyCellEdits,
  cellEditsReason,
  cellsReason,
  emptyCells,
  insertLine,
  removeLine,
  type CellEdit,
  type TableAxis,
  type TableCells,
} from "./tableCells";

/**
 * Board items (ADR-0240): shapes, strokes, free text, and plain stickies in one Yjs root keyed by UUID.
 * Each entry is a flat map with a `type`. One table of field rules per type drives the update check,
 * the REST body parsers, the canvas file reader, and the snapshot copy, so a later type or field lands
 * in one place.
 */

/** The root that holds the items. */
export const ITEMS_ROOT = "items";
/** The most items one canvas may hold. */
export const MAX_CANVAS_ITEMS = 20_000;
/** The smallest and largest item side, in canvas pixels. */
export const MIN_ITEM_SIZE = 1;
export const MAX_ITEM_SIZE = 100_000;
/** The longest item text, in code points. */
export const MAX_ITEM_TEXT_LENGTH = 2000;
/** The most points one stroke holds. The list stores two numbers per point. */
export const MAX_STROKE_POINTS = 1000;
/** The stroke width range, in canvas pixels. */
export const MIN_STROKE_THICKNESS = 1;
export const MAX_STROKE_THICKNESS = 64;
/** The font size range of free text, in canvas pixels. */
export const MIN_FONT_SIZE = 12;
export const MAX_FONT_SIZE = 120;
/** The largest stored file, in bytes (ADR-0252). */
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** The longest file name, link title, description, and site name, in code points. */
export const MAX_FILE_NAME_LENGTH = 200;
export const MAX_LINK_TITLE_LENGTH = 200;
export const MAX_LINK_DESCRIPTION_LENGTH = 300;
export const MAX_LINK_SITE_LENGTH = 80;
/** The longest link address, in characters. */
export const MAX_LINK_URL_LENGTH = 2048;
/** The simplifier drops points closer than this to the line through their neighbours (ADR-0242). */
export const STROKE_TOLERANCE = 0.75;

export const ITEM_TYPES = ["shape", "stroke", "text", "sticky", "topic", "image", "file", "link", "table"] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

/** The shape library (ADR-0241). A circle takes its box, so a wide box draws an ellipse. */
export const SHAPE_KINDS = ["rectangle", "rounded", "circle", "diamond", "triangle", "hexagon", "star", "arrow"] as const;
export type ShapeKind = (typeof SHAPE_KINDS)[number];

export const SHAPE_LABELS: Readonly<Record<ShapeKind, string>> = {
  rectangle: "Rectangle",
  rounded: "Rounded box",
  circle: "Circle",
  diamond: "Diamond",
  triangle: "Triangle",
  hexagon: "Hexagon",
  star: "Star",
  arrow: "Arrow",
};

export const STROKE_TOOLS = ["pen", "highlighter"] as const;
export type StrokeTool = (typeof STROKE_TOOLS)[number];

/** The palette (ADR-0241): each name has a fill and a text colour that reads on it at 4.5 to 1 or more. */
export const ITEM_COLOURS = [
  "yellow",
  "orange",
  "red",
  "pink",
  "purple",
  "blue",
  "navy",
  "teal",
  "green",
  "grey",
  "black",
  "white",
] as const;
export type ItemColour = (typeof ITEM_COLOURS)[number];

const DARK_TEXT = "#1f2328";
const LIGHT_TEXT = "#ffffff";

export const ITEM_PALETTE: Readonly<Record<ItemColour, { name: string; fill: string; text: string }>> = {
  yellow: { name: "Yellow", fill: "#ffe27a", text: DARK_TEXT },
  orange: { name: "Orange", fill: "#ffb86b", text: DARK_TEXT },
  red: { name: "Red", fill: "#ce2c31", text: LIGHT_TEXT },
  pink: { name: "Pink", fill: "#f9a8d4", text: DARK_TEXT },
  purple: { name: "Purple", fill: "#8e4ec6", text: LIGHT_TEXT },
  blue: { name: "Blue", fill: "#8ec8f6", text: DARK_TEXT },
  navy: { name: "Navy", fill: "#1e3a8a", text: LIGHT_TEXT },
  teal: { name: "Teal", fill: "#5fd4c1", text: DARK_TEXT },
  green: { name: "Green", fill: "#8fd694", text: DARK_TEXT },
  grey: { name: "Grey", fill: "#d0d5dd", text: DARK_TEXT },
  black: { name: "Black", fill: "#1f2328", text: LIGHT_TEXT },
  white: { name: "White", fill: "#ffffff", text: DARK_TEXT },
};

/** The colour each type takes when none is given. */
export const DEFAULT_ITEM_COLOUR: Readonly<Record<ItemType, ItemColour>> = {
  shape: "blue",
  stroke: "black",
  text: "black",
  sticky: "yellow",
  topic: "white",
  image: "white",
  file: "white",
  link: "white",
  table: "white",
};

/** The pen and highlighter widths and alphas (ADR-0242). */
export const STROKE_LOOK: Readonly<Record<StrokeTool, { thickness: number; alpha: number }>> = {
  pen: { thickness: 3, alpha: 1 },
  highlighter: { thickness: 16, alpha: 0.35 },
};

export const DEFAULT_SHAPE_SIZE = { width: 160, height: 120 };
export const DEFAULT_STICKY_ITEM_SIZE = 160;
export const DEFAULT_IMAGE_SIZE = { width: 320, height: 240 };
export const DEFAULT_FILE_CARD_SIZE = { width: 260, height: 72 };
export const DEFAULT_LINK_CARD_SIZE = { width: 320, height: 120 };
/** A link card with a preview image grows by the image's band. */
export const LINK_IMAGE_HEIGHT = 160;
export const DEFAULT_TEXT_WIDTH = 240;
export const DEFAULT_FONT_SIZE = 24;
/** The line height of item text, as a share of its font size. */
export const ITEM_LINE_HEIGHT = 1.3;
/** The font size of shape and plain sticky text. */
export const ITEM_BODY_FONT_SIZE = 18;

/** The marks an agent batch leaves (ADR-0197). */
export type ItemMarks = { batch?: string; author?: string };

/** One board item. The fields after `createdAt` belong to one type each, as ITEM_FIELD_RULES says. */
export type Item = {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  color: ItemColour;
  createdAt: number;
  locked?: true;
  shape?: ShapeKind;
  text?: string;
  points?: number[];
  tool?: StrokeTool;
  thickness?: number;
  fontSize?: number;
  /** The topic above this one in a mind map (ADR-0248). A root has none. */
  parent?: string;
  /** The side of a first-level topic (ADR-0248). */
  side?: TopicSide;
  /** The tags of ADR-0250, 1 to 10 names. */
  tags?: string[];
  /** The stored board file of an image or a file item (ADR-0252). */
  file?: string;
  name?: string;
  size?: number;
  /** A link card (ADR-0253). `image` names a stored board file. */
  url?: string;
  title?: string;
  description?: string;
  site?: string;
  image?: string;
  /** A table's rows of cells (ADR-0254). */
  cells?: TableCells;
} & ItemMarks;

type Placed = { x: number; y: number; width?: number; height?: number; color?: ItemColour; z?: number; tags?: readonly string[] };

export type ItemInput =
  | ({ type: "shape"; shape: ShapeKind; text?: string } & Placed)
  | ({ type: "stroke"; points: number[]; tool?: StrokeTool; thickness?: number } & Placed)
  | ({ type: "text"; text?: string; fontSize?: number } & Placed)
  | ({ type: "sticky"; text?: string } & Placed)
  | ({ type: "topic"; text?: string; parent?: string; side?: TopicSide } & Placed)
  | ({ type: "image"; file: string; name: string } & Placed)
  | ({ type: "file"; file: string; name: string; size: number } & Placed)
  | ({ type: "link"; url: string; title?: string; description?: string; site?: string; image?: string } & Placed)
  | ({ type: "table"; cells?: TableCells } & Placed);

export type ItemPatch = {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  z?: number;
  color?: ItemColour;
  locked?: boolean;
  shape?: ShapeKind;
  text?: string;
  points?: number[];
  tool?: StrokeTool;
  thickness?: number;
  fontSize?: number;
  parent?: string;
  side?: TopicSide;
  /** An empty list clears the tags. */
  tags?: readonly string[];
  name?: string;
  title?: string;
  description?: string;
  site?: string;
  image?: string;
  cells?: TableCells;
  /** Cell edits written over the current cells in the same transaction (ADR-0254). Never stored. */
  cellEdits?: readonly CellEdit[];
};

/** Signals an add past the item cap. */
export class ItemsFullError extends Error {
  constructor() {
    super(`a canvas holds at most ${MAX_CANVAS_ITEMS.toLocaleString("en-GB")} items`);
    this.name = "ItemsFullError";
  }
}

type FieldRule = (value: unknown) => string | null;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Line breaks and tabs stay. Every other control character goes.
// eslint-disable-next-line no-control-regex
const CONTROL_PATTERN = /[\u0000-\u0008\u000b-\u001f\u007f]/;

const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T => (list as readonly unknown[]).includes(value);

export function isItemType(value: unknown): value is ItemType {
  return oneOf(ITEM_TYPES, value);
}
export function isShapeKind(value: unknown): value is ShapeKind {
  return oneOf(SHAPE_KINDS, value);
}
export function isItemColour(value: unknown): value is ItemColour {
  return oneOf(ITEM_COLOURS, value);
}
export function isStrokeTool(value: unknown): value is StrokeTool {
  return oneOf(STROKE_TOOLS, value);
}

function textReason(value: unknown): string | null {
  if (typeof value !== "string") return "text is not a string";
  if ([...value].length > MAX_ITEM_TEXT_LENGTH) return `text exceeds ${MAX_ITEM_TEXT_LENGTH} characters`;
  if (CONTROL_PATTERN.test(value)) return "text holds a control character";
  return null;
}

function pointsReason(value: unknown): string | null {
  if (!Array.isArray(value)) return "points is not a list";
  if (value.length < 4 || value.length % 2 !== 0) return "points needs an even count of 4 or more numbers";
  if (value.length > MAX_STROKE_POINTS * 2) return `points holds more than ${MAX_STROKE_POINTS} points`;
  for (const number of value) {
    if (!finite(number) || Math.abs(number) > MAX_ITEM_SIZE) return "points holds a number outside the range";
  }
  return null;
}

// Names take no control, line, path, or direction character (ADR-0252).
// eslint-disable-next-line no-control-regex
const NAME_BAD = /[\u0000-\u001f\u007f/\\\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069]/;

const shortText =
  (name: string, max: number, required: boolean): FieldRule =>
  (value) => {
    if (typeof value !== "string") return `${name} is not a string`;
    const length = [...value].length;
    if (required && length === 0) return `${name} is empty`;
    if (length > max) return `${name} exceeds ${max} characters`;
    // eslint-disable-next-line no-control-regex
    if (/[\u0000-\u001f\u007f]/.test(value)) return `${name} holds a control character`;
    return null;
  };

function fileNameReason(value: unknown): string | null {
  if (typeof value !== "string" || value.trim() === "") return "name is not a file name";
  if ([...value].length > MAX_FILE_NAME_LENGTH) return `name exceeds ${MAX_FILE_NAME_LENGTH} characters`;
  if (NAME_BAD.test(value) || value === "." || value === "..") return "name holds a control, path, or direction character";
  return null;
}

const uuidRule =
  (name: string): FieldRule =>
  (value) =>
    typeof value === "string" && UUID_PATTERN.test(value) ? null : `${name} is not a UUID`;

function urlReason(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_LINK_URL_LENGTH) return "url is not an address";
  if (!/^https?:\/\//i.test(value) || !isLinkAddress(value)) return "url is not an http or https address";
  try {
    const url = new URL(value);
    if (url.hostname === "") return "url has no host";
  } catch {
    return "url is not an address";
  }
  return null;
}

const rangeRule = (name: string, min: number, max: number): FieldRule => (value) =>
  finite(value) && value >= min && value <= max ? null : `${name} is outside ${min} to ${max}`;
const coordinateRule = (name: string): FieldRule => (value) => (isStickyCoordinate(value) ? null : `${name} is outside the range`);

/** The fields every item holds. */
const COMMON_RULES: Readonly<Record<string, FieldRule>> = {
  type: (value) => (isItemType(value) ? null : "type is not one of ITEM_TYPES"),
  x: coordinateRule("x"),
  y: coordinateRule("y"),
  width: rangeRule("width", MIN_ITEM_SIZE, MAX_ITEM_SIZE),
  height: rangeRule("height", MIN_ITEM_SIZE, MAX_ITEM_SIZE),
  z: (value) => (finite(value) ? null : "z is not a finite number"),
  color: (value) => (isItemColour(value) ? null : "color is not one of ITEM_COLOURS"),
  createdAt: (value) => (finite(value) && value >= 0 ? null : "createdAt is not a finite number of 0 or more"),
};

/** The fields any item may hold. A lock is stored only as true. */
const OPTIONAL_RULES: Readonly<Record<string, FieldRule>> = {
  locked: (value) => (value === true ? null : "locked is not true"),
  batch: (value) => (isBatchId(value) ? null : "batch is not a UUID"),
  author: (value) => (isSubject(value) ? null : "author is not a subject"),
  tags: tagsReason,
};

/** The fields of each type (ADR-0240). A later type adds a row here. */
export const ITEM_FIELD_RULES: Readonly<Record<ItemType, Readonly<Record<string, FieldRule>>>> = {
  shape: { shape: (value) => (isShapeKind(value) ? null : "shape is not one of SHAPE_KINDS"), text: textReason },
  stroke: {
    points: pointsReason,
    tool: (value) => (isStrokeTool(value) ? null : "tool is not pen or highlighter"),
    thickness: rangeRule("thickness", MIN_STROKE_THICKNESS, MAX_STROKE_THICKNESS),
  },
  text: { text: textReason, fontSize: rangeRule("fontSize", MIN_FONT_SIZE, MAX_FONT_SIZE) },
  sticky: { text: textReason },
  topic: { text: textReason },
  image: { file: uuidRule("file"), name: fileNameReason },
  file: {
    file: uuidRule("file"),
    name: fileNameReason,
    size: (value) => (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= MAX_FILE_BYTES ? null : "size is outside 0 to 10 MB"),
  },
  link: { url: urlReason, title: shortText("title", MAX_LINK_TITLE_LENGTH, false) },
  table: { cells: cellsReason },
};

/** The fields a type may hold and may leave out (ADR-0248). */
export const ITEM_OPTIONAL_RULES: Readonly<Record<ItemType, Readonly<Record<string, FieldRule>>>> = {
  shape: {},
  stroke: {},
  text: {},
  sticky: {},
  image: {},
  file: {},
  table: {},
  link: {
    description: shortText("description", MAX_LINK_DESCRIPTION_LENGTH, false),
    site: shortText("site", MAX_LINK_SITE_LENGTH, false),
    image: uuidRule("image"),
  },
  topic: {
    parent: (value) => (typeof value === "string" && UUID_PATTERN.test(value) ? null : "parent is not a UUID"),
    side: (value) => (isTopicSide(value) ? null : `side is not one of ${TOPIC_SIDES.join(" or ")}`),
  },
};

/**
 * Checks the fields of one item entry against its key. The caller checks the Yjs shape of the
 * entry: one value per key and no list content. Returns the first broken rule, or null.
 */
export function checkItemFields(key: string, value: Y.Map<unknown>): string | null {
  if (!UUID_PATTERN.test(key)) return "entry key is not a UUID";
  if (value.get("id") !== key) return "entry id differs from its key";
  const type = value.get("type");
  if (!isItemType(type)) return "type is not one of ITEM_TYPES";
  const own = ITEM_FIELD_RULES[type];
  const maybe = ITEM_OPTIONAL_RULES[type];
  for (const field of value.keys()) {
    if (field !== "id" && !(field in COMMON_RULES) && !(field in own) && !(field in OPTIONAL_RULES) && !(field in maybe)) {
      return `field ${field.slice(0, 64)} is not part of a ${type} item`;
    }
  }
  for (const rules of [COMMON_RULES, own]) {
    for (const [field, rule] of Object.entries(rules)) {
      const reason = rule(value.get(field));
      if (reason !== null) return reason;
    }
  }
  for (const rules of [OPTIONAL_RULES, maybe]) {
    for (const [field, rule] of Object.entries(rules)) {
      if (!value.has(field)) continue;
      const reason = rule(value.get(field));
      if (reason !== null) return reason;
    }
  }
  return null;
}

/** Checks a plain item object, as the canvas file and snapshots hold it. */
export function itemReason(item: unknown): string | null {
  if (typeof item !== "object" || item === null || Array.isArray(item)) return "item is not an object";
  const record = item as Record<string, unknown>;
  if (typeof record.id !== "string") return "id is not a string";
  return checkItemFields(record.id, new Map(Object.entries(record)) as unknown as Y.Map<unknown>);
}

export function itemsOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>(ITEMS_ROOT);
}

/** Orders by z, then by creation time, then by id. */
export function compareItems(a: Item, b: Item): number {
  if (a.z !== b.z) return a.z - b.z;
  if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** Every item, bottom to top. Never creates the root. */
export function listItems(doc: Y.Doc): Item[] {
  if (!doc.share.has(ITEMS_ROOT)) return [];
  const items: Item[] = [];
  for (const entry of itemsOf(doc).values()) if (entry instanceof Y.Map) items.push(entry.toJSON() as Item);
  return items.sort(compareItems);
}

export function getItem(doc: Y.Doc, id: string): Item | undefined {
  if (!doc.share.has(ITEMS_ROOT)) return undefined;
  const entry = itemsOf(doc).get(id);
  return entry instanceof Y.Map ? (entry.toJSON() as Item) : undefined;
}

/** One more than the highest z, or 1 on an empty root. */
function nextZ(doc: Y.Doc): number {
  let top = 0;
  if (doc.share.has(ITEMS_ROOT)) {
    for (const entry of itemsOf(doc).values()) {
      const z = entry instanceof Y.Map ? entry.get("z") : undefined;
      if (finite(z) && z > top) top = z;
    }
  }
  return Math.floor(top) + 1;
}

function strokeBox(points: readonly number[]): { width: number; height: number } {
  let width = MIN_ITEM_SIZE;
  let height = MIN_ITEM_SIZE;
  for (let index = 0; index + 1 < points.length; index += 2) {
    width = Math.max(width, points[index]!);
    height = Math.max(height, points[index + 1]!);
  }
  return { width: Math.min(width, MAX_ITEM_SIZE), height: Math.min(height, MAX_ITEM_SIZE) };
}

function defaultSize(input: ItemInput): { width: number; height: number } {
  switch (input.type) {
    case "shape":
      return input.shape === "circle" ? { width: 120, height: 120 } : DEFAULT_SHAPE_SIZE;
    case "stroke":
      return strokeBox(input.points);
    case "text": {
      const fontSize = input.fontSize ?? DEFAULT_FONT_SIZE;
      return { width: DEFAULT_TEXT_WIDTH, height: Math.ceil(fontSize * ITEM_LINE_HEIGHT) };
    }
    case "sticky":
      return { width: DEFAULT_STICKY_ITEM_SIZE, height: DEFAULT_STICKY_ITEM_SIZE };
    case "topic":
      return topicSize(input.text ?? "", input.parent === undefined);
    case "image":
      return DEFAULT_IMAGE_SIZE;
    case "file":
      return DEFAULT_FILE_CARD_SIZE;
    case "link":
      return input.image === undefined ? DEFAULT_LINK_CARD_SIZE : { width: DEFAULT_LINK_CARD_SIZE.width, height: DEFAULT_LINK_CARD_SIZE.height + LINK_IMAGE_HEIGHT };
    case "table":
      return { width: DEFAULT_TABLE_SIZE.width, height: DEFAULT_TABLE_SIZE.height };
  }
}

/** The host of an address, for a link card with no title. */
function hostOf(url: string): string {
  try {
    return new URL(url).hostname.slice(0, MAX_LINK_TITLE_LENGTH);
  } catch {
    return "";
  }
}

/** Builds the stored form of an input, with its defaults. Throws a RangeError for a bad field. */
function buildItem(input: ItemInput, z: number, marks: ItemMarks): Item {
  if (!isItemType(input.type)) throw new RangeError("type is not one of ITEM_TYPES");
  const size = defaultSize(input);
  const item: Record<string, unknown> = {
    id: crypto.randomUUID(),
    type: input.type,
    x: input.x,
    y: input.y,
    width: input.width ?? size.width,
    height: input.height ?? size.height,
    z: input.z ?? z,
    color: input.color ?? DEFAULT_ITEM_COLOUR[input.type],
    createdAt: nextCreatedAt(Date.now()),
  };
  switch (input.type) {
    case "shape":
      item.shape = input.shape;
      item.text = input.text ?? "";
      break;
    case "stroke": {
      const tool = input.tool ?? "pen";
      item.points = input.points;
      item.tool = tool;
      item.thickness = input.thickness ?? STROKE_LOOK[tool].thickness;
      break;
    }
    case "text":
      item.text = input.text ?? "";
      item.fontSize = input.fontSize ?? DEFAULT_FONT_SIZE;
      break;
    case "sticky":
      item.text = input.text ?? "";
      break;
    case "topic":
      item.text = input.text ?? "";
      if (input.parent !== undefined) item.parent = input.parent;
      if (input.side !== undefined) item.side = input.side;
      break;
    case "image":
      item.file = input.file;
      item.name = input.name;
      break;
    case "file":
      item.file = input.file;
      item.name = input.name;
      item.size = input.size;
      break;
    case "link":
      item.url = input.url;
      item.title = input.title ?? hostOf(typeof input.url === "string" ? input.url : "");
      if (input.description !== undefined && input.description !== "") item.description = input.description;
      if (input.site !== undefined && input.site !== "") item.site = input.site;
      if (input.image !== undefined) item.image = input.image;
      break;
    case "table":
      item.cells = input.cells ?? emptyCells(DEFAULT_TABLE_SIZE.rows, DEFAULT_TABLE_SIZE.cols);
      break;
  }
  if (input.tags !== undefined) {
    const tags = normaliseTags(input.tags);
    if (tags.length > 0) item.tags = tags;
  }
  if (marks.batch !== undefined) item.batch = marks.batch;
  if (marks.author !== undefined) item.author = marks.author;
  const reason = checkItemFields(item.id as string, new Map(Object.entries(item)) as unknown as Y.Map<unknown>);
  if (reason !== null) throw new RangeError(reason);
  return item as Item;
}

/** Adds one item on top. Throws a RangeError for a bad field and an ItemsFullError at the cap. */
export function addItem(doc: Y.Doc, input: ItemInput, marks: ItemMarks = {}): Item {
  const item = buildItem(input, nextZ(doc), marks);
  const root = itemsOf(doc);
  if (root.size + 1 > MAX_CANVAS_ITEMS) throw new ItemsFullError();
  if (item.type !== "topic" || item.parent === undefined) {
    root.set(item.id, new Y.Map<unknown>(Object.entries(item)));
    return item;
  }
  // A new branch takes its side and its place in the same step as the add (ADR-0248).
  doc.transact(() => {
    root.set(item.id, new Y.Map<unknown>(Object.entries(item)));
    relayoutAfter(doc, [item.id]);
  });
  return getItem(doc, item.id) ?? item;
}

/**
 * Sets each given field whose value differs, in one transaction. A lock of false deletes the key.
 * Returns false for an unknown id. Throws a RangeError for a bad value or a field of another type.
 */
export function updateItem(doc: Y.Doc, id: string, patch: ItemPatch): boolean {
  if (!doc.share.has(ITEMS_ROOT)) return false;
  const entry = itemsOf(doc).get(id);
  if (!(entry instanceof Y.Map)) return false;
  const type = entry.get("type");
  if (!isItemType(type)) return false;
  const own = ITEM_FIELD_RULES[type];
  const maybe = ITEM_OPTIONAL_RULES[type];
  const changes: Array<[string, unknown]> = [];
  let tags: string[] | undefined;
  for (const [field, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (field === "tags") {
      if (!Array.isArray(value)) throw new RangeError("tags is not a list");
      tags = normaliseTags(value);
      continue;
    }
    if (field === "cellEdits") {
      if (type !== "table") throw new RangeError(`field cellEdits is not part of a ${type} item`);
      const reason = cellEditsReason(value);
      if (reason !== null) throw new RangeError(reason);
      const base = (patch.cells ?? entry.get("cells")) as TableCells;
      const cells = applyCellEdits(base, value as CellEdit[]);
      const cellsProblem = cellsReason(cells);
      if (cellsProblem !== null) throw new RangeError(cellsProblem);
      if (JSON.stringify(cells) !== JSON.stringify(entry.get("cells"))) changes.push(["cells", cells]);
      continue;
    }
    if (field === "cells" && patch.cellEdits !== undefined) continue;
    if (field === "locked") {
      if (typeof value !== "boolean") throw new RangeError("locked is not a boolean");
      if (value !== (entry.get("locked") === true)) changes.push([field, value ? true : undefined]);
      continue;
    }
    const rule = COMMON_RULES[field] ?? own[field] ?? maybe[field];
    if (rule === undefined || field === "type" || field === "createdAt") {
      throw new RangeError(`field ${field} is not part of a ${type} item`);
    }
    const reason = rule(value);
    if (reason !== null) throw new RangeError(reason);
    const held = entry.get(field);
    const same = Array.isArray(value) ? JSON.stringify(value) === JSON.stringify(held) : held === value;
    if (!same) changes.push([field, value]);
  }
  const tagsChanged = tags !== undefined && (tags.length === 0 ? entry.has("tags") : JSON.stringify(entry.get("tags")) !== JSON.stringify(tags));
  if (changes.length > 0 || tagsChanged) {
    doc.transact(() => {
      for (const [field, value] of changes) {
        if (value === undefined) entry.delete(field);
        else entry.set(field, value);
      }
      if (tagsChanged) writeTags(entry, tags!);
      // A topic takes its size from its text, and its map lays out again (ADR-0248).
      if (type === "topic" && changes.length > 0) relayoutAfter(doc, [id]);
    });
  }
  return true;
}

/** Writes cell edits over the table's current cells (ADR-0254). Returns false for an unknown id. */
export function editTableCells(doc: Y.Doc, id: string, edits: readonly CellEdit[]): boolean {
  return updateItem(doc, id, { cellEdits: edits });
}

/** Adds an empty row or column before `index`, and grows the box by one. False at the limit or for another item. */
export function tableInsert(doc: Y.Doc, id: string, axis: TableAxis, index: number): boolean {
  const item = getItem(doc, id);
  if (!item || item.type !== "table" || !item.cells) return false;
  const cells = insertLine(item.cells, axis, index);
  if (!cells) return false;
  const rows = item.cells.length;
  const cols = item.cells[0]!.length;
  const box = axis === "row" ? { height: Math.min(MAX_ITEM_SIZE, round(item.height + item.height / rows)) } : { width: Math.min(MAX_ITEM_SIZE, round(item.width + item.width / cols)) };
  return updateItem(doc, id, { cells, ...box });
}

/** Removes the row or column at `index`, and shrinks the box by one. False for the last one or another item. */
export function tableRemove(doc: Y.Doc, id: string, axis: TableAxis, index: number): boolean {
  const item = getItem(doc, id);
  if (!item || item.type !== "table" || !item.cells) return false;
  const cells = removeLine(item.cells, axis, index);
  if (!cells) return false;
  const rows = item.cells.length;
  const cols = item.cells[0]!.length;
  const box = axis === "row" ? { height: Math.max(MIN_ITEM_SIZE, round(item.height - item.height / rows)) } : { width: Math.max(MIN_ITEM_SIZE, round(item.width - item.width / cols)) };
  return updateItem(doc, id, { cells, ...box });
}

/** Deletes the given items, and the connectors at them (ADR-0243), in one transaction. Returns how many items it deleted. */
export function deleteItems(doc: Y.Doc, ids: Iterable<string>): number {
  if (!doc.share.has(ITEMS_ROOT)) return 0;
  const root = itemsOf(doc);
  const chosen = [...new Set(ids)].filter((id) => root.has(id));
  if (chosen.length === 0) return 0;
  // A topic takes its branch with it (ADR-0248).
  const { gone, parents } = topicBranch(listItems(doc), chosen);
  doc.transact(() => {
    for (const id of gone) root.delete(id);
    deleteConnectorsOf(doc, new Set(gone));
    if (parents.length > 0) relayoutAfter(doc, parents);
  });
  return gone.length;
}

/** Adds items as they stand, ids included, in one transaction. Skips a held id. Returns the count. */
export function putItems(doc: Y.Doc, items: readonly Item[]): number {
  const root = itemsOf(doc);
  const fresh = items.filter((item) => !root.has(item.id));
  if (fresh.length === 0) return 0;
  if (root.size + fresh.length > MAX_CANVAS_ITEMS) throw new ItemsFullError();
  doc.transact(() => {
    for (const item of fresh) root.set(item.id, new Y.Map<unknown>(Object.entries(item)));
  });
  return fresh.length;
}

/** Rounds to one decimal, which keeps a stroke sharp and its list short. */
function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function segmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/**
 * Simplifies a flat point list (ADR-0242): drops points within STROKE_TOLERANCE of the line through
 * their neighbours, rounds to one decimal, and keeps every nth point when more than
 * MAX_STROKE_POINTS remain. A single point comes back twice, so a dot is a stroke.
 */
export function simplifyStroke(points: readonly number[], tolerance = STROKE_TOLERANCE): number[] {
  const count = Math.floor(points.length / 2);
  if (count === 0) return [];
  if (count === 1) return [round(points[0]!), round(points[1]!), round(points[0]!), round(points[1]!)];
  const keep = new Uint8Array(count);
  keep[0] = 1;
  keep[count - 1] = 1;
  const stack: Array<[number, number]> = [[0, count - 1]];
  while (stack.length > 0) {
    const [first, last] = stack.pop()!;
    let furthest = -1;
    let distance = tolerance;
    for (let index = first + 1; index < last; index++) {
      const d = segmentDistance(
        points[index * 2]!,
        points[index * 2 + 1]!,
        points[first * 2]!,
        points[first * 2 + 1]!,
        points[last * 2]!,
        points[last * 2 + 1]!,
      );
      if (d > distance) {
        distance = d;
        furthest = index;
      }
    }
    if (furthest !== -1) {
      keep[furthest] = 1;
      stack.push([first, furthest], [furthest, last]);
    }
  }
  let kept: number[] = [];
  for (let index = 0; index < count; index++) if (keep[index]) kept.push(index);
  if (kept.length > MAX_STROKE_POINTS) {
    const step = Math.ceil(kept.length / (MAX_STROKE_POINTS - 1));
    const last = kept[kept.length - 1]!;
    kept = kept.filter((_, index) => index % step === 0);
    if (kept[kept.length - 1] !== last) kept.push(last);
  }
  return kept.flatMap((index) => [round(points[index * 2]!), round(points[index * 2 + 1]!)]);
}

/**
 * Builds a stroke input from canvas points. The box takes the line and half its width on each side,
 * and the points become relative to the box corner.
 */
export function strokeFromPoints(
  canvasPoints: readonly number[],
  options: { tool: StrokeTool; color?: ItemColour; thickness?: number },
): Extract<ItemInput, { type: "stroke" }> {
  const simple = simplifyStroke(canvasPoints);
  const thickness = options.thickness ?? STROKE_LOOK[options.tool].thickness;
  const half = thickness / 2;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let index = 0; index + 1 < simple.length; index += 2) {
    minX = Math.min(minX, simple[index]!);
    maxX = Math.max(maxX, simple[index]!);
    minY = Math.min(minY, simple[index + 1]!);
    maxY = Math.max(maxY, simple[index + 1]!);
  }
  const x = round(minX - half);
  const y = round(minY - half);
  const points = simple.map((value, index) => round(value - (index % 2 === 0 ? x : y)));
  return {
    type: "stroke",
    tool: options.tool,
    thickness,
    ...(options.color ? { color: options.color } : {}),
    x,
    y,
    width: Math.max(MIN_ITEM_SIZE, round(maxX - minX + thickness)),
    height: Math.max(MIN_ITEM_SIZE, round(maxY - minY + thickness)),
    points,
  };
}

/** The distance from a canvas point to a stroke's line, or Infinity for another type. */
export function strokeDistance(item: Item, point: { x: number; y: number }): number {
  const points = item.points;
  if (item.type !== "stroke" || !points || points.length < 4) return Infinity;
  const px = point.x - item.x;
  const py = point.y - item.y;
  let best = Infinity;
  for (let index = 0; index + 3 < points.length; index += 2) {
    best = Math.min(best, segmentDistance(px, py, points[index]!, points[index + 1]!, points[index + 2]!, points[index + 3]!));
  }
  return best;
}

function inBox(item: Item, point: { x: number; y: number }, slack: number): boolean {
  return (
    point.x >= item.x - slack &&
    point.x <= item.x + item.width + slack &&
    point.y >= item.y - slack &&
    point.y <= item.y + item.height + slack
  );
}

/**
 * The top item at a canvas point, or null (ADR-0242). A stroke counts within half its width and the
 * tolerance of its line. Any other item counts inside its box. The list runs bottom to top.
 */
export function itemAt(items: readonly Item[], point: { x: number; y: number }, tolerance: number): Item | null {
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index]!;
    if (item.type === "stroke") {
      const reach = (item.thickness ?? 1) / 2 + tolerance;
      if (inBox(item, point, reach) && strokeDistance(item, point) <= reach) return item;
    } else if (inBox(item, point, 0)) {
      return item;
    }
  }
  return null;
}

/**
 * The ids of the unlocked strokes within reach of an eraser path, a flat list of canvas points. The
 * path samples each segment at the tolerance, so a fast sweep still meets a line it crosses.
 */
export function strokesNear(items: readonly Item[], path: readonly number[], tolerance: number): string[] {
  const samples: Array<{ x: number; y: number }> = [];
  const step = Math.max(1, tolerance);
  for (let index = 0; index + 1 < path.length; index += 2) {
    const x = path[index]!;
    const y = path[index + 1]!;
    if (index >= 2) {
      const fromX = path[index - 2]!;
      const fromY = path[index - 1]!;
      const parts = Math.min(200, Math.ceil(Math.hypot(x - fromX, y - fromY) / step));
      for (let part = 1; part < parts; part++) {
        samples.push({ x: fromX + ((x - fromX) * part) / parts, y: fromY + ((y - fromY) * part) / parts });
      }
    }
    samples.push({ x, y });
  }
  const hit: string[] = [];
  for (const item of items) {
    if (item.type !== "stroke" || item.locked) continue;
    const reach = (item.thickness ?? 1) / 2 + tolerance;
    if (samples.some((sample) => inBox(item, sample, reach) && strokeDistance(item, sample) <= reach)) hit.push(item.id);
  }
  return hit;
}

/**
 * The outline of a shape as a flat polygon in box coordinates, for the shapes that are polygons.
 * A rectangle, a rounded box, and a circle answer null, and each renderer draws its own primitive.
 */
export function shapeOutline(shape: ShapeKind, width: number, height: number): number[] | null {
  const w = width;
  const h = height;
  switch (shape) {
    case "diamond":
      return [w / 2, 0, w, h / 2, w / 2, h, 0, h / 2];
    case "triangle":
      return [w / 2, 0, w, h, 0, h];
    case "hexagon":
      return [w / 4, 0, (w * 3) / 4, 0, w, h / 2, (w * 3) / 4, h, w / 4, h, 0, h / 2];
    case "star": {
      const points: number[] = [];
      for (let index = 0; index < 10; index++) {
        const angle = -Math.PI / 2 + (index * Math.PI) / 5;
        const reach = index % 2 === 0 ? 0.5 : 0.2;
        points.push(round(w / 2 + Math.cos(angle) * w * reach), round(h / 2 + Math.sin(angle) * h * reach + h * 0.05));
      }
      return points;
    }
    case "arrow":
      return [0, h * 0.3, w * 0.62, h * 0.3, w * 0.62, 0, w, h / 2, w * 0.62, h, w * 0.62, h * 0.7, 0, h * 0.7];
    default:
      return null;
  }
}

/** The box inside a shape where its text fits, in box coordinates. */
export function shapeTextBox(shape: ShapeKind, width: number, height: number): { x: number; y: number; width: number; height: number } {
  const inset = { x: 0.08, y: 0.08 };
  if (shape === "diamond" || shape === "circle" || shape === "star") Object.assign(inset, { x: 0.2, y: 0.2 });
  if (shape === "triangle") return { x: width * 0.25, y: height * 0.45, width: width * 0.5, height: height * 0.5 };
  if (shape === "hexagon") Object.assign(inset, { x: 0.18 });
  if (shape === "arrow") return { x: width * 0.04, y: height * 0.3, width: width * 0.6, height: height * 0.4 };
  return { x: width * inset.x, y: height * inset.y, width: width * (1 - inset.x * 2), height: height * (1 - inset.y * 2) };
}

const INPUT_COMMON = ["type", "x", "y", "width", "height", "color", "z", "tags"] as const;
const INPUT_OWN: Readonly<Record<ItemType, readonly string[]>> = {
  shape: ["shape", "text"],
  stroke: ["points", "tool", "thickness"],
  text: ["text", "fontSize"],
  sticky: ["text"],
  topic: ["text", "parent", "side"],
  image: ["file", "name"],
  file: ["file", "name", "size"],
  link: ["url", "title", "description", "site", "image"],
  table: ["cells"],
};
const PATCH_FIELDS = [
  "x",
  "y",
  "width",
  "height",
  "z",
  "color",
  "locked",
  "shape",
  "text",
  "points",
  "tool",
  "thickness",
  "fontSize",
  "parent",
  "side",
  "tags",
  "name",
  "title",
  "description",
  "site",
  "image",
  "cells",
  "cellEdits",
] as const;

const REQUIRED_INPUT: Readonly<Record<ItemType, readonly string[]>> = {
  shape: [],
  stroke: [],
  text: [],
  sticky: [],
  topic: [],
  image: ["file", "name"],
  file: ["file", "name", "size"],
  link: ["url"],
  table: [],
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fieldReason(field: string, value: unknown): string | null {
  if (field === "locked") return typeof value === "boolean" ? null : "locked is not a boolean";
  if (field === "cellEdits") return cellEditsReason(value);
  for (const rules of [COMMON_RULES, ...Object.values(ITEM_FIELD_RULES), ...Object.values(ITEM_OPTIONAL_RULES)]) {
    const rule = rules[field];
    if (rule) return rule(value);
  }
  return `unknown field ${field}`;
}

/** Parses a REST or MCP item body: a type and its fields. Throws a StickyInputError naming the rule. */
export function parseItemInput(body: unknown): ItemInput {
  if (!isPlainObject(body)) throw new StickyInputError("body is not an object");
  if (!isItemType(body.type)) throw new StickyInputError(`type is not one of ${ITEM_TYPES.join(", ")}`);
  const allowed = new Set<string>([...INPUT_COMMON, ...INPUT_OWN[body.type]]);
  for (const key of Object.keys(body)) if (!allowed.has(key)) throw new StickyInputError(`unknown field ${key}`);
  const out: Record<string, unknown> = { ...body };
  for (const [field, value] of Object.entries(body)) {
    if (field === "type") continue;
    if (field === "tags") {
      out.tags = readTagList(value);
      continue;
    }
    const reason = fieldReason(field, value);
    if (reason !== null) throw new StickyInputError(reason);
  }
  // A new branch takes its place from the layout, so it needs none (ADR-0248).
  if (body.type === "topic" && "parent" in body) {
    out.x = body.x ?? 0;
    out.y = body.y ?? 0;
  }
  if (!("x" in out) || !("y" in out)) throw new StickyInputError("x and y are required");
  if (body.type === "shape" && !("shape" in body)) throw new StickyInputError("shape is missing");
  if (body.type === "stroke" && !("points" in body)) throw new StickyInputError("points is missing");
  for (const needed of REQUIRED_INPUT[body.type]) if (!(needed in body)) throw new StickyInputError(`${needed} is missing`);
  return out as ItemInput;
}

function readTagList(value: unknown): string[] {
  if (!Array.isArray(value)) throw new StickyInputError("tags is not a list");
  try {
    return normaliseTags(value);
  } catch (error) {
    throw new StickyInputError(error instanceof Error ? error.message : "tags breaks the tag rules");
  }
}

/** Parses a REST or MCP patch body. Throws a StickyInputError for an empty patch or a bad field. */
export function parseItemPatch(body: unknown): ItemPatch {
  if (!isPlainObject(body)) throw new StickyInputError("body is not an object");
  const keys = Object.keys(body);
  if (keys.length === 0) throw new StickyInputError("patch is empty");
  const out: Record<string, unknown> = { ...body };
  for (const key of keys) {
    if (!(PATCH_FIELDS as readonly string[]).includes(key)) throw new StickyInputError(`unknown field ${key}`);
    if (key === "tags") {
      out.tags = readTagList(body[key]);
      continue;
    }
    const reason = fieldReason(key, body[key]);
    if (reason !== null) throw new StickyInputError(reason);
  }
  return out as ItemPatch;
}
