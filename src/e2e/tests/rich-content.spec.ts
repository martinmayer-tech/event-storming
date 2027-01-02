// 0000245 to 0000249 rich content (ADR-0251 to ADR-0255): rich text, uploads, link cards, tables, and pasted lines.
import { deflateSync } from "node:zlib";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { chooseKind, pickFormat, stickiesToggle } from "../auth/board";
import { signIn } from "../auth/signIn";

type Point = { x: number; y: number };
type BoardItem = { id: string; type: string; text?: string; cells?: string[][]; file?: string; name?: string; url?: string; title?: string };

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) suffix += letters[Math.floor(Math.random() * letters.length)];
  return `e2e-${suffix}`;
}

/** A 2 by 1 PNG, built here so the spec needs no binary fixture. */
function tinyPng(): Buffer {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (bytes: Buffer) => {
    let c = 0xffffffff;
    for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff]! ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([length, body, sum]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0);
  header.writeUInt32BE(1, 4);
  header[8] = 8;
  header[9] = 2;
  const pixels = deflateSync(Buffer.from([0, 255, 0, 0, 0, 0, 255]));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header), chunk("IDAT", pixels), chunk("IEND", Buffer.alloc(0))]);
}

async function openScene(page: Page, canvasId: string): Promise<Locator> {
  await signIn(page, "alice", `/c/${canvasId}?hooks=1`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  await pickFormat(page, "Software Design");
  await chooseKind(page.getByLabel("Sticky kind"), "Command");
  await page.getByLabel("Sticky text").fill("Place order");
  await page.getByRole("button", { name: "Add sticky" }).click();
  const canvas = page.locator(".sticky-scene canvas");
  const drawn = await canvas
    .waitFor({ state: "visible", timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  test.skip(!drawn, "PixiJS did not start in this browser");
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeEnabled();
  await page.waitForTimeout(300);
  return canvas;
}

async function spot(canvas: Locator, across: number, down: number): Promise<Point> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The canvas has no bounding box");
  return { x: Math.round(box.x + box.width * across), y: Math.round(box.y + box.height * down) };
}

async function itemsOf(page: Page): Promise<BoardItem[]> {
  return page.evaluate(() => (window as unknown as { __boardItems?: () => BoardItem[] }).__boardItems?.() ?? []);
}

function drawTool(page: Page, name: string): Locator {
  return page.getByRole("list", { name: "Draw tools" }).getByRole("button", { name, exact: true });
}

async function pasteThroughPanel(page: Page, text: string): Promise<void> {
  await drawTool(page, "Paste").click();
  await page.getByRole("textbox", { name: "Paste lines or a link" }).fill(text);
  await page.getByRole("button", { name: "Add to board" }).click();
}

test.describe("0000245 REQ-001 rich text", () => {
  test("Ctrl+B marks the words, and typed HTML stays text", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await drawTool(page, "Sticky note").click();
    const at = await spot(canvas, 0.6, 0.5);
    await page.mouse.click(at.x, at.y);
    const editor = page.getByRole("textbox", { name: "Item text" });
    await editor.fill("pay now");
    await editor.selectText();
    await page.keyboard.press("ControlOrMeta+b");
    await expect(editor).toHaveValue("**pay now**");
    await expect(page.getByRole("toolbar", { name: "Text format" })).toBeVisible();
    await editor.press("End");
    await editor.pressSequentially(" <img src=x onerror=window.__pwned=1>");
    await page.keyboard.press("Escape");
    await expect.poll(async () => (await itemsOf(page))[0]?.text).toBe("**pay now** <img src=x onerror=window.__pwned=1>");
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
    expect(await page.locator(".board img").count()).toBe(0);
  });
});

test.describe("0000248 REQ-004 tables", () => {
  test("places a table, types into a cell, and Tab moves to the next", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await drawTool(page, "Table").click();
    const at = await spot(canvas, 0.6, 0.5);
    await page.mouse.click(at.x, at.y);
    const first = page.getByRole("textbox", { name: "Cell 1, 1" });
    await first.fill("Owner");
    await first.press("Tab");
    const second = page.getByRole("textbox", { name: "Cell 1, 2" });
    await second.fill("Ana");
    await second.press("Enter");
    await expect.poll(async () => (await itemsOf(page)).find((item) => item.type === "table")?.cells?.[0]).toEqual(["Owner", "Ana", ""]);
    await page.getByRole("toolbar", { name: "Item style" }).getByRole("button", { name: "Add row" }).click();
    await expect.poll(async () => (await itemsOf(page)).find((item) => item.type === "table")?.cells?.length).toBe(4);
  });
});

test.describe("0000246 REQ-002 and 0000249 REQ-005 uploads and pasted lines", () => {
  test("uploads an image, and turns pasted lines into stickies", async ({ page }) => {
    await openScene(page, randomCanvasId());
    await page.getByTestId("board-upload").setInputFiles({ name: "dot.png", mimeType: "image/png", buffer: tinyPng() });
    await expect.poll(async () => (await itemsOf(page)).find((item) => item.type === "image")?.name).toBe("dot.png");
    await pasteThroughPanel(page, "1. Order placed\n2. Payment taken\n3. Order shipped");
    await expect
      .poll(async () => (await itemsOf(page)).filter((item) => item.type === "sticky").map((item) => item.text))
      .toEqual(["Order placed", "Payment taken", "Order shipped"]);
    await page.getByRole("button", { name: /^Undo/ }).click();
    await expect.poll(async () => (await itemsOf(page)).filter((item) => item.type === "sticky").length).toBe(0);
  });
});

test.describe("0000247 REQ-003 link cards", () => {
  test("a pasted address becomes a link card, even when the fetch can't reach the site", async ({ page }) => {
    await openScene(page, randomCanvasId());
    await pasteThroughPanel(page, "https://example.invalid/plan");
    await expect.poll(async () => (await itemsOf(page)).find((item) => item.type === "link")).toEqual(
      expect.objectContaining({ url: "https://example.invalid/plan", title: "example.invalid" }),
    );
  });
});

test.describe("0000245 to 0000249 on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });

  test("the rail stays one row with the new tools, and the Paste panel works", async ({ page }) => {
    await openScene(page, randomCanvasId());
    // On a phone the Stickies panel covers the rail until it closes.
    await stickiesToggle(page).click();
    // Table, Upload, and Paste join the one row of draw tools, so the rail grows wider and no taller (0000267).
    const draw = page.getByRole("list", { name: "Draw tools" });
    const tops = await draw.locator(".tool-rail-item").evaluateAll((buttons) => [...new Set(buttons.map((button) => Math.round(button.getBoundingClientRect().top)))]);
    expect(tops).toHaveLength(1);
    await expect(drawTool(page, "Table")).toBeAttached();
    await pasteThroughPanel(page, "Alpha\nBeta");
    await expect.poll(async () => (await itemsOf(page)).filter((item) => item.type === "sticky").length).toBe(2);
  });
});
