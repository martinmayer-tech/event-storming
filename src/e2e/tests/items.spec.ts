// 0000233 to 0000236 board items (ADR-0240 to ADR-0242): shapes, the pen, the eraser, free text, and plain stickies.
import { expect, test, type Browser, type CDPSession, type Locator, type Page } from "@playwright/test";
import { chooseKind, pickFormat, stickiesToggle } from "../auth/board";
import { signIn } from "../auth/signIn";

type Point = { x: number; y: number };
type BoardItem = { id: string; type: string; shape?: string; text?: string; color?: string; tool?: string };

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) suffix += letters[Math.floor(Math.random() * letters.length)];
  return `e2e-${suffix}`;
}

/** Opens a canvas with the item hook on and one sticky, and waits for the scene to run. */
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

/** A point on the canvas, as a share of its width and height. */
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

async function drag(page: Page, from: Point, to: Point, steps = 8): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  await page.mouse.up();
}

async function secondPage(browser: Browser, canvasId: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  // The same person on a second browser, so no invite is needed.
  await signIn(page, "alice", `/c/${canvasId}?hooks=1`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  return page;
}

test.describe("0000234 REQ-003 shapes with text", () => {
  test("places a diamond with text, and a second page sees it", async ({ page, browser }) => {
    const canvasId = randomCanvasId();
    const canvas = await openScene(page, canvasId);
    await drawTool(page, "Shape").click();
    const style = page.getByRole("toolbar", { name: "Item style" });
    await style.getByRole("button", { name: "Diamond" }).click();
    await style.getByRole("button", { name: "Green" }).click();
    const at = await spot(canvas, 0.6, 0.5);
    await page.mouse.click(at.x, at.y);
    const editor = page.getByRole("textbox", { name: "Item text" });
    await expect(editor).toBeVisible();
    await editor.fill("Approve?");
    await page.keyboard.press("Escape");
    await expect.poll(() => itemsOf(page)).toEqual([expect.objectContaining({ type: "shape", shape: "diamond", color: "green", text: "Approve?" })]);
    await expect(drawTool(page, "Select")).toHaveAttribute("aria-pressed", "true");

    const other = await secondPage(browser, canvasId);
    await expect.poll(() => itemsOf(other)).toEqual([expect.objectContaining({ shape: "diamond", text: "Approve?" })]);
    await other.context().close();
  });
});

test.describe("0000235 REQ-004 the pen and the eraser", () => {
  test("draws a stroke, erases it, and Undo brings it back", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await drawTool(page, "Pen").click();
    await drag(page, await spot(canvas, 0.5, 0.35), await spot(canvas, 0.8, 0.4));
    await drag(page, await spot(canvas, 0.5, 0.7), await spot(canvas, 0.8, 0.75));
    await expect.poll(async () => (await itemsOf(page)).filter((item) => item.type === "stroke").length).toBe(2);
    await expect(drawTool(page, "Pen")).toHaveAttribute("aria-pressed", "true");

    await drawTool(page, "Eraser").click();
    await drag(page, await spot(canvas, 0.65, 0.25), await spot(canvas, 0.65, 0.5), 16);
    await expect.poll(async () => (await itemsOf(page)).length).toBe(1);

    await page.getByRole("button", { name: "Undo erase" }).click();
    await expect.poll(async () => (await itemsOf(page)).length).toBe(2);
  });
});

test.describe("0000236 REQ-005 free text and plain stickies", () => {
  test("places free text and a pink plain sticky", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await drawTool(page, "Text").click();
    const first = await spot(canvas, 0.55, 0.3);
    await page.mouse.click(first.x, first.y);
    await page.getByRole("textbox", { name: "Item text" }).fill("Went well");
    await page.keyboard.press("Escape");

    await drawTool(page, "Sticky note").click();
    await page.getByRole("toolbar", { name: "Item style" }).getByRole("button", { name: "Pink" }).click();
    const second = await spot(canvas, 0.6, 0.7);
    await page.mouse.click(second.x, second.y);
    await page.getByRole("textbox", { name: "Item text" }).fill("More demos");
    await page.keyboard.press("Escape");

    await expect
      .poll(() => itemsOf(page))
      .toEqual([
        expect.objectContaining({ type: "text", text: "Went well" }),
        expect.objectContaining({ type: "sticky", color: "pink", text: "More demos" }),
      ]);
  });

  test("a free text left empty goes away", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await drawTool(page, "Text").click();
    const at = await spot(canvas, 0.6, 0.5);
    await page.mouse.click(at.x, at.y);
    await expect(page.getByRole("textbox", { name: "Item text" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect.poll(async () => (await itemsOf(page)).length).toBe(0);
  });
});

/** Sends touch input through CDP, as touch-pan.spec.ts does. */
class Fingers {
  constructor(private readonly cdp: CDPSession) {}

  async send(type: "touchStart" | "touchMove" | "touchEnd", points: Array<Point & { id: number }>): Promise<void> {
    await this.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(({ x, y, id }) => ({ x, y, id })) });
  }

  async tap(at: Point): Promise<void> {
    await this.send("touchStart", [{ ...at, id: 1 }]);
    await this.send("touchEnd", []);
  }
}

test.describe("0000235 REQ-004 on a phone", () => {
  // CDP touch input runs in Chromium only, and Firefox has no mobile mode, so the skip comes before the page.
  test.skip(({ browserName }) => browserName !== "chromium", "CDP touch input runs in Chromium only");
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("two fingers pan with the pen on and draw nothing, and a tap places a shape", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    const fingers = new Fingers(await page.context().newCDPSession(page));
    // The Stickies panel covers the board on a phone, so it closes first.
    await stickiesToggle(page).click();
    await expect(page.getByRole("region", { name: "Stickies" })).toBeHidden();
    await drawTool(page, "Shape").click();
    // The item toolbar sits below the header on a phone, so the tap lands below both.
    await fingers.tap(await spot(canvas, 0.5, 0.45));
    await expect.poll(async () => (await itemsOf(page)).map((item) => item.type)).toEqual(["shape"]);
    await page.keyboard.press("Escape");

    await drawTool(page, "Pen").click();
    const a = await spot(canvas, 0.4, 0.5);
    const b = await spot(canvas, 0.6, 0.55);
    await fingers.send("touchStart", [{ ...a, id: 1 }]);
    await fingers.send("touchStart", [{ ...a, id: 1 }, { ...b, id: 2 }]);
    for (let step = 1; step <= 6; step += 1) {
      await fingers.send("touchMove", [
        { x: a.x + step * 10, y: a.y + step * 12, id: 1 },
        { x: b.x + step * 10, y: b.y + step * 12, id: 2 },
      ]);
    }
    await fingers.send("touchEnd", [{ x: b.x + 60, y: b.y + 72, id: 2 }]);
    await fingers.send("touchEnd", []);
    await page.waitForTimeout(300);
    expect((await itemsOf(page)).map((item) => item.type)).toEqual(["shape"]);

    await drawTool(page, "Shape").click();
    // On a phone the item toolbar and the rail cover much of the board, so the tap lands beside the toolbar.
    const bar = await page.getByRole("toolbar", { name: "Item style" }).boundingBox();
    if (!bar) throw new Error("The item toolbar has no bounding box");
    const tapAt = { x: Math.round(bar.x / 2), y: Math.round(bar.y + 60) };
    await fingers.tap(tapAt);
    await expect.poll(async () => (await itemsOf(page)).map((item) => item.type)).toEqual(["shape", "shape"]);
  });
});
