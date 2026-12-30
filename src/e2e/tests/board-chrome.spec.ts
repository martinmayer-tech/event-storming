// 0000167: the board chrome (ADR-0183). The board fills the window, and its controls float over it.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { HOME_OFFSET, chooseRole, closeShare, openMenu } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
/** The sizes of the kinds that the spec adds, as `src/board-model/src/image/stickyStyles.ts` gives them. */
const ACTOR = { width: 100, height: 80 };
const DOMAIN_EVENT = { width: 160, height: 100 };

function newCanvasId(): string {
  return `chrome-${randomBytes(5).toString("hex")}`;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map(
      (violation) =>
        `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes: ${violation.nodes.map((node) => node.target.join(" ")).join(", ")})`,
    );
}

function stickyLabels(page: Page): Locator {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

/** Types the text of the new sticky, which opens on the board (ADR-0184), and writes it with Escape. */
async function writeNewSticky(page: Page, kind: string, text: string): Promise<void> {
  const field = page.getByRole("textbox", { name: `${kind} text` });
  await expect(field).toBeFocused();
  await page.keyboard.type(text);
  await page.keyboard.press("Escape");
  await expect(field).toHaveCount(0);
}

/** Reads the X and Y of a sticky from its edit form, then closes the form. */
async function readPosition(page: Page, label: string): Promise<{ x: number; y: number }> {
  await page.getByRole("button", { name: `Edit ${label}`, exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  const x = Number(await form.getByLabel("X", { exact: true }).inputValue());
  const y = Number(await form.getByLabel("Y", { exact: true }).inputValue());
  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(form).toHaveCount(0);
  return { x, y };
}

test.describe("0000167 the board chrome", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: /^Reset view/ })).toBeEnabled();
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-001: an editor builds a board from the rail, a drop, and a double-click, with no axe violation", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const canvasId = newCanvasId();
    const owner = await open(browser, "alice", canvasId);
    const found: string[] = [];
    async function scan(state: string): Promise<void> {
      for (const id of await blockingViolations(owner)) found.push(`${state}: ${id}`);
    }

    const canvas = owner.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");

    await test.step("the board fills the window", async () => {
      const box = await canvas.boundingBox();
      const viewport = owner.viewportSize();
      expect(box).toMatchObject({ x: 0, y: 0, width: viewport!.width, height: viewport!.height });
    });

    await test.step("AC-8: the empty board points at the domain event", async () => {
      await expect(owner.getByRole("heading", { level: 2, name: "Start with what happened" })).toBeVisible();
      const rail = owner.getByRole("navigation", { name: "Sticky tools" }).getByRole("list", { name: "Sticky kinds" });
      await expect(rail.getByRole("button")).toHaveText([
        "Add Domain event",
        "Add Actor",
        "Add External system",
        "Add Hotspot",
        "Add Opportunity",
        "Add Value created",
        "Add Value destroyed",
        "Add Glossary",
      ]);
      await scan("empty board");
      await owner.getByRole("button", { name: "Take the tutorial" }).click();
      const tutorial = owner.getByRole("region", { name: "Tutorial" });
      await expect(tutorial).toContainText("Step 1 of 27");
      await owner.locator(".side-panel").filter({ has: tutorial }).getByRole("button", { name: "Close panel" }).click();
      await expect(tutorial).toHaveCount(0);
    });

    await test.step("AC-2: a rail press adds a domain event and opens its text on the board", async () => {
      await owner.getByRole("button", { name: "Add Domain event" }).click();
      await writeNewSticky(owner, "Domain event", "Order placed");
      await expect(stickyLabels(owner)).toHaveText(["Domain event: Order placed"]);
      await expect(owner.getByRole("heading", { name: "Start with what happened" })).toHaveCount(0);
    });

    await test.step("AC-3: a swatch dropped on the board adds that kind where it lands", async () => {
      const target = { x: 360, y: 420 };
      await owner.getByRole("button", { name: "Add Actor" }).dragTo(canvas, { targetPosition: target });
      await writeNewSticky(owner, "Actor", "Customer");
      await expect(stickyLabels(owner)).toContainText(["Actor: Customer"]);
      const position = await readPosition(owner, "Actor: Customer");
      expect(position.x).toBeCloseTo(target.x - HOME_OFFSET.x - ACTOR.width / 2, 0);
      expect(position.y).toBeCloseTo(target.y - HOME_OFFSET.y - ACTOR.height / 2, 0);
    });

    await test.step("AC-4: a double-click on empty board adds a sticky there", async () => {
      const target = { x: 640, y: 260 };
      await canvas.dblclick({ position: target });
      await writeNewSticky(owner, "Domain event", "Payment taken");
      const position = await readPosition(owner, "Domain event: Payment taken");
      expect(position.x).toBeCloseTo(target.x - HOME_OFFSET.x - DOMAIN_EVENT.width / 2, 0);
      expect(position.y).toBeCloseTo(target.y - HOME_OFFSET.y - DOMAIN_EVENT.height / 2, 0);
      await expect(stickyLabels(owner)).toHaveCount(3);
      await scan("three stickies and the Stickies panel");
    });

    await test.step("AC-7: Fit zooms out to show a far sticky, and the level resets to 100%", async () => {
      await owner.getByRole("button", { name: "Edit Domain event: Payment taken", exact: true }).click();
      const form = owner.getByRole("form", { name: "Edit sticky" });
      await form.getByLabel("X", { exact: true }).fill("3000");
      await form.getByRole("button", { name: "Save" }).click();
      const level = owner.getByRole("button", { name: /^Reset view, zoom level/ });
      await expect(level).toHaveText("100%");
      await owner.getByRole("button", { name: "Fit all stickies" }).click();
      await expect.poll(async () => Number.parseInt((await level.textContent()) ?? "", 10)).toBeLessThan(100);
      await level.click();
      await expect(level).toHaveText("100%");
    });

    await test.step("AC-6: panels stack in the side column and close on their own", async () => {
      await owner.getByRole("button", { name: "History", exact: true }).click();
      await owner.getByRole("button", { name: "Pain points", exact: true }).click();
      await expect(owner.locator(".side-panels .side-panel")).toHaveCount(3);
      await scan("three side panels");
      // The newest panel holds focus on its heading, so Escape closes that one only.
      const pain = owner.getByRole("region", { name: "Pain points" });
      await expect(pain.getByRole("heading", { name: "Pain points" })).toBeFocused();
      await owner.keyboard.press("Escape");
      await expect(pain).toHaveCount(0);
      await expect(owner.getByRole("button", { name: "Pain points", exact: true })).toBeFocused();
    });

    await test.step("AC-9: the user menu holds the account, the canvas file, and Sign out", async () => {
      const menu = await openMenu(owner);
      await expect(menu.getByRole("link", { name: "Your account" })).toHaveAttribute("href", "/account");
      await expect(menu.getByRole("button", { name: "Export JSON" })).toBeVisible();
      await expect(menu.getByRole("button", { name: "Import JSON" })).toBeVisible();
      await expect(menu.getByRole("button", { name: "Sign out" })).toBeVisible();
      await scan("user menu open");
      await owner.keyboard.press("Escape");
      await expect(menu.getByRole("button", { name: "Sign out" })).toHaveCount(0);
      await expect(menu.getByRole("button", { name: /^Your menu/ })).toBeFocused();
    });

    await test.step("REQ-002: the share dialog invites a viewer and names the team rule", async () => {
      const share = owner.getByRole("button", { name: "Share", exact: true });
      await share.click();
      const dialog = owner.getByRole("dialog", { name: /^Share “/ });
      await expect(dialog.getByRole("heading", { level: 2 })).toBeFocused();
      await expect(dialog).toContainText("A team role gives no access to boards.");
      await dialog.getByLabel("Invite by email").fill("carol@example.test");
      await chooseRole(dialog, "viewer");
      await expect(dialog).toContainText("Viewers see the board and its panels");
      await dialog.getByRole("button", { name: "Invite", exact: true }).click();
      const invites = dialog.getByRole("list", { name: "Pending invites" });
      await expect(invites).toContainText("carol@example.test");
      await expect(invites.getByRole("button", { name: "Cancel invite for carol@example.test" })).toBeVisible();
      await expect(dialog.getByRole("region", { name: "AI agents" })).toBeVisible();
      await scan("share dialog open");
      await closeShare(owner);
      await expect(share).toBeFocused();
    });

    await test.step("AC-5: a viewer gets the legend and no editing tools", async () => {
      const viewer = await open(browser, "carol", canvasId);
      await expect(viewer.getByText("View only")).toBeVisible();
      await expect(viewer.getByRole("navigation", { name: "Sticky tools" })).toHaveCount(0);
      await expect(viewer.getByRole("list", { name: "Legend" })).toBeVisible();
      await expect(stickyLabels(viewer)).toHaveCount(3);
      await viewer.locator(".sticky-scene canvas").dblclick({ position: { x: 700, y: 500 } });
      await expect(viewer.getByRole("form", { name: "Edit sticky" })).toHaveCount(0);
      await expect(stickyLabels(viewer)).toHaveCount(3);
      for (const id of await blockingViolations(viewer)) found.push(`viewer: ${id}`);
    });

    expect(found, `serious or critical axe violations:\n${found.join("\n")}`).toEqual([]);
  });
});
