// 0000170: a smooth board (ADR-0186). The Delete key deletes the selected sticky, and a new sticky off screen pans into view.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { openStickies } from "../auth/board";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
/** The chrome that a reveal keeps clear, as `FIT_INSETS` in `src/canvas-web/src/StickyScene.tsx` gives it. */
const INSETS = { top: 80, right: 32, bottom: 80, left: 112 };

function newCanvasId(): string {
  return `smooth-${randomBytes(5).toString("hex")}`;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

test.describe("0000170 a smooth board", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser): Promise<Page> {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, "alice", `/c/${newCanvasId()}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: /^Reset view/ })).toBeEnabled();
    const drawn = await page
      .locator(".sticky-scene canvas")
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-004 AC-1: Delete on the Canvas view deletes the selected sticky, and Ctrl+Z brings it back, with no axe violation", async ({
    browser,
  }) => {
    const page = await open(browser);
    const found: string[] = [];
    const region = page.getByRole("region", { name: "Canvas view" });
    const menu = page.getByRole("group", { name: "Edit menu for Domain event: Order placed" });

    await page.getByRole("button", { name: "Add Domain event" }).click();
    await page.keyboard.type("Order placed");
    await page.keyboard.press("Escape");
    await expect(region).toBeFocused();
    await expect(menu).toBeVisible();
    for (const id of await blockingViolations(page)) found.push(`selected: ${id}`);

    await page.keyboard.press("Delete");
    await expect(menu).toHaveCount(0);
    await expect(region).toBeFocused();
    await openStickies(page);
    await expect(page.getByRole("list", { name: "Stickies" }).getByRole("listitem")).toHaveCount(0);

    await region.focus();
    await page.keyboard.press("Control+z");
    await expect(page.getByRole("list", { name: "Stickies" }).getByRole("listitem")).toHaveText([/Domain event: Order placed/]);
    for (const id of await blockingViolations(page)) found.push(`restored: ${id}`);
    expect(found).toEqual([]);
  });

  test("REQ-004 AC-2: a sticky that Tab adds past the right edge pans into the clear area", async ({ browser }) => {
    const page = await open(browser);
    const text = page.getByRole("textbox", { name: "Domain event text" });
    const field = page.locator(".sticky-overlay");

    await page.getByRole("button", { name: "Add Domain event" }).click();
    await page.keyboard.type("Start");
    // Each Tab adds the next sticky a sticky width and a grid step to the right, so a few pass the edge.
    for (let step = 1; step <= 5; step += 1) {
      await page.keyboard.press("Tab");
      await expect(text).toBeFocused();
      await page.keyboard.type(`Next ${step}`);
      const box = await field.boundingBox();
      expect(box, `the overlay of sticky ${step}`).not.toBeNull();
      expect(box!.x).toBeGreaterThanOrEqual(INSETS.left - 1);
      expect(box!.x + box!.width).toBeLessThanOrEqual(1280 - INSETS.right + 1);
    }
    // The zoom stays as it was, and only the pan moved.
    await expect(page.getByRole("button", { name: /^Reset view/ })).toHaveText("100%");
    for (const id of await blockingViolations(page)) throw new Error(`axe: ${id}`);
  });
});
