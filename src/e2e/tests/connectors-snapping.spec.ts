// 0000237 to 0000240 (ADR-0243 to ADR-0246): the connector tool and its style bar, snapping with guides,
// and the Arrange menu, on a desktop and on a phone.
import { expect, test, type Browser, type CDPSession, type Locator, type Page } from "@playwright/test";
import { chooseKind, pickFormat, stickiesToggle } from "../auth/board";
import { signIn } from "../auth/signIn";

type Point = { x: number; y: number };
type BoardItem = { id: string; type: string; x: number; y: number; width: number; height: number };
type BoardConnector = { id: string; from: string; to: string; style?: string; arrow?: string; label?: string };

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) suffix += letters[Math.floor(Math.random() * letters.length)];
  return `e2e-${suffix}`;
}

/** Opens a canvas with the board hooks on and one sticky, and waits for the scene to run. */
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
  // The Stickies panel covers the right of the board, so it closes first.
  await stickiesToggle(page).click();
  await expect(page.getByRole("region", { name: "Stickies" })).toBeHidden();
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

async function connectorsOf(page: Page): Promise<BoardConnector[]> {
  return page.evaluate(() => (window as unknown as { __boardConnectors?: () => BoardConnector[] }).__boardConnectors?.() ?? []);
}

function drawTool(page: Page, name: string): Locator {
  return page.getByRole("list", { name: "Draw tools" }).getByRole("button", { name, exact: true });
}

async function drag(page: Page, from: Point, to: Point, steps = 10): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps });
  await page.mouse.up();
}

/** Places a rectangle centred on a screen point, and closes its text. */
async function placeShape(page: Page, at: Point): Promise<void> {
  const before = (await itemsOf(page)).length;
  await drawTool(page, "Shape").click();
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole("textbox", { name: "Item text" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect.poll(async () => (await itemsOf(page)).length).toBe(before + 1);
  await page.keyboard.press("Escape");
}

async function secondPage(browser: Browser, canvasId: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, "alice", `/c/${canvasId}?hooks=1`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  return page;
}

test.describe("0000237 REQ-003 the connector tool", () => {
  test("drags a connector between two shapes, styles it, labels it, and a second page sees it", async ({ page, browser }) => {
    const canvasId = randomCanvasId();
    const canvas = await openScene(page, canvasId);
    const a = await spot(canvas, 0.35, 0.45);
    const b = await spot(canvas, 0.7, 0.75);
    await placeShape(page, a);
    await placeShape(page, b);
    const [first, second] = await itemsOf(page);

    await drawTool(page, "Connector").click();
    await expect(page.getByRole("toolbar", { name: "Connector style" })).toBeVisible();
    await drag(page, a, b);
    await expect.poll(() => connectorsOf(page)).toEqual([expect.objectContaining({ from: first!.id, to: second!.id, style: "elbow" })]);

    const bar = page.getByRole("toolbar", { name: "Connector style" });
    await bar.getByRole("button", { name: /Curved/ }).click();
    await bar.getByRole("button", { name: "Heads at both ends" }).click();
    await bar.getByRole("textbox", { name: "Connector label" }).fill("approves");
    await page.keyboard.press("Enter");
    await expect.poll(() => connectorsOf(page)).toEqual([expect.objectContaining({ style: "curved", arrow: "both", label: "approves" })]);

    const other = await secondPage(browser, canvasId);
    await expect.poll(() => connectorsOf(other)).toEqual([expect.objectContaining({ style: "curved", label: "approves" })]);
    await other.context().close();

    await bar.getByRole("button", { name: "Delete" }).click();
    await expect.poll(() => connectorsOf(page)).toEqual([]);
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => (await connectorsOf(page)).length).toBe(1);
  });
});

test.describe("0000239 REQ-004 snapping", () => {
  test("a dragged shape lands on another shape's edge, and Alt drags it freely", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    const a = await spot(canvas, 0.35, 0.4);
    const b = await spot(canvas, 0.65, 0.75);
    await placeShape(page, a);
    await placeShape(page, b);
    const [first, second] = await itemsOf(page);

    // Three screen pixels off A's centre line, well below it.
    await drag(page, b, { x: a.x + 3, y: b.y });
    await expect.poll(async () => (await itemsOf(page)).find((item) => item.id === second!.id)?.x).toBe(first!.x);

    // A second press on the same spot straight away reads as a double click, which opens the text.
    await page.waitForTimeout(700);
    await page.keyboard.down("Alt");
    await drag(page, { x: a.x, y: b.y }, { x: a.x + 3, y: b.y });
    await page.keyboard.up("Alt");
    await expect.poll(async () => (await itemsOf(page)).find((item) => item.id === second!.id)?.x).not.toBe(first!.x);
  });
});

test.describe("0000240 REQ-005 the Arrange menu", () => {
  test("aligns three shapes to the top in one step, and Undo puts them back", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    const spots = [await spot(canvas, 0.3, 0.45), await spot(canvas, 0.55, 0.6), await spot(canvas, 0.8, 0.75)];
    for (const at of spots) await placeShape(page, at);
    const before = await itemsOf(page);
    await page.mouse.click(spots[0]!.x, spots[0]!.y);
    await page.keyboard.down("Shift");
    await page.mouse.click(spots[1]!.x, spots[1]!.y);
    await page.mouse.click(spots[2]!.x, spots[2]!.y);
    await page.keyboard.up("Shift");
    await page.getByRole("toolbar", { name: "Item style" }).getByRole("combobox", { name: "Arrange" }).selectOption("align-top");
    const top = Math.min(...before.map((item) => item.y));
    await expect.poll(async () => (await itemsOf(page)).map((item) => item.y)).toEqual([top, top, top]);
    await page.mouse.click(5, (await canvas.boundingBox())!.y + 300);
    await page.keyboard.press("ControlOrMeta+z");
    await expect.poll(async () => (await itemsOf(page)).map((item) => item.y)).toEqual(before.map((item) => item.y));
  });
});

/** One-finger and two-finger touch through CDP, as the phone spec of items.spec.ts sends it. */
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

test.describe("0000237 REQ-003 on a phone", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "CDP touch input runs in Chromium only");
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("one finger drags a connector from one shape to another", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    const fingers = new Fingers(await page.context().newCDPSession(page));
    // On a phone the item toolbar and the rail leave a band of board between them, so both shapes sit in it.
    const a = await spot(canvas, 0.25, 0.46);
    const b = await spot(canvas, 0.78, 0.46);
    for (const at of [a, b]) {
      await drawTool(page, "Shape").click();
      await fingers.tap(at);
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
    }
    await expect.poll(async () => (await itemsOf(page)).length).toBe(2);
    await drawTool(page, "Connector").click();
    await fingers.send("touchStart", [{ ...a, id: 1 }]);
    for (let step = 1; step <= 6; step += 1) {
      await fingers.send("touchMove", [{ x: a.x + ((b.x - a.x) * step) / 6, y: a.y + ((b.y - a.y) * step) / 6, id: 1 }]);
    }
    await fingers.send("touchEnd", []);
    await expect.poll(async () => (await connectorsOf(page)).length).toBe(1);
  });
});
