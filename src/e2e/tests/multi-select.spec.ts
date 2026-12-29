// 0000172: select many stickies (ADR-0189). A marquee, Shift with a press, group actions with undo, keys, and the panel.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { HOME_OFFSET, chooseKind, openStickies } from "../auth/board";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

/** The add form places stickies on a grid of 176 by 116 canvas pixels from (40, 40) (ADR-0200). */
const FIRST = { x: 40, y: 40 };
const COLUMN = 176;

function newCanvasId(): string {
  return `multi-select-${randomBytes(5).toString("hex")}`;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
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

/** The screen point of a canvas point at the home view. */
function onScreen(box: { x: number; y: number }, point: { x: number; y: number }): { x: number; y: number } {
  return { x: box.x + HOME_OFFSET.x + point.x, y: box.y + HOME_OFFSET.y + point.y };
}

/** A left drag between two canvas points at the home view. */
async function dragBetween(page: Page, canvas: Locator, from: { x: number; y: number }, to: { x: number; y: number }): Promise<void> {
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The canvas has no bounding box");
  const start = onScreen(box, from);
  const end = onScreen(box, to);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 6 });
  await page.mouse.up();
}

test.describe("0000172 select many stickies", () => {
  test("REQ-001 to REQ-003: marquee, Shift, group actions with undo, keys, and the panel, with no axe violation", async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page, "alice", `/c/${newCanvasId()}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    const canvas = page.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");
    const region = page.getByRole("region", { name: "Canvas view" });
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

    await test.step("REQ-001 AC-1: a left drag on empty board selects the stickies it touches", async () => {
      await expect(async () => {
        await dragBetween(page, canvas, { x: 20, y: 20 }, { x: FIRST.x + COLUMN + 40, y: 120 });
        await expect(bar).toContainText("2 selected", { timeout: 1000 });
      }).toPass({ timeout: 10_000 });
      for (const id of await blockingViolations(page)) found.push(`selection bar: ${id}`);
    });

    await test.step("REQ-002 AC-1: a drag of one selected sticky moves both, and Ctrl+Z moves them back", async () => {
      await dragBetween(page, canvas, { x: FIRST.x + COLUMN + 60, y: 60 }, { x: FIRST.x + COLUMN + 100, y: 90 });
      await openStickies(page);
      expect(await readPosition(page, "Domain event: Order placed")).toEqual({ x: 80, y: 70 });
      expect(await readPosition(page, "Domain event: Order paid")).toEqual({ x: FIRST.x + COLUMN + 40, y: 70 });
      expect(await readPosition(page, "Domain event: Order shipped")).toEqual({ x: FIRST.x + 2 * COLUMN, y: 40 });
      await expect(page.getByRole("button", { name: "Undo move" })).toBeVisible();
      await closeStickiesButton(page).click();
      await region.focus();
      await page.keyboard.press("ControlOrMeta+z");
      await openStickies(page);
      expect(await readPosition(page, "Domain event: Order placed")).toEqual({ x: 40, y: 40 });
      expect(await readPosition(page, "Domain event: Order paid")).toEqual({ x: FIRST.x + COLUMN, y: 40 });
      await closeStickiesButton(page).click();
    });

    await test.step("REQ-002 AC-4: the bar's kind picker changes both kinds", async () => {
      await expect(bar).toContainText("2 selected");
      await chooseKind(bar.getByLabel("Change kind"), "Hotspot");
      await openStickies(page);
      await expect(stickyLabels(page)).toHaveText([
        "Hotspot: Order placed",
        "Hotspot: Order paid",
        "Domain event: Order shipped",
      ]);
      await closeStickiesButton(page).click();
    });

    await test.step("REQ-002 AC-3: Duplicate copies the group, and Delete on the Canvas view removes the copies", async () => {
      await bar.getByRole("button", { name: "Duplicate 2 stickies" }).click();
      await expect(bar).toContainText("2 selected");
      await openStickies(page);
      await expect(stickyLabels(page)).toHaveCount(5);
      await closeStickiesButton(page).click();
      await region.focus();
      await page.keyboard.press("Delete");
      await expect(bar).toHaveCount(0);
      await openStickies(page);
      await expect(stickyLabels(page)).toHaveCount(3);
      await closeStickiesButton(page).click();
    });

    await test.step("REQ-003 AC-1: Ctrl+A selects every sticky and Escape clears", async () => {
      await region.focus();
      await page.keyboard.press("ControlOrMeta+a");
      await expect(bar).toContainText("3 selected");
      await page.keyboard.press("Escape");
      await expect(bar).toHaveCount(0);
    });

    await test.step("REQ-001 AC-2: Shift with a press adds a sticky to the selection", async () => {
      const box = await canvas.boundingBox();
      if (!box) throw new Error("The canvas has no bounding box");
      const first = onScreen(box, { x: FIRST.x + 20, y: 60 });
      const third = onScreen(box, { x: FIRST.x + 2 * COLUMN + 20, y: 60 });
      await page.mouse.click(first.x, first.y);
      await expect(page.getByRole("group", { name: "Edit menu for Hotspot: Order placed" })).toBeVisible();
      await page.keyboard.down("Shift");
      await page.mouse.click(third.x, third.y);
      await page.keyboard.up("Shift");
      await expect(bar).toContainText("2 selected");
      await expect(page.getByRole("group", { name: /^Edit menu/ })).toHaveCount(0);
    });

    await test.step("REQ-003 AC-2 to AC-4: the panel's checkboxes, Shift with a click, and Select all", async () => {
      await page.getByRole("button", { name: "Clear selection" }).click();
      await expect(bar).toHaveCount(0);
      await openStickies(page);
      await page.getByRole("checkbox", { name: "Select Hotspot: Order placed" }).check();
      await page.getByRole("checkbox", { name: "Select Domain event: Order shipped" }).click({ modifiers: ["Shift"] });
      await expect(bar).toContainText("3 selected");
      await expect(page.getByRole("checkbox", { name: "Select all" })).toBeChecked();
      for (const id of await blockingViolations(page)) found.push(`panel with checkboxes: ${id}`);
      await page.getByRole("checkbox", { name: "Select all" }).uncheck();
      await expect(bar).toHaveCount(0);
    });

    expect(found).toEqual([]);
  });
});
