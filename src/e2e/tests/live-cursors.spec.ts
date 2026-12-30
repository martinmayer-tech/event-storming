// 0000206 (ADR-0209): two people on one board. One sees the other's cursor and the outline of the
// sticky they edit, and the app refuses a change to that sticky until the edit ends.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { HOME_OFFSET, chooseRole, closeShare, openStickies } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
const LOCKED = "Locked: bob is editing this sticky";

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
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

test.describe("0000206 live cursors, edit outlines, and sticky locks", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: /^Reset view/ })).toBeEnabled();
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-002 and REQ-003: a cursor, an outline with the holder's name, and a refused edit", async ({ browser }) => {
    test.setTimeout(120_000);
    const canvasId = `live-${randomBytes(5).toString("hex")}`;
    const alice = await open(browser, "alice", canvasId);
    const drawn = await alice
      .locator(".sticky-scene canvas")
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");

    await alice.getByRole("button", { name: "Add Domain event", exact: true }).click();
    await alice.keyboard.type("Order placed");
    await alice.keyboard.press("Escape");
    await alice.getByRole("button", { name: "Share", exact: true }).click();
    const dialog = alice.getByRole("dialog", { name: /^Share “/ });
    await dialog.getByLabel("Invite by email").fill("bob@example.test");
    await chooseRole(dialog, "editor");
    await dialog.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(dialog.getByRole("list", { name: "Pending invites" })).toContainText("bob@example.test");
    await closeShare(alice);
    const bob = await open(browser, "bob", canvasId);

    await openStickies(alice);
    const at = await readPosition(alice, "Domain event: Order placed");
    const onSticky = { x: HOME_OFFSET.x + at.x + 40, y: HOME_OFFSET.y + at.y + 60 };
    const aliceCanvas = alice.locator(".sticky-scene canvas");
    const bobCanvas = bob.locator(".sticky-scene canvas");

    await test.step("REQ-002 AC-2: Alice sees Bob's cursor with his name", async () => {
      await bobCanvas.hover({ position: { x: onSticky.x - 120, y: onSticky.y + 140 } });
      await bobCanvas.hover({ position: { x: onSticky.x - 100, y: onSticky.y + 150 } });
      const cursor = alice.locator(".live-cursor", { hasText: "bob" });
      await expect(cursor).toBeVisible();
      await expect(cursor).toHaveCSS("transform", /matrix/);
    });

    await test.step("REQ-003 AC-1 and AC-3: Bob's edit shows an outline with his name, and Alice's list names him", async () => {
      // Alice's edit form held the sticky a moment ago. Her page lets it go within one send interval.
      await expect(async () => {
        await bobCanvas.dblclick({ position: onSticky });
        await expect(bob.getByRole("textbox", { name: "Domain event text" })).toBeFocused({ timeout: 1000 });
      }).toPass({ timeout: 10_000 });
      await bob.keyboard.press("End");
      await bob.keyboard.type(" today");
      await expect(alice.locator('.live-outline[data-holder="bob"]')).toBeVisible();
      await expect(alice.locator(".live-outline-tag")).toHaveText("bob");
      await expect(alice.getByRole("list", { name: "Stickies" }).getByText(LOCKED)).toBeVisible();
    });

    await test.step("REQ-003 AC-2: Alice's edit, delete, and list edit change nothing and name Bob", async () => {
      await aliceCanvas.dblclick({ position: onSticky });
      await expect(alice.getByRole("textbox", { name: "Domain event text" })).toHaveCount(0);
      const menu = alice.getByRole("group", { name: "Edit menu for Domain event: Order placed" });
      await expect(menu).toContainText(LOCKED);
      await expect(menu.getByRole("button", { name: "Delete" })).toHaveCount(0);
      await alice.getByRole("region", { name: "Canvas view" }).focus();
      await alice.keyboard.press("Delete");
      await alice.getByRole("button", { name: "Edit Domain event: Order placed", exact: true }).click();
      await expect(alice.getByRole("form", { name: "Edit sticky" })).toHaveCount(0);
      await expect(alice.getByRole("list", { name: "Stickies" }).getByRole("listitem")).toHaveCount(1);
      expect(await blockingViolations(alice)).toEqual([]);
    });

    await test.step("REQ-003 AC-1: the lock ends with Bob's edit, and his text lands", async () => {
      await bob.keyboard.press("Escape");
      await expect(alice.locator(".live-outline")).toHaveCount(0);
      await expect(alice.getByRole("list", { name: "Stickies" })).toContainText("Order placed today");
      await aliceCanvas.dblclick({ position: onSticky });
      await expect(alice.getByRole("textbox", { name: "Domain event text" })).toBeFocused();
    });
  });
});
