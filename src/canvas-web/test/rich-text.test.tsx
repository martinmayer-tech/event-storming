// 0000245 REQ-001 and 0000246 to 0000248: rich text runs, the format bar, the new item drawings, and the table cells.
import { addItem, getItem, ITEMS_ROOT, listItems, type Item } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { ItemEditor } from "../src/ItemEditor";
import { createItemLayer, type BoardImages } from "../src/itemLayer";
import { createItemController } from "../src/itemTools";
import { ItemToolbar, itemLinks } from "../src/ItemToolbar";
import { applyFormat, formatKey } from "../src/richTextEdit";
import { RICH_TAG_STYLES, escapeTags, taggedText } from "../src/richTextStyle";

vi.mock("pixi.js", async () => (await import("./pixiFake")).createPixiFake().module);

afterEach(() => cleanup());

function controllerOn(doc: Y.Doc) {
  const undo = new Y.UndoManager([doc.getMap(ITEMS_ROOT)], { captureTimeout: 0 });
  const steps: string[] = [];
  const controller = createItemController({
    doc,
    items: () => listItems(doc),
    step: (name, _ids, write) => {
      steps.push(name);
      doc.transact(write);
    },
    canEdit: () => true,
  });
  return { controller, steps, undo };
}

const view = { x: 0, y: 0, scale: 1 };

describe("0000245 REQ-001 rich text runs (ADR-0251)", () => {
  it("turns marks into private tags and keeps typed tags as text", () => {
    const { value, rich } = taggedText("**Pay** *now*\n- [spec](https://example.com)\n<script>alert(1)</script>");
    expect(rich).toBe(true);
    expect(value).toContain("<rt-b>Pay</rt-b>");
    expect(value).toContain("<rt-i>now</rt-i>");
    expect(value).toContain("\u2022 <rt-a>spec</rt-a>");
    expect(value).toContain("<\u200bscript>");
    expect(value).not.toContain("<script>");
    expect(Object.keys(RICH_TAG_STYLES)).toEqual(["rt-b", "rt-i", "rt-a"]);
    expect(escapeTags("<rt-b>x</rt-b>")).toBe("<\u200brt-b>x<\u200b/rt-b>");
    expect(taggedText("plain words").rich).toBe(false);
    // A javascript address stays text, not a link.
    expect(taggedText("[x](javascript:alert(1))").value).not.toContain("<rt-a>");
  });

  it("applies the format actions to the selection", () => {
    expect(applyFormat("bold", "pay now", 0, 3)).toEqual({ value: "**pay** now", start: 2, end: 5 });
    expect(applyFormat("bold", "**pay** now", 2, 5)).toEqual({ value: "pay now", start: 0, end: 3 });
    expect(applyFormat("italic", "pay", 0, 3).value).toBe("*pay*");
    expect(applyFormat("list", "a\nb", 0, 3).value).toBe("- a\n- b");
    expect(applyFormat("list", "- a\n- b", 0, 7).value).toBe("a\nb");
    const link = applyFormat("link", "see spec", 4, 8);
    expect(link.value).toBe("see [spec](https://)");
    expect(link.value.slice(link.start, link.end)).toBe("https://");
    expect(formatKey("B")).toBe("bold");
    expect(formatKey("x")).toBeNull();
  });

  it("the format bar marks the selection and Ctrl+B keeps the field open", () => {
    const doc = new Y.Doc();
    const { controller } = controllerOn(doc);
    const item = addItem(doc, { type: "sticky", text: "pay now", x: 0, y: 0 });
    render(<ItemEditor controller={controller} item={item} view={view} origin={{ x: 0, y: 0 }} />);
    const field = screen.getByRole("textbox", { name: "Item text" }) as HTMLTextAreaElement;
    field.setSelectionRange(0, 3);
    fireEvent.keyDown(field, { key: "b", ctrlKey: true });
    expect(field.value).toBe("**pay** now");
    const bar = screen.getByRole("toolbar", { name: "Text format" });
    expect(within(bar).getAllByRole("button").map((button) => button.getAttribute("aria-label"))).toEqual(["Bold", "Italic", "List", "Link"]);
    fireEvent.keyDown(field, { key: "Escape" });
    expect(getItem(doc, item.id)?.text).toBe("**pay** now");
  });
});

describe("0000246 to 0000248 the new item drawings", () => {
  it("draws an image once its texture loads, and cards and tables with text only", () => {
    const doc = new Y.Doc();
    const listeners: Array<(id: string) => void> = [];
    const textures = new Map<string, unknown>();
    const loads: string[] = [];
    const images: BoardImages = {
      get: (id) => (textures.get(id) as never) ?? null,
      load: (id) => loads.push(id),
      onLoad: (listener) => {
        listeners.push(listener);
        return () => undefined;
      },
    };
    const layer = createItemLayer({ invalidate: () => undefined, selectedColour: "#2F5BD3", images });
    const file = "7b1f0d64-0f7e-4d8b-9a55-2f3f5b0f5a11";
    const image = addItem(doc, { type: "image", file, name: "cat.png", x: 0, y: 0, width: 200, height: 100 });
    const card = addItem(doc, { type: "file", file, name: "<b>notes.txt", size: 2048, x: 0, y: 200 });
    const link = addItem(doc, { type: "link", url: "https://example.com/a", title: "Launch", x: 0, y: 400 });
    const table = addItem(doc, { type: "table", cells: [["Who", "**What**"], ["Ana", "<i>x</i>"]], x: 400, y: 0 });
    layer.cull({ x: -100, y: -100, width: 2000, height: 2000 });
    layer.sync(listItems(doc));
    expect(loads).toEqual([file]);
    const labels = (id: string) => (layer.nodes.get(id)!.extra?.children ?? []).map((child) => child.label);
    expect(labels(image.id)).toEqual(["item-card-text"]);
    textures.set(file, { width: 400, height: 200 });
    for (const listener of listeners) listener(file);
    expect(labels(image.id)).toEqual(["item-picture"]);
    const texts = (id: string) => (layer.nodes.get(id)!.extra?.children ?? []).flatMap((child) => ("text" in child ? [String((child as { text: string }).text)] : []));
    expect(texts(card.id)).toEqual(["<b>notes.txt", "2.0 KB"]);
    expect(texts(link.id)).toEqual(["Launch", "example.com"]);
    expect(texts(table.id)).toEqual(["Who", "<rt-b>What</rt-b>", "Ana", "<i>x</i>"]);
  });
});

describe("0000248 table cells (ADR-0254)", () => {
  it("places a table, edits a cell with Tab to the next, and adds and removes a row", () => {
    const doc = new Y.Doc();
    const { controller, steps } = controllerOn(doc);
    act(() => controller.setTool("table"));
    act(() => {
      controller.attach({ scale: () => 1, touchActive: () => false });
      controller.down({ x: 500, y: 500, button: 0, shift: false, pointerType: "mouse" });
      controller.up({ x: 500, y: 500 });
    });
    const table = listItems(doc)[0]!;
    expect(table).toMatchObject({ type: "table", width: 360, height: 160 });
    expect(controller.getState().cell).toEqual({ row: 0, col: 0 });
    render(<ItemEditor controller={controller} item={table} view={view} origin={{ x: 0, y: 0 }} cell={{ row: 0, col: 0 }} />);
    const field = screen.getByRole("textbox", { name: "Cell 1, 1" });
    fireEvent.change(field, { target: { value: "Owner" } });
    fireEvent.keyDown(field, { key: "Tab" });
    expect(getItem(doc, table.id)?.cells?.[0]).toEqual(["Owner", "", ""]);
    expect(controller.getState().cell).toEqual({ row: 0, col: 1 });
    act(() => controller.select([table.id]));
    render(<ItemToolbar controller={controller} items={listItems(doc)} />);
    fireEvent.click(screen.getByRole("button", { name: "Add row" }));
    expect(getItem(doc, table.id)?.cells).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Remove column" }));
    expect(getItem(doc, table.id)?.cells?.[0]).toEqual(["Owner", ""]);
    expect(steps).toEqual(["add", "edit", "add", "edit"]);
  });

  it("offers Open link for a link card and for links in text, and Download for a file", () => {
    const doc = new Y.Doc();
    const { controller } = controllerOn(doc);
    const link = addItem(doc, { type: "link", url: "https://example.com/", x: 0, y: 0 });
    expect(itemLinks(link)).toEqual([{ label: "Open link", url: "https://example.com/" }]);
    expect(itemLinks({ ...link, type: "sticky", text: "[a](https://a.example) [b](mailto:b@example.com)" } as Item).map((entry) => entry.label)).toEqual(["Open a", "Open b"]);
    const file = addItem(doc, { type: "file", file: "7b1f0d64-0f7e-4d8b-9a55-2f3f5b0f5a11", name: "a.pdf", size: 1, x: 0, y: 200 });
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const saved: string[] = [];
    act(() => controller.select([link.id]));
    const { rerender } = render(<ItemToolbar controller={controller} items={listItems(doc)} onDownload={(item) => saved.push(item.id)} />);
    fireEvent.click(screen.getByRole("button", { name: "Open link" }));
    expect(open).toHaveBeenCalledWith("https://example.com/", "_blank", "noopener,noreferrer");
    act(() => controller.select([file.id]));
    rerender(<ItemToolbar controller={controller} items={listItems(doc)} onDownload={(item) => saved.push(item.id)} />);
    fireEvent.click(screen.getByRole("button", { name: "Download" }));
    expect(saved).toEqual([file.id]);
  });
});
