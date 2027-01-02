// 0000173, 0000174, and 0000182 (ADR-0190): pivotal events, lanes, frames, labels, and connectors on the board.
// 0000199 (ADR-0199): each pivotal event draws a dashed boundary line, and no header strip shows.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { HOME_OFFSET, openStickies } from "../auth/board";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

/** The rail adds a frame of 640 by 400 centred on the view, with its title bar 28 pixels above it. */
const FRAME = { width: 640, height: 400, title: 28 };

function newCanvasId(): string {
  return `board-objects-${randomBytes(5).toString("hex")}`;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => {
      // Each node's selector and summary name the element, so a failure says what to fix.
      const nodes = violation.nodes.map((node) => `${node.target.join(" ")}: ${node.failureSummary ?? ""}`).join("; ");
      return `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes) ${nodes}`;
    });
}

/**
 * Counts the rows of a screenshot column, from `top` for `height` pixels, that hold a dark grey pixel
 * within one pixel of `x`. The board's policy blocks data URLs, so a blank page decodes the image.
 */
async function darkRows(page: Page, x: number, top: number, height: number): Promise<number> {
  const png = await page.screenshot({ clip: { x: x - 1, y: top, width: 3, height } });
  const blank = await page.context().newPage();
  try {
    return await blank.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const pixels = context.getImageData(0, 0, image.width, image.height).data;
      let rows = 0;
      for (let row = 0; row < image.height; row += 1) {
        for (let column = 0; column < image.width; column += 1) {
          const at = (row * image.width + column) * 4;
          // The line is #5b616b on the #f5f5f2 board. Anything darker than mid grey counts.
          if (pixels[at]! < 160 && pixels[at + 1]! < 160 && pixels[at + 2]! < 170) {
            rows += 1;
            break;
          }
        }
      }
      return rows;
    }, png.toString("base64"));
  } finally {
    await blank.close();
  }
}

function stickyLabels(page: Page): Locator {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

function closeStickiesButton(page: Page): Locator {
  return page
    .locator(".side-panel")
    .filter({ has: page.getByRole("region", { name: "Stickies" }) })
    .getByRole("button", { name: "Close panel" });
}

/** Reads the X and Y of a sticky from its edit form in the Stickies panel, then closes the form. */
async function readPosition(page: Page, label: string): Promise<{ x: number; y: number }> {
  await page.getByRole("button", { name: `Edit ${label}`, exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  const x = Number(await form.getByLabel("X", { exact: true }).inputValue());
  const y = Number(await form.getByLabel("Y", { exact: true }).inputValue());
  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(form).toHaveCount(0);
  return { x, y };
}

/** Moves a sticky to a canvas point through its edit form in the Stickies panel. */
async function placeSticky(page: Page, label: string, at: { x: number; y: number }): Promise<void> {
  await page.getByRole("button", { name: `Edit ${label}`, exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  await form.getByLabel("X", { exact: true }).fill(String(at.x));
  await form.getByLabel("Y", { exact: true }).fill(String(at.y));
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toHaveCount(0);
}

/** The screen point of a canvas point at the home view. */
function onScreen(box: { x: number; y: number }, point: { x: number; y: number }): { x: number; y: number } {
  return { x: box.x + HOME_OFFSET.x + point.x, y: box.y + HOME_OFFSET.y + point.y };
}

test.describe("0000173 board objects", () => {
  test("pivotal events, lanes, frames, labels, and connectors, with no axe violation", async ({ page }) => {
    test.setTimeout(150_000);
    await signIn(page, "alice", `/c/${newCanvasId()}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    const canvas = page.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");
    const box = await canvas.boundingBox();
    if (!box) throw new Error("The canvas has no bounding box");
    const click = async (point: { x: number; y: number }, shift = false) => {
      const at = onScreen(box, point);
      if (shift) await page.keyboard.down("Shift");
      await page.mouse.click(at.x, at.y);
      if (shift) await page.keyboard.up("Shift");
    };
    const structure = page.getByRole("list", { name: "Board structure" });
    const bar = page.getByRole("toolbar", { name: "Selection" });
    const found: string[] = [];

    await test.step("three domain events in a row from the add form", async () => {
      await openStickies(page);
      for (const text of ["Order placed", "Order paid", "Order shipped"]) {
        await page.getByLabel("Sticky text").fill(text);
        await page.getByRole("button", { name: "Add sticky" }).click();
      }
      await expect(stickyLabels(page)).toHaveCount(3);
      await closeStickiesButton(page).click();
    });

    await test.step("REQ-004: the edit menu marks a domain event pivotal, and the panel lists it", async () => {
      await click({ x: 60, y: 60 });
      const menu = page.getByRole("group", { name: "Edit menu for Domain event: Order placed" });
      await expect(menu).toBeVisible();
      await menu.getByRole("button", { name: "Pivotal event" }).click();
      await expect(menu.getByRole("button", { name: "Pivotal event" })).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("button", { name: "Pivotal events", exact: true }).click();
      await expect(page.getByRole("list", { name: "Pivotal events" })).toContainText("Order placed");
      for (const id of await blockingViolations(page)) found.push(`pivotal panel: ${id}`);
      await page.getByRole("button", { name: "Pivotal events", exact: true }).click();
    });

    await test.step("0000199 (ADR-0199): no header strip, and a dashed dark grey boundary line runs down the whole board", async () => {
      await expect(page.getByRole("region", { name: "Pivotal events lane" })).toHaveCount(0);
      await expect(page.locator(".pivotal-lane")).toHaveCount(0);
      // The add form put "Order placed" at (40, 40). As a pivotal event it draws 208 wide, so its line runs at x 144.
      const lineX = Math.round(box.x + HOME_OFFSET.x + 40 + 104);
      const top = Math.round(box.y + HOME_OFFSET.y + 40 + 130 + 40);
      const column = await darkRows(page, lineX, top, 240);
      // Dashes of 10 pixels with gaps of 6 put dark pixels in many rows far below the sticky.
      expect(column).toBeGreaterThan(60);
      // Away from the line, the board stays light.
      expect(await darkRows(page, lineX + 40, top, 240)).toBe(0);
    });

    await test.step("REQ-005 AC-1 and AC-5: the rail adds a lane, and the Structure panel renames it", async () => {
      await structure.getByRole("button", { name: "Add Lane" }).click();
      await page.getByRole("button", { name: "Structure", exact: true }).click();
      const lanes = page.getByRole("list", { name: "Lanes" });
      await expect(lanes).toContainText("Lane 1");
      await lanes.getByRole("button", { name: "Rename lane Lane 1" }).click();
      const field = page.getByRole("textbox", { name: "Lane name" });
      await field.fill("Customer");
      await field.press("Enter");
      await expect(lanes).toContainText("Customer");
      for (const id of await blockingViolations(page)) found.push(`structure panel: ${id}`);
      await page.getByRole("button", { name: "Structure", exact: true }).click();
    });

    // The rail centres a new frame on the view, so its place follows from the size of the canvas.
    const centre = { x: Math.round(box.width / 2 - HOME_OFFSET.x), y: Math.round(box.height / 2 - HOME_OFFSET.y) };
    const frame = { x: centre.x - FRAME.width / 2, y: centre.y - FRAME.height / 2 };

    await test.step("REQ-005 AC-3: a title drag moves the frame with the sticky inside it", async () => {
      await structure.getByRole("button", { name: "Add Frame" }).click();
      await openStickies(page);
      await placeSticky(page, "Domain event: Order shipped", { x: frame.x + 40, y: frame.y + 40 });
      await closeStickiesButton(page).click();
      // The title bar runs the full width, and its right end lies clear of the stickies.
      const start = onScreen(box, { x: frame.x + FRAME.width - 80, y: frame.y - FRAME.title / 2 });
      // Alt turns snapping off, so the frame moves by the pointer's distance exactly (ADR-0245).
      await page.keyboard.down("Alt");
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x + 40, start.y + 30, { steps: 6 });
      await page.mouse.up();
      await page.keyboard.up("Alt");
      await openStickies(page);
      await expect(page.getByRole("button", { name: "Undo move" })).toBeVisible();
      expect(await readPosition(page, "Domain event: Order shipped")).toEqual({ x: frame.x + 80, y: frame.y + 70 });
      await closeStickiesButton(page).click();
    });

    await test.step("REQ-005 AC-4: the rail adds a label, typed on the board", async () => {
      await structure.getByRole("button", { name: "Add Label" }).click();
      const text = page.getByRole("textbox", { name: "Label text" });
      await expect(text).toBeFocused();
      await page.keyboard.type("Checkout");
      await page.keyboard.press("Escape");
      await openStickies(page);
      await expect(stickyLabels(page)).toContainText(["Label: Checkout"]);
      await closeStickiesButton(page).click();
    });

    await test.step("REQ-006: the selection bar connects two stickies, and offers to remove the connector", async () => {
      await page.keyboard.press("Escape");
      await click({ x: 60, y: 60 });
      await click({ x: 300, y: 60 }, true);
      await expect(bar).toContainText("2 selected");
      await bar.getByRole("button", { name: "Connect Order placed to Order paid" }).click();
      await expect(bar.getByRole("button", { name: "Remove the connector" })).toBeVisible();
      for (const id of await blockingViolations(page)) found.push(`selection bar: ${id}`);
    });

    expect(found).toEqual([]);
  });
});
