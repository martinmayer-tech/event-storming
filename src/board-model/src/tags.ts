import * as Y from "yjs";
import type { ItemColour } from "./items";

/**
 * Tags (ADR-0250): a sticky or an item holds `tags`, a list of up to MAX_TAGS names. A name reads the
 * same in the file, the export, and the tools, so no second root keeps ids in step. This module reads
 * the roots by name, since index.ts and items.ts both load it.
 */

/** The field that holds the tags of a sticky or an item. */
export const TAGS_FIELD = "tags";
/** The most tags one sticky or item holds. */
export const MAX_TAGS = 10;
/** The longest tag name, in code points. */
export const MAX_TAG_LENGTH = 32;

/** The bright palette colours a tag takes. White and black read as no colour on a chip. */
export const TAG_COLOURS: readonly ItemColour[] = ["yellow", "orange", "red", "pink", "purple", "blue", "navy", "teal", "green", "grey"];

// It also refuses line separators and direction controls, as connector labels do (ADR-0244).
// eslint-disable-next-line no-control-regex
const CONTROL_PATTERN = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;

/** The key that makes two names the same tag: the name in lower case. */
export function tagKey(name: string): string {
  return name.toLowerCase();
}

/** Trims a name and folds its inner spaces to one. Returns null for a name that breaks a rule. */
export function normaliseTag(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw.trim().replace(/\s+/g, " ");
  const length = [...name].length;
  if (length === 0 || length > MAX_TAG_LENGTH) return null;
  if (CONTROL_PATTERN.test(name) || name.includes(",")) return null;
  return name;
}

/**
 * Normalises a list of names and drops a name that repeats an earlier one in another case.
 * Throws a RangeError for a bad name or more than MAX_TAGS names.
 */
export function normaliseTags(list: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const name = normaliseTag(raw);
    if (name === null) throw new RangeError(`tags holds a name that is empty, longer than ${MAX_TAG_LENGTH}, or holds a comma or a control character`);
    const key = tagKey(name);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  if (out.length > MAX_TAGS) throw new RangeError(`tags holds more than ${MAX_TAGS} names`);
  return out;
}

/** Checks a stored tag list: 1 to MAX_TAGS normalised names, unique without regard to case. */
export function tagsReason(value: unknown): string | null {
  if (!Array.isArray(value)) return "tags is not a list";
  if (value.length === 0 || value.length > MAX_TAGS) return `tags holds 0 or more than ${MAX_TAGS} names`;
  const seen = new Set<string>();
  for (const name of value) {
    if (typeof name !== "string" || normaliseTag(name) !== name) return "tags holds a name that breaks the tag rules";
    const key = tagKey(name);
    if (seen.has(key)) return "tags holds a name twice";
    seen.add(key);
  }
  return null;
}

/** The tags of a sticky or an item, or an empty list. */
export function tagsOf(entry: { tags?: readonly string[] }): readonly string[] {
  return Array.isArray(entry.tags) ? entry.tags : [];
}

/** Whether a sticky or an item holds a tag, without regard to case. */
export function hasTag(entry: { tags?: readonly string[] }, tag: string): boolean {
  const key = tagKey(tag.trim());
  return tagsOf(entry).some((name) => tagKey(name) === key);
}

/** The palette colour of a tag, from a hash of its lower-case name, so every reader agrees. */
export function tagColour(name: string): ItemColour {
  let hash = 2166136261;
  for (const char of tagKey(name)) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 16777619);
  }
  return TAG_COLOURS[(hash >>> 0) % TAG_COLOURS.length]!;
}

const TAGGED_ROOTS = ["stickies", "items"] as const;

/** Each tag of the board with the count of its holders, most used first, then by name. The first spelling names it. */
export function listTags(doc: Y.Doc): Array<{ name: string; count: number }> {
  const counts = new Map<string, { name: string; count: number }>();
  for (const rootName of TAGGED_ROOTS) {
    if (!doc.share.has(rootName)) continue;
    for (const entry of doc.getMap<Y.Map<unknown>>(rootName).values()) {
      if (!(entry instanceof Y.Map)) continue;
      const tags = entry.get(TAGS_FIELD);
      if (!Array.isArray(tags)) continue;
      for (const name of tags) {
        if (typeof name !== "string") continue;
        const key = tagKey(name);
        const held = counts.get(key);
        if (held) held.count++;
        else counts.set(key, { name, count: 1 });
      }
    }
  }
  return [...counts.values()].sort((a, b) => b.count - a.count || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

/** Writes normalised tags to one map entry. An empty list deletes the field. Returns whether it changed. */
export function writeTags(entry: Y.Map<unknown>, tags: readonly string[]): boolean {
  const held = entry.get(TAGS_FIELD);
  if (tags.length === 0) {
    if (!entry.has(TAGS_FIELD)) return false;
    entry.delete(TAGS_FIELD);
    return true;
  }
  if (Array.isArray(held) && held.length === tags.length && held.every((name, index) => name === tags[index])) return false;
  entry.set(TAGS_FIELD, [...tags]);
  return true;
}

/**
 * Sets the tags of a sticky or an item by id, in one transaction. Throws a RangeError for a bad list.
 * Returns false for an unknown id.
 */
export function setTags(doc: Y.Doc, id: string, tags: readonly unknown[]): boolean {
  const clean = normaliseTags(tags);
  for (const rootName of TAGGED_ROOTS) {
    if (!doc.share.has(rootName)) continue;
    const entry = doc.getMap<Y.Map<unknown>>(rootName).get(id);
    if (!(entry instanceof Y.Map)) continue;
    doc.transact(() => {
      writeTags(entry, clean);
    });
    return true;
  }
  return false;
}

/** The look of a tag chip under a sticky or an item, on the page and in the image (ADR-0250). */
export const TAG_CHIP = { height: 18, fontSize: 11, padding: 6, gap: 4, offset: 6, radius: 9 } as const;

/** The width of a tag chip, from an average character width, so every reader lays chips out alike. */
export function tagChipWidth(name: string): number {
  return Math.ceil([...name].length * TAG_CHIP.fontSize * 0.6) + TAG_CHIP.padding * 2;
}

/**
 * The places of the chips of a tag list under a box, left to right, wrapping at the box width. Each
 * place holds the chip's name, its box, and its colour.
 */
export function tagChipPlaces(
  tags: readonly string[],
  box: { x: number; y: number; width: number; height: number },
): Array<{ name: string; x: number; y: number; width: number; colour: ItemColour }> {
  const out: Array<{ name: string; x: number; y: number; width: number; colour: ItemColour }> = [];
  let x = box.x;
  let y = box.y + box.height + TAG_CHIP.offset;
  for (const name of tags) {
    const width = tagChipWidth(name);
    if (x > box.x && x + width > box.x + Math.max(box.width, width)) {
      x = box.x;
      y += TAG_CHIP.height + TAG_CHIP.gap;
    }
    out.push({ name, x, y, width, colour: tagColour(name) });
    x += width + TAG_CHIP.gap;
  }
  return out;
}
