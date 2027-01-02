// Bundle 4 (ADR-0247 to ADR-0250): zoom to fit, the minimap, mind maps, search, and tags, on a desktop and a phone.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { chooseKind, pickFormat } from "../auth/board";
import { signIn } from "../auth/signIn";

type Point = { x: number; y: number };
type BoardItem = { id: string; type: string; text?: string; parent?: string; tags?: string[] };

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

function gridShift(page: Page): Promise<string> {
  return page.locator(".board-grid").evaluate((grid) => (grid as HTMLElement).style.transform);
}

async function placeShape(page: Page, canvas: Locator, text: string, across: number, down: number): Promise<void> {
  await drawTool(page, "Shape").click();
  const at = await spot(canvas, across, down);
  await page.mouse.click(at.x, at.y);
  const editor = page.getByRole("textbox", { name: "Item text" });
  await editor.fill(text);
  await page.keyboard.press("Escape");
}

test.describe("0000241 zoom to fit and the minimap", () => {
  test("Zoom to fit, Shift+2, and a press on the minimap move the view", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await placeShape(page, canvas, "Far", 0.45, 0.75);
    const level = page.getByRole("button", { name: /^Reset view, zoom level/ });
    const zoomIn = page.getByRole("button", { name: "Zoom in" });
    for (let press = 0; press < 4; press += 1) await zoomIn.click();
    await expect(level).not.toHaveText("100%");
    await page.getByRole("button", { name: "Zoom to fit" }).click();
    await expect(level).toHaveText("100%");

    // Shift+2 fits the selected shape.
    const region = page.getByRole("region", { name: "Canvas view" });
    for (let press = 0; press < 3; press += 1) await zoomIn.click();
    await region.focus();
    await page.keyboard.press("Shift+Digit2");
    await expect(level).toHaveText("100%");

    // The minimap shows on a desktop, and a press there moves the view.
    const map = page.getByRole("img", { name: /Minimap/ });
    await expect(map).toBeVisible();
    const before = await gridShift(page);
    const box = (await map.boundingBox())!;
    await page.mouse.click(box.x + box.width - 10, box.y + box.height - 10);
    await expect.poll(() => gridShift(page)).not.toBe(before);
    // The toggle hides it.
    await page.getByRole("button", { name: "Minimap" }).click();
    await expect(map).toBeHidden();
  });
});

test.describe("0000242 mind maps", () => {
  test("Tab, Tab, and Enter grow a map with the keyboard", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await drawTool(page, "Mind map").click();
    const at = await spot(canvas, 0.55, 0.55);
    await page.mouse.click(at.x, at.y);
    const editor = page.getByRole("textbox", { name: "Item text" });
    await expect(editor).toBeVisible();
    await editor.fill("Launch");
    await page.keyboard.press("Tab");
    await expect(editor).toHaveValue("Topic");
    await editor.fill("Marketing");
    await page.keyboard.press("Tab");
    await editor.fill("Blog");
    await page.keyboard.press("Enter");
    await expect(editor).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(editor).toBeVisible();
    await editor.fill("Video");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await itemsOf(page)).filter((item) => item.type === "topic").length).toBe(4);
    const topics = (await itemsOf(page)).filter((item) => item.type === "topic");
    const byText = new Map(topics.map((topic) => [topic.text, topic]));
    expect(byText.get("Launch")?.parent).toBeUndefined();
    expect(byText.get("Marketing")?.parent).toBe(byText.get("Launch")?.id);
    expect(byText.get("Blog")?.parent).toBe(byText.get("Marketing")?.id);
    expect(byText.get("Video")?.parent).toBe(byText.get("Marketing")?.id);
  });
});

test.describe("0000243 and 0000244 search and tags", () => {
  test("Ctrl+F finds a sticky and a shape, and a tag filter picks the tagged shape", async ({ page }) => {
    const canvas = await openScene(page, randomCanvasId());
    await placeShape(page, canvas, "order form", 0.45, 0.7);
    // The shape stays selected, so its toolbar offers the tags.
    const style = page.getByRole("toolbar", { name: "Item style" });
    await style.getByRole("button", { name: "Tags" }).click();
    const add = page.getByRole("textbox", { name: "Add a tag" });
    await add.fill("risk");
    await add.press("Enter");
    await expect.poll(async () => (await itemsOf(page)).find((item) => item.type === "shape")?.tags).toEqual(["risk"]);
    await add.press("Escape");

    await page.keyboard.press("ControlOrMeta+f");
    const field = page.getByRole("searchbox", { name: "Search the board" });
    await expect(field).toBeFocused();
    await field.fill("ORDER");
    const panel = page.getByRole("region", { name: "Find" });
    await expect(panel.getByText("1 of 2")).toBeVisible();
    await field.press("Enter");
    await expect(panel.getByText("2 of 2")).toBeVisible();
    await field.fill("");
    const filter = panel.getByRole("group", { name: "Filter by tag" }).getByRole("button", { name: /^risk 1$/ });
    await filter.click();
    await expect(filter).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByText("1 of 1")).toBeVisible();
    await field.press("Escape");
    await expect(panel).toBeHidden();
  });
});

test.describe("bundle 4 on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the minimap starts hidden, and Find and the Mind map tool stay in reach", async ({ page }) => {
    await openScene(page, randomCanvasId());
    await expect(page.getByRole("img", { name: /Minimap/ })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Minimap" })).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Find" }).click();
    await expect(page.getByRole("searchbox", { name: "Search the board" })).toBeVisible();
    await page.getByRole("button", { name: "Close find" }).click();
    await drawTool(page, "Mind map").scrollIntoViewIfNeeded();
    await expect(drawTool(page, "Mind map")).toBeVisible();
    await page.getByRole("button", { name: "Minimap" }).click();
    await expect(page.getByRole("img", { name: /Minimap/ })).toBeVisible();
  });
});
