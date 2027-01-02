import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  MAX_TAGS,
  TAG_COLOURS,
  StickyInputError,
  addItem,
  addSticky,
  checkItemFields,
  checkStickyValue,
  getItem,
  getSticky,
  itemsOf,
  listTags,
  normaliseTag,
  normaliseTags,
  parseItemInput,
  parseItemPatch,
  parseStickyInput,
  parseStickyPatch,
  setTags,
  stickiesOf,
  tagColour,
  updateItem,
  updateSticky,
} from "../src/index";

describe("0000244 REQ-005 tag names (ADR-0250)", () => {
  it("trims, folds spaces, and refuses bad names", () => {
    expect(normaliseTag("  big   risk ")).toBe("big risk");
    expect(normaliseTag("")).toBeNull();
    expect(normaliseTag("a,b")).toBeNull();
    expect(normaliseTag("risk\u202e")).toBeNull();
    expect(normaliseTag("a\u2066b")).toBeNull();
    expect(normaliseTag("a\u0085b")).toBeNull();
    expect(normaliseTag("x".repeat(33))).toBeNull();
    expect(normaliseTag("tab\u0001")).toBeNull();
    expect(normaliseTag(5)).toBeNull();
  });

  it("keeps the first spelling of a name that differs only in case", () => {
    expect(normaliseTags(["Risk", "risk", " RISK ", "idea"])).toEqual(["Risk", "idea"]);
  });

  it("refuses more than ten names", () => {
    const eleven = Array.from({ length: MAX_TAGS + 1 }, (_, index) => `t${index}`);
    expect(() => normaliseTags(eleven)).toThrow(RangeError);
  });

  it("gives a name the same bright colour every time, whatever its case", () => {
    expect(tagColour("Risk")).toBe(tagColour("risk"));
    expect(TAG_COLOURS).not.toContain("white");
    expect(TAG_COLOURS).toContain(tagColour("anything"));
  });
});

describe("0000244 REQ-005 tags on stickies and items (ADR-0250)", () => {
  it("sets, dedupes, and clears tags on a sticky", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order placed", x: 0, y: 0, tags: ["Risk", "risk"] });
    expect(getSticky(doc, sticky.id)?.tags).toEqual(["Risk"]);
    updateSticky(doc, sticky.id, { tags: ["idea", "Risk"] });
    expect(getSticky(doc, sticky.id)?.tags).toEqual(["idea", "Risk"]);
    updateSticky(doc, sticky.id, { tags: [] });
    expect(stickiesOf(doc).get(sticky.id)?.has("tags")).toBe(false);
  });

  it("sets and clears tags on an item, and setTags finds either kind", () => {
    const doc = new Y.Doc();
    const shape = addItem(doc, { type: "shape", shape: "rectangle", x: 0, y: 0, tags: ["risk"] });
    expect(getItem(doc, shape.id)?.tags).toEqual(["risk"]);
    updateItem(doc, shape.id, { tags: [] });
    expect(itemsOf(doc).get(shape.id)?.has("tags")).toBe(false);
    const sticky = addSticky(doc, { text: "Paid", x: 0, y: 0 });
    expect(setTags(doc, sticky.id, ["done"])).toBe(true);
    expect(setTags(doc, shape.id, ["done"])).toBe(true);
    expect(setTags(doc, "00000000-0000-4000-8000-000000000000", ["x"])).toBe(false);
  });

  it("counts the tags of the board, most used first", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "a", x: 0, y: 0, tags: ["risk", "idea"] });
    addItem(doc, { type: "sticky", x: 0, y: 0, tags: ["Risk"] });
    expect(listTags(doc)).toEqual([
      { name: "risk", count: 2 },
      { name: "idea", count: 1 },
    ]);
  });

  it("the update check refuses eleven tags, a duplicate, and a list of numbers", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "a", x: 0, y: 0 });
    const map = stickiesOf(doc).get(sticky.id)!;
    map.set("tags", Array.from({ length: 11 }, (_, index) => `t${index}`));
    expect(checkStickyValue(sticky.id, map)).toMatch(/tags/);
    map.set("tags", ["a", "A"]);
    expect(checkStickyValue(sticky.id, map)).toMatch(/tags/);
    map.set("tags", ["ok"]);
    expect(checkStickyValue(sticky.id, map)).toBeNull();
    const item = addItem(doc, { type: "text", x: 0, y: 0 });
    const entry = itemsOf(doc).get(item.id)!;
    entry.set("tags", [1, 2]);
    expect(checkItemFields(item.id, entry)).toMatch(/tags/);
  });

  it("the body parsers read tags and refuse bad ones", () => {
    expect(parseStickyInput({ text: "a", x: 0, y: 0, tags: [" risk "] }).tags).toEqual(["risk"]);
    expect(parseStickyPatch({ tags: [] }).tags).toEqual([]);
    expect(() => parseStickyPatch({ tags: "risk" })).toThrow(StickyInputError);
    expect(parseItemInput({ type: "sticky", x: 0, y: 0, tags: ["a"] })).toMatchObject({ tags: ["a"] });
    expect(parseItemPatch({ tags: ["b", "B"] }).tags).toEqual(["b"]);
    expect(() => parseItemPatch({ tags: ["a,b"] })).toThrow(StickyInputError);
  });
});

describe("0000244 REQ-005 tags in the board image (ADR-0250)", () => {
  it("draws a chip for each tag under its sticky and item", async () => {
    const { renderBoardSvg, approximateMeasure } = await import("../src/image/index");
    const { listItems, listStickies } = await import("../src/index");
    const doc = new Y.Doc();
    addSticky(doc, { text: "Paid", x: 0, y: 0, tags: ["risk", "idea"] });
    addItem(doc, { type: "sticky", x: 400, y: 0, tags: ["risk"] });
    const { svg } = renderBoardSvg(
      { stickies: listStickies(doc), items: listItems(doc) },
      { measures: { plain: approximateMeasure, bold: approximateMeasure } },
    );
    expect(svg.match(/class="tag"/g)).toHaveLength(3);
    expect(svg).toContain(">idea</text>");
  });
});
