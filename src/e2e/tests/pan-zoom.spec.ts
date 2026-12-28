// REGRESSION-CANDIDATE: covers wheel, drag, and frame timing on the canvas, tagged for human review
import { expect, test, type Locator, type Page } from "@playwright/test";
import { HOME_OFFSET, pickFormat, chooseKind } from "../auth/board";
import { signIn } from "../auth/signIn";

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) {
    suffix += letters[Math.floor(Math.random() * letters.length)];
  }
  return `e2e-${suffix}`;
}

type Box = { x: number; y: number };

/** Opens a canvas with one sticky at (40, 40) and waits for the scene to run. */
async function openScene(page: Page, query = ""): Promise<Locator> {
  await signIn(page, "alice", `/c/${randomCanvasId()}${query}`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  // Big Picture offers no Command, so the test moves to Software Design first.
  await pickFormat(page, "Software Design");
  await chooseKind(page.getByLabel("Sticky kind"), "Command");
  await page.getByLabel("Sticky text").fill("Place order");
  await page.getByRole("button", { name: "Add sticky" }).click();

  // The list stays when PixiJS cannot start, so the canvas tests skip then.
  const canvas = page.locator(".sticky-scene canvas");
  const drawn = await canvas
    .waitFor({ state: "visible", timeout: 5000 })
    .then(() => true)
    .catch(() => false);
  test.skip(!drawn, "PixiJS did not start in this browser");
  await expect(page.getByRole("button", { name: "Zoom in" })).toBeEnabled();
  // The scene draws the sticky on the next frames. A drag before that would pan.
  await page.waitForTimeout(500);
  return canvas;
}

/**
 * Where the canvas origin shows on the screen in the home view. The board opens with the origin
 * clear of the rail and the top bar (ADR-0183). The page can scroll, so it is read each time.
 */
async function cornerOf(canvas: Locator): Promise<Box> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The canvas has no bounding box");
  // Whole pixels, because Firefox rounds a fractional pointer position (ADR-0137).
  return { x: Math.round(box.x) + HOME_OFFSET.x, y: Math.round(box.y) + HOME_OFFSET.y };
}

async function drag(
  page: Page,
  canvas: Locator,
  from: Box,
  by: Box,
  button: "left" | "middle" | "right" = "left",
): Promise<void> {
  // The mouse never scrolls the page. A header that wraps onto more rows can push the canvas
  // bottom past the viewport, so the whole canvas comes into view first.
  await canvas.evaluate((element) => element.scrollIntoView({ block: "end" }));
  // Firefox can still shift the page by a pixel after the call, so the drag waits for a still canvas (ADR-0137).
  let origin = await cornerOf(canvas);
  await expect(async () => {
    const before = origin;
    await page.waitForTimeout(100);
    origin = await cornerOf(canvas);
    expect(origin).toEqual(before);
  }).toPass({ timeout: 2000 });
  await page.mouse.move(origin.x + from.x, origin.y + from.y);
  await page.mouse.down({ button });
  await page.mouse.move(origin.x + from.x + by.x, origin.y + from.y + by.y, { steps: 5 });
  await page.mouse.up({ button });
}

/** Reads the X and Y of the sticky from its edit form, then closes the form. */
async function readPosition(page: Page): Promise<{ x: number; y: number }> {
  await page.getByRole("button", { name: "Edit Command: Place order", exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  await expect(form).toBeVisible();
  const x = Number(await form.getByLabel("X", { exact: true }).inputValue());
  const y = Number(await form.getByLabel("Y", { exact: true }).inputValue());
  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(form).toBeHidden();
  return { x, y };
}

/** Float rounding in the view transform, in screen pixels. */
const POINTER_SLACK_PX = 0.001;

/** Checks a sticky position within float rounding. */
function expectNear(actual: { x: number; y: number }, expected: { x: number; y: number }, zoom = 1): void {
  const slack = POINTER_SLACK_PX / zoom;
  expect(Math.abs(actual.x - expected.x), `x ${actual.x}`).toBeLessThanOrEqual(slack);
  expect(Math.abs(actual.y - expected.y), `y ${actual.y}`).toBeLessThanOrEqual(slack);
}

async function renderEntries(page: Page): Promise<number> {
  return page.evaluate(() => performance.getEntriesByName("canvas-render").length);
}

test.describe("REQ-002 pan and zoom input", () => {
  test("AC-2: Ctrl and wheel zooms at the pointer and a plain wheel pans", async ({ page }) => {
    const canvas = await openScene(page);
    const level = page.getByLabel("Zoom level");

    await test.step("Ctrl and deltaY -100 zooms to 272% and keeps the point fixed", async () => {
      const origin = await cornerOf(canvas);
      await page.mouse.move(origin.x + 100, origin.y + 80);
      await page.keyboard.down("Control");
      await page.mouse.wheel(0, -100);
      await page.keyboard.up("Control");
      await expect(level).toHaveText("272%");

      // The sticky covers the pointer only if the zoom kept that point fixed.
      await drag(page, canvas, { x: 100, y: 80 }, { x: 50, y: 0 });
      const moved = await readPosition(page);
      expectNear(moved, { x: 40 + 50 / Math.E, y: 40 }, Math.E);
      await expect(level).toHaveText("272%");
    });

    await test.step("Reset view returns to 100%", async () => {
      await page.getByRole("button", { name: "Reset view" }).click();
      await expect(level).toHaveText("100%");
    });

    await test.step("a plain wheel moves the view by (-30, -50)", async () => {
      const before = await readPosition(page);
      const origin = await cornerOf(canvas);
      await page.mouse.move(origin.x + 300, origin.y + 300);
      await page.mouse.wheel(30, 50);
      await expect(level).toHaveText("100%");
      // The sticky now shows 30 left and 50 up. The point 20 right of its new edge
      // lies left of its old edge, so a grab there works only after the pan.
      await expect(async () => {
        await drag(page, canvas, { x: before.x - 30 + 10, y: 80 }, { x: 50, y: 0 });
        const after = await readPosition(page);
        expectNear(after, { x: before.x + 50, y: before.y });
      }).toPass({ timeout: 3000 });
    });
  });

  test("AC-3: a right drag on empty canvas pans, a left one draws a marquee, and a drag on a sticky does not pan", async ({ page }) => {
    const canvas = await openScene(page);

    // A left drag on empty board draws a marquee and leaves the view where it was (ADR-0189).
    await drag(page, canvas, { x: 500, y: 400 }, { x: 60, y: 30 });
    expectNear(await readPosition(page), { x: 40, y: 40 });
    await drag(page, canvas, { x: 60, y: 60 }, { x: 10, y: 0 });
    expectNear(await readPosition(page), { x: 50, y: 40 });
    await drag(page, canvas, { x: 70, y: 60 }, { x: -10, y: 0 });
    expectNear(await readPosition(page), { x: 40, y: 40 });

    await drag(page, canvas, { x: 500, y: 400 }, { x: 60, y: 30 }, "right");
    expectNear(await readPosition(page), { x: 40, y: 40 });

    // The view moved by (60, 30), so the sticky shows at (100..260, 70..170).
    // (230, 160) lies outside the sticky at its document position.
    await drag(page, canvas, { x: 230, y: 160 }, { x: 50, y: 0 });
    expectNear(await readPosition(page), { x: 90, y: 40 });

    // The sticky shows at (150..310, 70..170). (155, 160) lies on it only if the view held.
    await drag(page, canvas, { x: 155, y: 160 }, { x: 0, y: 40 });
    expectNear(await readPosition(page), { x: 90, y: 80 });
  });

  test("0000162 AC-1: a right drag on a sticky pans the view and leaves the sticky", async ({ page }) => {
    const canvas = await openScene(page);
    // A menu that the scene let through counts here.
    await canvas.evaluate((element) => {
      element.addEventListener("contextmenu", (event) => {
        if (!event.defaultPrevented) element.dataset.menus = String(Number(element.dataset.menus ?? 0) + 1);
      });
    });

    // The sticky shows at (40..200, 40..140). The right drag starts on it.
    await drag(page, canvas, { x: 60, y: 60 }, { x: 80, y: 0 }, "right");
    expectNear(await readPosition(page), { x: 40, y: 40 });
    expect(await canvas.getAttribute("data-menus")).toBeNull();

    // The sticky now shows at (120..280, 40..140). (250, 60) lies on it only after the pan.
    await drag(page, canvas, { x: 250, y: 60 }, { x: 0, y: 30 });
    expectNear(await readPosition(page), { x: 40, y: 70 });
  });
});

test.describe("REQ-003 large-map rendering", () => {
  test("AC-3: the render measure exists with ?perf=1 only", async ({ page }) => {
    const canvas = await openScene(page, "?perf=1");
    const origin = await cornerOf(canvas);
    await page.mouse.move(origin.x + 300, origin.y + 300);
    await page.mouse.wheel(10, 10);
    await expect.poll(() => renderEntries(page)).toBeGreaterThan(0);
  });

  test("AC-3: a page without the flag records no render measure", async ({ page }) => {
    const canvas = await openScene(page);
    const origin = await cornerOf(canvas);
    await page.mouse.move(origin.x + 300, origin.y + 300);
    await page.mouse.wheel(10, 10);
    await page.waitForTimeout(500);
    expect(await renderEntries(page)).toBe(0);
  });
});
