import * as Y from "yjs";
import {
  DEFAULT_STICKY_ITEM_SIZE,
  ITEMS_ROOT,
  ItemsFullError,
  MAX_CANVAS_ITEMS,
  MAX_ITEM_TEXT_LENGTH,
  addItem,
  itemsOf,
  type Item,
  type ItemColour,
  type ItemInput,
  type ItemMarks,
} from "./items";
import { isLinkAddress } from "./richText";

/**
 * The paste rule (ADR-0255): pasted lines become plain stickies in a near-square grid centred on a
 * point. The page, the line route, and the MCP tool share it.
 */

/** The most lines one paste turns into stickies. */
export const MAX_PASTE_LINES = 200;
/** The gap between pasted stickies, in canvas pixels. */
export const PASTE_GAP = 24;

// A leading bullet, dot, or number mark goes: "- ", "* ", "+ ", "• ", "1. ", or "1) ".
const LEAD_MARK = /^(?:[-*+\u2022]|\d{1,4}[.)])\s+/;
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/** The non-empty lines of a paste, trimmed and without list marks, up to MAX_PASTE_LINES. */
export function linesOf(text: string): string[] {
  const lines: string[] = [];
  for (const raw of text.split(/\r\n|\r|\n/)) {
    const line = [...raw.replace(CONTROL, "").trim().replace(LEAD_MARK, "").trim()].slice(0, MAX_ITEM_TEXT_LENGTH).join("");
    if (line === "") continue;
    lines.push(line);
    if (lines.length === MAX_PASTE_LINES) break;
  }
  return lines;
}

/** Whether the text is one http or https address and nothing else. */
export function isWebAddress(text: string): boolean {
  const value = text.trim();
  if (value === "" || /\s/.test(value) || !/^https?:\/\//i.test(value) || !isLinkAddress(value)) return false;
  try {
    return new URL(value).hostname !== "";
  } catch {
    return false;
  }
}

/** Plain sticky inputs for the lines, in reading order, in a grid of ceil(sqrt(n)) columns centred on a point. */
export function gridOfLines(
  lines: readonly string[],
  centre: { x: number; y: number },
  options: { color?: ItemColour; size?: number; gap?: number } = {},
): Array<Extract<ItemInput, { type: "sticky" }>> {
  const size = options.size ?? DEFAULT_STICKY_ITEM_SIZE;
  const gap = options.gap ?? PASTE_GAP;
  const count = Math.min(lines.length, MAX_PASTE_LINES);
  if (count === 0) return [];
  const cols = Math.ceil(Math.sqrt(count));
  const rows = Math.ceil(count / cols);
  const left = Math.round(centre.x - (cols * size + (cols - 1) * gap) / 2);
  const top = Math.round(centre.y - (rows * size + (rows - 1) * gap) / 2);
  return lines.slice(0, count).map((text, index) => ({
    type: "sticky",
    text,
    x: left + (index % cols) * (size + gap),
    y: top + Math.floor(index / cols) * (size + gap),
    ...(options.color ? { color: options.color } : {}),
  }));
}

/** Adds one plain sticky per pasted line in one transaction, and returns them. Throws an ItemsFullError at the cap. */
export function addLineStickies(
  doc: Y.Doc,
  text: string,
  centre: { x: number; y: number },
  options: { color?: ItemColour; marks?: ItemMarks } = {},
): Item[] {
  const inputs = gridOfLines(linesOf(text), centre, options.color ? { color: options.color } : {});
  if (inputs.length === 0) return [];
  const held = doc.share.has(ITEMS_ROOT) ? itemsOf(doc).size : 0;
  if (held + inputs.length > MAX_CANVAS_ITEMS) throw new ItemsFullError();
  const added: Item[] = [];
  doc.transact(() => {
    for (const input of inputs) added.push(addItem(doc, input, options.marks));
  });
  return added;
}
