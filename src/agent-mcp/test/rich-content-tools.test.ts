// 0000245 REQ-006: upload_file, add_link, set_table_cells, add_stickies_from_text, and markup through add_item.
import { getItem, listItems, type Item } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { decodeBase64, placedImageSize } from "../src/tools/richContent";
import { resultText, startHarness, type Harness } from "./harness";

/** A 2 by 1 PNG, built by hand so the test needs no fixture file. */
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAIAAAB7QOjdAAAAEElEQVR4nGP4z8DAwMDAAAAG/wH/kWdZ9QAAAABJRU5ErkJggg==";

describe("0000245 REQ-006: rich content tools", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness({
      fetchLinkPreview: async (url: string) => ({ preview: url.includes("example") ? { title: "Launch plan", site: "Example" } : {} }),
    });
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("uploads an image and a file, and places each as an item", async () => {
    const canvas = h.fresh("rich-upload");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const image = (await mcp.call("upload_file", { data: PNG_BASE64, name: "dot.png", kind: "image", x: 10, y: 20 })).structuredContent as { file: { id: string }; item: Item };
    expect(image.item).toMatchObject({ type: "image", file: image.file.id, name: "dot.png", x: 10, y: 20, width: 2, height: 1 });
    const text = Buffer.from("<html><script>alert(1)</script></html>").toString("base64");
    const file = (await mcp.call("upload_file", { data: text, name: "page.html", kind: "file", x: 0, y: 200 })).structuredContent as { item: Item };
    expect(file.item).toMatchObject({ type: "file", name: "page.html", size: 38 });
    await expect.poll(() => listItems(browser.document).length).toBe(2);
    const refused = await mcp.call("upload_file", { data: text, name: "fake.png", kind: "image", x: 0, y: 0 });
    expect(resultText(refused)).toMatch(/^415 unsupported-type/);
    expect(resultText(await mcp.call("upload_file", { data: "not base64!", name: "a.bin", kind: "file", x: 0, y: 0 }))).toMatch(/^400 invalid-base64/);
  });

  it("adds a link card, fills a table, and turns lines into stickies", async () => {
    const canvas = h.fresh("rich-link");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const link = (await mcp.call("add_link", { url: "https://example.com/plan", x: 0, y: 0 })).structuredContent as Item;
    expect(link).toMatchObject({ type: "link", title: "Launch plan", site: "Example" });
    const table = (await mcp.call("add_item", { type: "table", x: 400, y: 0 })).structuredContent as Item;
    const filled = (await mcp.call("set_table_cells", { id: table.id, edits: [{ row: 0, col: 1, text: "**Owner**" }] })).structuredContent as Item;
    expect(filled.cells?.[0]).toEqual(["", "**Owner**", ""]);
    await expect.poll(() => getItem(browser.document, table.id)?.cells?.[0]?.[1]).toBe("**Owner**");
    const lines = (await mcp.call("add_stickies_from_text", { text: "1. Order placed\n2. Payment taken", x: 0, y: 600 })).structuredContent as { items: Item[] };
    expect(lines.items.map((item) => item.text)).toEqual(["Order placed", "Payment taken"]);
    const rich = (await mcp.call("add_item", { type: "sticky", text: "**Risk**: see [spec](https://example.com)", x: 0, y: 900 })).structuredContent as Item;
    expect(rich.text).toBe("**Risk**: see [spec](https://example.com)");
  });

  it("decodes strict base64 and fits an image into 480 pixels", () => {
    expect(Array.from(decodeBase64("AQID"))).toEqual([1, 2, 3]);
    expect(() => decodeBase64("AQI")).toThrow(/invalid-base64/);
    expect(placedImageSize(1920, 1080)).toEqual({ width: 480, height: 270 });
    expect(placedImageSize(100, 50)).toEqual({ width: 100, height: 50 });
  });
});
