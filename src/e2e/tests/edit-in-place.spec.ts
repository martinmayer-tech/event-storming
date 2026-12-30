// 0000168: edit a sticky in place (ADR-0184). People type on the sticky, use its edit menu, and add the next one by key.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { HOME_OFFSET, chooseRole, closeShare, openStickies } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
/** The domain event size, as `src/board-model/src/image/stickyStyles.ts` gives it. */
const DOMAIN_EVENT = { width: 160, height: 100 };
/** The gap that Tab and Enter leave before the next sticky, one grid step. */
const GAP = 24;

function newCanvasId(): string {
  return `in-place-${randomBytes(5).toString("hex")}`;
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

/**
 * Reads one pixel of a screenshot. The board's policy blocks data URLs, so a blank page of the same
 * context decodes the image.
 */
async function pixelAt(context: BrowserContext, png: Buffer, x: number, y: number): Promise<number[]> {
  const blank = await context.newPage();
  try {
    return await blank.evaluate(
      async ({ data, x, y }) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return Array.from(context.getImageData(x, y, 1, 1).data);
      },
      { data: png.toString("base64"), x, y },
    );
  } finally {
    await blank.close();
  }
}

test.describe("0000168 edit a sticky in place", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<{ page: Page; context: BrowserContext }> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: /^Reset view/ })).toBeEnabled();
    return { page, context };
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-001 and REQ-002: an editor types on stickies, adds the next by key, and uses the edit menu, with no axe violation", async ({
    browser,
    browserName,
  }) => {
    test.setTimeout(120_000);
    const canvasId = newCanvasId();
    const { page: owner, context } = await open(browser, "alice", canvasId);
    const found: string[] = [];
    async function scan(state: string, page = owner): Promise<void> {
      for (const id of await blockingViolations(page)) found.push(`${state}: ${id}`);
    }

    const canvas = owner.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");
    const region = owner.getByRole("region", { name: "Canvas view" });
    const text = owner.getByRole("textbox", { name: "Domain event text" });

    await test.step("AC-3: a rail press opens the new sticky's text on the board, with the key hint", async () => {
      await owner.getByRole("button", { name: "Add Domain event" }).click();
      await expect(text).toBeFocused();
      await expect(owner.locator(".sticky-hint")).toHaveText(/Tab next right.*Shift\+Tab left.*Enter below.*Esc done/);
      await expect(owner.getByRole("region", { name: "Stickies" })).toHaveCount(0);
      await owner.keyboard.type("Order placed");
      await scan("text open on the board");
    });

    await test.step("AC-5: Tab adds the next sticky to the right, and Enter the next one below", async () => {
      await owner.keyboard.press("Tab");
      await expect(text).toBeFocused();
      await expect(text).toHaveValue("");
      await owner.keyboard.type("Payment taken");
      await owner.keyboard.press("Enter");
      await expect(text).toHaveValue("");
      await owner.keyboard.type("Payment failed");
    });

    await test.step("AC-4: Escape writes the text and keeps the sticky selected", async () => {
      await owner.keyboard.press("Escape");
      await expect(text).toHaveCount(0);
      await expect(region).toBeFocused();
      await expect(owner.getByRole("group", { name: "Edit menu for Domain event: Payment failed" })).toBeVisible();
      await scan("edit menu open");
    });

    let first = { x: 0, y: 0 };
    await test.step("the stickies sit in a row and a column, a grid step apart", async () => {
      await openStickies(owner);
      await expect(stickyLabels(owner)).toHaveText([
        "Domain event: Order placed",
        "Domain event: Payment taken",
        "Domain event: Payment failed",
      ]);
      first = await readPosition(owner, "Domain event: Order placed");
      const second = await readPosition(owner, "Domain event: Payment taken");
      const third = await readPosition(owner, "Domain event: Payment failed");
      expect(second).toEqual({ x: first.x + DOMAIN_EVENT.width + GAP, y: first.y });
      expect(third).toEqual({ x: second.x, y: second.y + DOMAIN_EVENT.height + GAP });
      await owner.locator(".side-panel").filter({ has: owner.getByRole("region", { name: "Stickies" }) })
        .getByRole("button", { name: "Close panel" }).click();
    });

    await test.step("REQ-002 AC-2: the sticky casts a shadow down and to the right", async () => {
      // The WebKit build in CI shows no shadow pixel, a known gap that ADR-0184 records.
      if (browserName === "webkit") return;
      // The view holds still at home, so a canvas point shows at the home offset.
      const screenX = HOME_OFFSET.x + first.x + DOMAIN_EVENT.width + 3;
      const screenY = HOME_OFFSET.y + first.y + DOMAIN_EVENT.height / 2;
      const png = await owner.screenshot();
      const [red = 255] = await pixelAt(context, png, screenX, screenY);
      // The board is #f5f5f2, red 245. The shadow darkens it.
      expect(red).toBeLessThan(235);
    });

    await test.step("AC-6: the edit menu changes the kind, duplicates, and deletes", async () => {
      const menu = owner.getByRole("group", { name: "Edit menu for Domain event: Payment failed" });
      await menu.getByLabel("Change kind").selectOption({ label: "Hotspot" });
      const hotspotMenu = owner.getByRole("group", { name: "Edit menu for Hotspot: Payment failed" });
      await expect(hotspotMenu).toBeVisible();
      await hotspotMenu.getByRole("button", { name: "Duplicate" }).click();
      await openStickies(owner);
      await expect(stickyLabels(owner)).toHaveCount(4);
      // The open panel covers the copy's menu, so the keyboard reaches Delete, as Tab from the Canvas view would.
      await owner.getByRole("group", { name: "Edit menu for Hotspot: Payment failed" }).getByRole("button", { name: "Delete" }).press("Enter");
      await expect(stickyLabels(owner)).toHaveCount(3);
      await expect(stickyLabels(owner)).toContainText(["Hotspot: Payment failed"]);
    });

    await test.step("AC-2 and AC-4: a double-click opens a sticky's text, and a press on empty board writes it", async () => {
      await canvas.dblclick({ position: { x: HOME_OFFSET.x + first.x + 40, y: HOME_OFFSET.y + first.y + 60 } });
      await expect(text).toBeFocused();
      await expect(text).toHaveValue("Order placed");
      await owner.keyboard.press("ControlOrMeta+a");
      await owner.keyboard.type("Order created");
      await canvas.click({ position: { x: HOME_OFFSET.x + first.x - 200, y: HOME_OFFSET.y + first.y + 60 } });
      await expect(text).toHaveCount(0);
      await expect(stickyLabels(owner)).toContainText(["Domain event: Order created"]);
      await expect(owner.getByRole("group", { name: /^Edit menu/ })).toHaveCount(0);
    });

    await test.step("AC-8: a viewer can't select or edit a sticky on the board", async () => {
      const share = owner.getByRole("button", { name: "Share", exact: true });
      await share.click();
      const dialog = owner.getByRole("dialog", { name: /^Share “/ });
      await dialog.getByLabel("Invite by email").fill("carol@example.test");
      await chooseRole(dialog, "viewer");
      await dialog.getByRole("button", { name: "Invite", exact: true }).click();
      await expect(dialog.getByRole("list", { name: "Pending invites" })).toContainText("carol@example.test");
      await closeShare(owner);

      const { page: viewer } = await open(browser, "carol", canvasId);
      await expect(viewer.getByText("View only")).toBeVisible();
      const viewerCanvas = viewer.locator(".sticky-scene canvas");
      const onSticky = { x: HOME_OFFSET.x + first.x + 40, y: HOME_OFFSET.y + first.y + 60 };
      await viewerCanvas.click({ position: onSticky });
      await viewerCanvas.dblclick({ position: onSticky });
      await expect(viewer.getByRole("group", { name: /^Edit menu/ })).toHaveCount(0);
      await expect(viewer.getByRole("textbox")).toHaveCount(0);
      await scan("viewer", viewer);
    });

    expect(found, `serious or critical axe violations:\n${found.join("\n")}`).toEqual([]);
  });
});
