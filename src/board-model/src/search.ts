import * as Y from "yjs";
import { listConnectors, listFrames, listLanes } from "./boardObjects";
import { getSticky, listStickiesUnsorted, stickiesOf } from "./index";
import { listItems } from "./items";
import { tagKey, tagsOf } from "./tags";
import { plainText } from "./richText";
import { boundingBox, styleForSticky } from "./image/stickyStyles";

/**
 * Board search (ADR-0249): one pure function over a list of sources. Each source gives the text of
 * one kind of board object with its box. The page, the REST route, and the MCP tool share it, and a
 * later kind, such as comments, adds a source to SEARCH_SOURCES.
 */

/** The longest query, in characters. */
export const MAX_SEARCH_QUERY = 200;
/** The matches one page holds when the caller names no limit, and at most. */
export const DEFAULT_SEARCH_LIMIT = 50;
export const MAX_SEARCH_LIMIT = 500;

export type SearchBox = { x: number; y: number; width: number; height: number };

/** One piece of searchable text. A lane's box spans no width, so a reader moves to its height only. */
export type SearchEntry = {
  kind: string;
  id: string;
  field: string;
  text: string;
  /** The box, or a function that works it out from the board and the id, so a source pays for boxes of matches only. */
  box: SearchBox | ((doc: Y.Doc, id: string) => SearchBox);
  /** The tags of the object, which a tag filter reads. */
  tags?: readonly string[];
};

export type SearchSource = (doc: Y.Doc) => SearchEntry[];

export type SearchMatch = { kind: string; id: string; field: string; text: string; box: SearchBox };

export type SearchOptions = { query?: string; tag?: string; limit?: number };

// eslint-disable-next-line no-control-regex
const ASCII = /^[\u0000-\u007f]*$/;

/** Folds text for a match: Unicode NFKD, with the accents dropped, in lower case. */
export function foldText(text: string): string {
  // Plain ASCII holds no accents, so lower case alone folds it.
  if (ASCII.test(text)) return text.toLowerCase();
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
}

function tagEntries(kind: string, id: string, tags: readonly string[], box: SearchEntry["box"]): SearchEntry[] {
  return tags.map((tag) => ({ kind, id, field: "tag", text: tag, box, tags }));
}

function stickyBox(doc: Y.Doc, id: string): SearchBox {
  const sticky = getSticky(doc, id)!;
  const size = boundingBox(styleForSticky(sticky));
  return { x: sticky.x, y: sticky.y, width: size.width, height: size.height };
}

const stickySource: SearchSource = (doc) => {
  const out: SearchEntry[] = [];
  // It reads the text fields straight from each map and the whole sticky for a match only.
  for (const [id, entry] of stickiesOf(doc)) {
    if (!(entry instanceof Y.Map)) continue;
    const text = entry.get("text");
    const note = entry.get("note");
    const tags = tagsOf({ tags: entry.get("tags") as readonly string[] | undefined });
    const box = stickyBox;
    // Formatted text matches by its words (ADR-0251).
    out.push({ kind: "sticky", id, field: "text", text: typeof text === "string" ? plainText(text) : "", box, tags });
    if (typeof note === "string" && note !== "") out.push({ kind: "sticky", id, field: "note", text: note, box, tags });
    out.push(...tagEntries("sticky", id, tags, box));
  }
  return out;
};

const itemSource: SearchSource = (doc) => {
  const out: SearchEntry[] = [];
  for (const item of listItems(doc)) {
    const box = { x: item.x, y: item.y, width: item.width, height: item.height };
    const tags = tagsOf(item);
    out.push({ kind: "item", id: item.id, field: "text", text: plainText(item.text ?? ""), box, tags });
    // Link cards, file and image names, and table cells (ADR-0252 to ADR-0254).
    if (item.title) out.push({ kind: "item", id: item.id, field: "title", text: item.title, box, tags });
    if (item.description) out.push({ kind: "item", id: item.id, field: "description", text: item.description, box, tags });
    if (item.url) out.push({ kind: "item", id: item.id, field: "url", text: item.url, box, tags });
    if (item.name) out.push({ kind: "item", id: item.id, field: "name", text: item.name, box, tags });
    if (item.cells) out.push({ kind: "item", id: item.id, field: "cells", text: item.cells.map((row) => row.join(" \u2502 ")).join("\n"), box, tags });
    out.push(...tagEntries("item", item.id, tags, box));
  }
  return out;
};

const structureSource: SearchSource = (doc) => [
  ...listFrames(doc).map((frame) => ({
    kind: "frame",
    id: frame.id,
    field: "name",
    text: frame.name,
    box: { x: frame.x, y: frame.y, width: frame.width, height: frame.height },
  })),
  ...listLanes(doc).map((lane) => ({ kind: "lane", id: lane.id, field: "name", text: lane.name, box: { x: 0, y: lane.y, width: 0, height: lane.height } })),
];

const connectorSource: SearchSource = (doc) => {
  const labelled = listConnectors(doc).filter((connector) => connector.label);
  if (labelled.length === 0) return [];
  const centres = new Map<string, { x: number; y: number }>();
  for (const sticky of listStickiesUnsorted(doc)) {
    const size = boundingBox(styleForSticky(sticky));
    centres.set(sticky.id, { x: sticky.x + size.width / 2, y: sticky.y + size.height / 2 });
  }
  for (const item of listItems(doc)) centres.set(item.id, { x: item.x + item.width / 2, y: item.y + item.height / 2 });
  const out: SearchEntry[] = [];
  for (const connector of labelled) {
    const from = centres.get(connector.from);
    const to = centres.get(connector.to);
    if (!from || !to) continue;
    const box = { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), width: Math.abs(to.x - from.x), height: Math.abs(to.y - from.y) };
    out.push({ kind: "connector", id: connector.id, field: "label", text: connector.label!, box });
  }
  return out;
};

/** The sources the search reads, in order. Bundle 6 adds comments here. */
export const SEARCH_SOURCES: SearchSource[] = [stickySource, itemSource, structureSource, connectorSource];

/**
 * Searches the board (ADR-0249). A match holds the query, ignoring case and accents. Each object
 * matches once, by its first matching field. A tag keeps only the objects that hold it, and a tag
 * with no query lists them all. Matches run top to bottom, then left to right.
 * Throws a RangeError for a query longer than MAX_SEARCH_QUERY.
 */
export function searchBoard(doc: Y.Doc, options: SearchOptions): { matches: SearchMatch[]; total: number } {
  const raw = options.query ?? "";
  if (raw.length > MAX_SEARCH_QUERY) throw new RangeError(`query exceeds ${MAX_SEARCH_QUERY} characters`);
  const needle = foldText(raw.trim());
  const tag = options.tag?.trim() ? tagKey(options.tag.trim()) : null;
  if (needle === "" && tag === null) return { matches: [], total: 0 };
  const limit = Math.max(1, Math.min(MAX_SEARCH_LIMIT, Math.floor(options.limit ?? DEFAULT_SEARCH_LIMIT)));
  const found = new Map<string, SearchMatch>();
  for (const source of SEARCH_SOURCES) {
    for (const entry of source(doc)) {
      // The cheap tests run first, so only a match pays for its key.
      if (tag !== null && !(entry.tags ?? []).some((name) => tagKey(name) === tag)) continue;
      if (needle !== "" && !foldText(entry.text).includes(needle)) continue;
      const key = `${entry.kind}:${entry.id}`;
      if (found.has(key)) continue;
      const box = typeof entry.box === "function" ? entry.box(doc, entry.id) : entry.box;
      found.set(key, { kind: entry.kind, id: entry.id, field: entry.field, text: entry.text, box });
    }
  }
  const matches = [...found.values()].sort(
    (a, b) => a.box.y - b.box.y || a.box.x - b.box.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
  return { matches: matches.slice(0, limit), total: matches.length };
}
