import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  MAX_PASTE_LINES,
  MAX_TABLE_COLUMNS,
  addItem,
  addLineStickies,
  editTableCells,
  getItem,
  gridOfLines,
  isWebAddress,
  itemsOf,
  linesOf,
  linksOf,
  parseItemInput,
  parseItemPatch,
  parseRichText,
  plainText,
  checkItemFields,
  searchBoard,
  tableCellAt,
  tableInsert,
  tableRemove,
  addSticky,
  boardImageInputOf,
} from "../src/index";
import { approximateMeasure, renderBoardSvg } from "../src/image";

const FILE = "7b1f0d64-0f7e-4d8b-9a55-2f3f5b0f5a11";

describe("0000245 REQ-001 rich text markup (ADR-0251)", () => {
  it("reads bold, italic, lists, and links", () => {
    const lines = parseRichText("**Ship** it *now*\n- one\n2. two [docs](https://example.com/a)");
    expect(lines[0]).toEqual({
      kind: "plain",
      runs: [{ text: "Ship", bold: true }, { text: " it " }, { text: "now", italic: true }],
    });
    expect(lines[1]).toEqual({ kind: "bullet", runs: [{ text: "one" }] });
    expect(lines[2]).toEqual({
      kind: "number",
      marker: "2.",
      runs: [{ text: "two " }, { text: "docs", link: "https://example.com/a" }],
    });
  });

  it("keeps marks that do not close, snake case, and links of other schemes as typed", () => {
    expect(plainText("2 * 3 * 4")).toBe("2 * 3 * 4");
    expect(plainText("snake_case_name")).toBe("snake_case_name");
    expect(plainText("** not bold**")).toBe("** not bold**");
    expect(linksOf("[x](javascript:alert(1)) <b>hi</b>")).toEqual([]);
    expect(plainText("[x](javascript:alert(1))")).toBe("[x](javascript:alert(1))");
  });

  it("gives the plain words with bullets, for search and fitted stickies", () => {
    expect(plainText("**Order** placed\n- one\n3. three")).toBe("Order placed\n\u2022 one\n3. three");
    expect(linksOf("see [a](https://a.example) and [b](mailto:b@example.com)")).toEqual([
      { label: "a", url: "https://a.example" },
      { label: "b", url: "mailto:b@example.com" },
    ]);
  });

  it("lets search match across marks", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "**Order** placed", x: 0, y: 0 });
    const shape = addItem(doc, { type: "shape", shape: "rectangle", text: "*Pay* now", x: 0, y: 300 });
    expect(searchBoard(doc, { query: "order placed" }).matches.map((match) => match.id)).toEqual([sticky.id]);
    expect(searchBoard(doc, { query: "pay now" }).matches.map((match) => match.id)).toEqual([shape.id]);
  });
});

describe("0000246 REQ-002 image and file items (ADR-0252)", () => {
  it("adds an image and a file with their fields", () => {
    const doc = new Y.Doc();
    const image = addItem(doc, { type: "image", file: FILE, name: "cat.png", x: 0, y: 0, width: 300, height: 200 });
    const file = addItem(doc, { type: "file", file: FILE, name: "plan.pdf", size: 1234, x: 0, y: 300 });
    expect(image).toMatchObject({ type: "image", file: FILE, name: "cat.png", width: 300 });
    expect(file).toMatchObject({ type: "file", name: "plan.pdf", size: 1234 });
    expect(searchBoard(doc, { query: "plan.pdf" }).matches.map((match) => match.id)).toEqual([file.id]);
  });

  it("refuses a bad file id, a name with a path, and a negative size", () => {
    const doc = new Y.Doc();
    expect(() => addItem(doc, { type: "image", file: "nope", name: "a.png", x: 0, y: 0 })).toThrow(RangeError);
    expect(() => addItem(doc, { type: "image", file: FILE, name: "../a.png", x: 0, y: 0 })).toThrow(RangeError);
    expect(() => addItem(doc, { type: "file", file: FILE, name: "a", size: -1, x: 0, y: 0 })).toThrow(RangeError);
    expect(() => parseItemInput({ type: "image", name: "a.png", x: 0, y: 0 })).toThrow("file is missing");
  });
});

describe("0000247 REQ-003 link items (ADR-0253)", () => {
  it("adds a link card with the host as its default title", () => {
    const doc = new Y.Doc();
    const link = addItem(doc, { type: "link", url: "https://example.com/launch", x: 0, y: 0 });
    expect(link).toMatchObject({ type: "link", url: "https://example.com/launch", title: "example.com" });
    const full = addItem(doc, { type: "link", url: "https://a.example", title: "Launch", description: "The plan", site: "A", image: FILE, x: 0, y: 0 });
    expect(full.description).toBe("The plan");
    expect(searchBoard(doc, { query: "the plan" }).matches.map((match) => match.id)).toEqual([full.id]);
  });

  it("refuses another scheme", () => {
    const doc = new Y.Doc();
    expect(() => addItem(doc, { type: "link", url: "javascript:alert(1)", x: 0, y: 0 })).toThrow(RangeError);
    expect(() => addItem(doc, { type: "link", url: "file:///etc/passwd", x: 0, y: 0 })).toThrow(RangeError);
    expect(isWebAddress("https://example.com/a?b=1")).toBe(true);
    expect(isWebAddress("see https://example.com")).toBe(false);
    expect(isWebAddress("https://a.example\nhttps://b.example")).toBe(false);
  });
});

describe("0000248 REQ-004 tables (ADR-0254)", () => {
  it("adds a 3 by 3 table and edits cells without writing an old copy", () => {
    const doc = new Y.Doc();
    const table = addItem(doc, { type: "table", x: 0, y: 0 });
    expect(table.cells).toEqual([
      ["", "", ""],
      ["", "", ""],
      ["", "", ""],
    ]);
    editTableCells(doc, table.id, [{ row: 0, col: 0, text: "Who" }]);
    editTableCells(doc, table.id, [{ row: 2, col: 1, text: "What" }]);
    expect(getItem(doc, table.id)!.cells).toEqual([
      ["Who", "", ""],
      ["", "", ""],
      ["", "What", ""],
    ]);
    expect(searchBoard(doc, { query: "what" }).matches.map((match) => match.id)).toEqual([table.id]);
  });

  it("inserts and removes rows and columns, and grows the box", () => {
    const doc = new Y.Doc();
    const table = addItem(doc, { type: "table", x: 0, y: 0, cells: [["a", "b"], ["c", "d"]], width: 200, height: 100 });
    tableInsert(doc, table.id, "column", 1);
    let held = getItem(doc, table.id)!;
    expect(held.cells).toEqual([["a", "", "b"], ["c", "", "d"]]);
    expect(held.width).toBe(300);
    tableRemove(doc, table.id, "row", 0);
    held = getItem(doc, table.id)!;
    expect(held.cells).toEqual([["c", "", "d"]]);
    expect(held.height).toBe(50);
    expect(tableRemove(doc, table.id, "row", 0)).toBe(false);
    expect(tableCellAt(held, { x: 250, y: 20 })).toEqual({ row: 0, col: 2 });
  });

  it("refuses a table past its limits, and takes cell edits in a patch", () => {
    const doc = new Y.Doc();
    const wide = [Array.from({ length: MAX_TABLE_COLUMNS + 1 }, () => "")];
    expect(() => addItem(doc, { type: "table", x: 0, y: 0, cells: wide })).toThrow(RangeError);
    expect(() => addItem(doc, { type: "table", x: 0, y: 0, cells: [["a"], ["b", "c"]] })).toThrow(RangeError);
    expect(parseItemPatch({ cellEdits: [{ row: 0, col: 0, text: "x" }] })).toEqual({ cellEdits: [{ row: 0, col: 0, text: "x" }] });
    expect(() => parseItemPatch({ cellEdits: [{ row: -1, col: 0, text: "x" }] })).toThrow();
    const table = addItem(doc, { type: "table", x: 0, y: 0 });
    const entry = itemsOf(doc).get(table.id)!;
    entry.set("cells", [["a", 1]]);
    expect(checkItemFields(table.id, entry)).toMatch(/cells/);
  });
});

describe("0000249 REQ-005 lines to stickies (ADR-0255)", () => {
  it("reads lines without bullets, empties, or more than the cap", () => {
    expect(linesOf("- Alpha\n\n  2. Beta  \n\u2022 Gamma\r\nDelta")).toEqual(["Alpha", "Beta", "Gamma", "Delta"]);
    expect(linesOf(Array.from({ length: MAX_PASTE_LINES + 5 }, (_, index) => `n${index}`).join("\n"))).toHaveLength(MAX_PASTE_LINES);
  });

  it("places a near-square grid centred on a point", () => {
    const inputs = gridOfLines(["a", "b", "c", "d"], { x: 0, y: 0 });
    expect(inputs.map((input) => [input.x, input.y])).toEqual([
      [-172, -172],
      [12, -172],
      [-172, 12],
      [12, 12],
    ]);
  });

  it("adds the stickies in one transaction", () => {
    const doc = new Y.Doc();
    let transactions = 0;
    doc.on("afterTransaction", () => transactions++);
    const added = addLineStickies(doc, "a\nb\nc", { x: 100, y: 100 }, { color: "pink" });
    expect(added.map((item) => item.text)).toEqual(["a", "b", "c"]);
    expect(added.every((item) => item.type === "sticky" && item.color === "pink")).toBe(true);
    expect(transactions).toBe(1);
  });
});

describe("0000245 the board image draws the new items", () => {
  it("draws plain words, cards, and a table grid", () => {
    const doc = new Y.Doc();
    addItem(doc, { type: "shape", shape: "rectangle", text: "**Bold** <script>", x: 0, y: 0 });
    addItem(doc, { type: "image", file: FILE, name: "cat.png", x: 0, y: 200 });
    addItem(doc, { type: "file", file: FILE, name: "plan.pdf", size: 2048, x: 0, y: 500 });
    addItem(doc, { type: "link", url: "https://example.com", title: "Launch", x: 400, y: 0 });
    addItem(doc, { type: "table", x: 400, y: 300, cells: [["Who", "What"], ["Ana", "Ship"]] });
    const measures = { plain: approximateMeasure, bold: approximateMeasure };
    const { svg } = renderBoardSvg(boardImageInputOf(doc), { measures });
    expect([...svg.matchAll(/data-item="(\w+)"/g)].map((match) => match[1])).toEqual(["shape", "image", "file", "link", "table"]);
    expect(svg).toContain(">Bold<");
    expect(svg).toContain(">&lt;script&gt;<");
    expect(svg).not.toContain("**");
    expect(svg).toContain("2.0 KB");
    expect(svg).toContain(">Ship<");
  });
});
