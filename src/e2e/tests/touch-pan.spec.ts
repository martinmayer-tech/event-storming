// 0000230 touch pan (ADR-0236): two fingers pan and zoom the board, in Chromium through CDP touch input.
import { expect, test, type CDPSession, type Locator, type Page } from "@playwright/test";
import { HOME_OFFSET, chooseKind, pickFormat, stickiesToggle } from "../auth/board";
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
async function openScene(page: Page): Promise<Locator> {
  await signIn(page, "alice", `/c/${randomCanvasId()}`);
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
  await page.waitForTimeout(500);
  await canvas.evaluate((element) => element.scrollIntoView({ block: "end" }));
  return canvas;
}

/** Where the canvas origin shows on the screen in the home view (ADR-0183). */
async function cornerOf(canvas: Locator): Promise<Box> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The canvas has no bounding box");
  return { x: Math.round(box.x) + HOME_OFFSET.x, y: Math.round(box.y) + HOME_OFFSET.y };
}

/** Sends touch input through CDP. Each call lists every finger still down, as a touch screen reports. */
class Fingers {
  private constructor(private readonly cdp: CDPSession) {}

  static async on(page: Page): Promise<Fingers> {
    return new Fingers(await page.context().newCDPSession(page));
  }

  async send(type: "touchStart" | "touchMove" | "touchEnd", points: Array<Box & { id: number }>): Promise<void> {
    await this.cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(({ x, y, id }) => ({ x, y, id })) });
  }

  /** Puts two fingers down one after the other, moves them in steps, and lifts them one after the other. */
  async twoFingerDrag(from: [Box, Box], to: [Box, Box], steps = 6): Promise<void> {
    const [a, b] = from;
    await this.send("touchStart", [{ ...a, id: 1 }]);
    await this.send("touchStart", [{ ...a, id: 1 }, { ...b, id: 2 }]);
    let points = [{ ...a, id: 1 }, { ...b, id: 2 }];
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      points = from.map((start, index) => ({
        x: start.x + (to[index]!.x - start.x) * t,
        y: start.y + (to[index]!.y - start.y) * t,
        id: index + 1,
      }));
      await this.send("touchMove", points);
    }
    // One finger lifts, the other moves on, and then it lifts too. The view must hold still.
    await this.send("touchEnd", [points[0]!]);
    await this.send("touchMove", [{ ...points[0]!, x: points[0]!.x + 80, y: points[0]!.y + 50 }]);
    await this.send("touchEnd", []);
  }
}

/** Reads the X and Y of the sticky from its edit form, then closes the form. */
async function readPosition(page: Page): Promise<Box> {
  await page.getByRole("button", { name: "Edit Command: Place order", exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  await expect(form).toBeVisible();
  const x = Number(await form.getByLabel("X", { exact: true }).inputValue());
  const y = Number(await form.getByLabel("Y", { exact: true }).inputValue());
  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(form).toBeHidden();
  return { x, y };
}

/** Drags with the mouse from a canvas-relative point. */
async function mouseDrag(page: Page, canvas: Locator, from: Box, by: Box): Promise<void> {
  const origin = await cornerOf(canvas);
  await page.mouse.move(origin.x + from.x, origin.y + from.y);
  await page.mouse.down();
  await page.mouse.move(origin.x + from.x + by.x, origin.y + from.y + by.y, { steps: 5 });
  await page.mouse.up();
}

/** Nothing is selected: no selection bar, and no edit menu on the sticky. */
async function expectNoSelection(page: Page): Promise<void> {
  await expect(page.getByRole("toolbar", { name: "Selection" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Edit menu for Command: Place order" })).toHaveCount(0);
}

test.describe("0000230 two-finger pan and zoom", () => {
  test.use({ hasTouch: true });

  test.beforeEach(({ browserName }) => {
    // CDP touch input exists in Chromium only. The unit tests cover the gesture for every engine.
    test.skip(browserName !== "chromium", "CDP multi-touch input runs in Chromium only");
  });

  test("REQ-001 AC-1 and AC-2: two fingers pan and zoom the view, with no marquee and no selection", async ({ page }) => {
    const canvas = await openScene(page);
    const fingers = await Fingers.on(page);
    const level = page.getByLabel("Zoom level");

    await test.step("two fingers on empty board move the view by (60, 30)", async () => {
      const o = await cornerOf(canvas);
      await fingers.twoFingerDrag(
        [{ x: o.x + 500, y: o.y + 300 }, { x: o.x + 600, y: o.y + 300 }],
        [{ x: o.x + 560, y: o.y + 330 }, { x: o.x + 660, y: o.y + 330 }],
      );
      await expect(level).toHaveText("100%");
      await expectNoSelection(page);
      // The sticky now shows at (100..260, 70..170). (230, 160) lies on it only after the pan.
      await expect(async () => {
        await mouseDrag(page, canvas, { x: 230, y: 160 }, { x: 0, y: 20 });
        expect(await readPosition(page)).toEqual({ x: 40, y: 60 });
      }).toPass({ timeout: 3000 });
    });

    await test.step("two fingers that spread to twice their distance zoom to 200%", async () => {
      await page.getByRole("button", { name: "Reset view" }).click();
      // A mouse press on empty board clears the selection that the mouse drag above made.
      const corner = await cornerOf(canvas);
      await page.mouse.click(corner.x + 600, corner.y + 450);
      await expectNoSelection(page);
      const o = await cornerOf(canvas);
      await fingers.twoFingerDrag(
        [{ x: o.x + 500, y: o.y + 300 }, { x: o.x + 600, y: o.y + 300 }],
        [{ x: o.x + 450, y: o.y + 300 }, { x: o.x + 650, y: o.y + 300 }],
      );
      await expect(level).toHaveText("200%");
      await expectNoSelection(page);
    });
  });

  test("REQ-001 AC-3: a second finger cancels the drag that the first finger started on a sticky", async ({ page }) => {
    const canvas = await openScene(page);
    const fingers = await Fingers.on(page);
    const o = await cornerOf(canvas);
    // The first finger lands on the sticky at (40..200, 40..140), the second on empty board.
    await fingers.twoFingerDrag(
      [{ x: o.x + 60, y: o.y + 60 }, { x: o.x + 400, y: o.y + 60 }],
      [{ x: o.x + 100, y: o.y + 100 }, { x: o.x + 440, y: o.y + 100 }],
    );
    await expect(page.getByLabel("Zoom level")).toHaveText("100%");
    await expectNoSelection(page);
    expect(await readPosition(page)).toEqual({ x: 40, y: 40 });
  });

  test("REQ-002 AC-1: on a phone viewport, one finger draws a marquee and two fingers zoom", async ({ page }) => {
    const canvas = await openScene(page);
    await page.setViewportSize({ width: 390, height: 844 });
    // The Stickies panel covers the board on a phone, so it closes first.
    await stickiesToggle(page).click();
    await expect(page.getByRole("region", { name: "Stickies" })).toBeHidden();
    const fingers = await Fingers.on(page);
    // The sticky shows at (152..312, 120..220) on the screen. The board header covers its top.
    const o = await cornerOf(canvas);

    await test.step("one finger from below the sticky to its left selects it, as a marquee does", async () => {
      await fingers.send("touchStart", [{ x: o.x + 20, y: o.y + 300, id: 1 }]);
      await fingers.send("touchMove", [{ x: o.x + 80, y: o.y + 200, id: 1 }]);
      await fingers.send("touchMove", [{ x: o.x + 100, y: o.y + 130, id: 1 }]);
      await fingers.send("touchEnd", []);
      await expect(page.getByRole("group", { name: "Edit menu for Command: Place order" })).toBeVisible();
      // A tap on empty board clears the selection, as before.
      await fingers.send("touchStart", [{ x: o.x + 20, y: o.y + 400, id: 1 }]);
      await fingers.send("touchEnd", []);
      await expectNoSelection(page);
    });

    await test.step("two fingers pinched to half their distance zoom to 50%", async () => {
      const centre = { x: 195, y: 420 };
      await fingers.twoFingerDrag(
        [{ x: centre.x - 80, y: centre.y }, { x: centre.x + 80, y: centre.y }],
        [{ x: centre.x - 40, y: centre.y }, { x: centre.x + 40, y: centre.y }],
      );
      await expect(page.getByLabel("Zoom level")).toHaveText("50%");
      await expectNoSelection(page);
    });
  });
});
