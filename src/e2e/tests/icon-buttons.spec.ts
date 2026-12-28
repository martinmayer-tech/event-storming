// 0000169: icon buttons with tooltips, and titles that a press renames in place (ADR-0185).
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { chooseRole, closeShare, openStickies } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
/** The least hit target of an icon button, in CSS pixels. */
const MIN_TARGET = 32;

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

/** Checks that a button shows an icon and no words, with a target of 32 px or more. */
async function expectIconButton(button: Locator): Promise<void> {
  await expect(button).toBeVisible();
  await expect(button).toHaveText("");
  await expect(button.locator("svg.es-icon")).toHaveCount(1);
  const box = await button.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(MIN_TARGET);
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(MIN_TARGET);
}

function tooltip(page: Page): Locator {
  return page.locator(".es-tooltip");
}

/** The card of one canvas on the home page, found by its name. */
function card(page: Page, name: string): Locator {
  return page
    .getByRole("list", { name: "Canvases" })
    .getByRole("listitem")
    .filter({ has: page.getByRole("link", { name }) });
}

/** Reloads the home page until the card shows. The server stores a canvas up to 2 s after a change. */
async function waitForCard(page: Page, name: string): Promise<void> {
  await expect
    .poll(
      async () => {
        await page.reload();
        await expect(page.getByRole("heading", { level: 1, name: "Your canvases" })).toBeVisible();
        await page.getByRole("searchbox", { name: "Search canvases" }).fill(name);
        return card(page, name).count();
      },
      { timeout: 20_000, intervals: [500, 1000, 2000] },
    )
    .toBe(1);
}

test.describe("0000169 icon buttons and titles renamed in place", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, path: string): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, path, { stickies: false });
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-001 and REQ-002: the board shows icon buttons with tooltips, and a press on the name renames it, with no axe violation", async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const canvasId = `icons-${randomBytes(5).toString("hex")}`;
    const name = `Icons ${randomBytes(4).toString("hex")}`;
    const owner = await open(browser, "alice", `/c/${canvasId}`);
    await expect(owner.getByRole("status")).toHaveText("Connected");
    const found: string[] = [];
    async function scan(state: string, page = owner): Promise<void> {
      for (const id of await blockingViolations(page)) found.push(`${state}: ${id}`);
    }
    const heading = owner.getByRole("heading", { level: 1 });
    const pencil = owner.getByRole("button", { name: "Rename canvas" });

    await test.step("AC-1: the pencil is an icon button, and hover shows its name as a tooltip", async () => {
      await expectIconButton(pencil);
      await pencil.hover();
      await expect(tooltip(owner)).toBeVisible();
      await expect(tooltip(owner)).toHaveText("Rename canvas");
      await expect(tooltip(owner)).toHaveAttribute("aria-hidden", "true");
      await scan("tooltip on the pencil");
      await owner.mouse.move(600, 500);
      await expect(tooltip(owner)).toBeHidden();
    });

    await test.step("AC-2: a press on the name opens a field in its place, and Enter keeps the new name", async () => {
      await heading.click();
      const field = owner.getByLabel("Canvas name");
      await expect(field).toBeFocused();
      await expect(field).toHaveValue("Untitled canvas");
      await expect(owner.getByRole("form", { name: "Rename canvas" }).getByRole("button")).toHaveCount(0);
      await field.fill(name);
      await scan("name field open");
      await field.press("Enter");
      await expect(heading).toHaveText(name);
      await expect(pencil).toBeFocused();
    });

    await test.step("AC-2: Escape leaves the name, and a press elsewhere keeps the change", async () => {
      await heading.click();
      await owner.getByLabel("Canvas name").fill("Not kept");
      await owner.getByLabel("Canvas name").press("Escape");
      await expect(heading).toHaveText(name);
      await heading.click();
      await owner.getByLabel("Canvas name").fill(`${name} v2`);
      // A press on the link state, plain text, moves focus out of the field.
      const status = await owner.getByRole("status").boundingBox();
      if (!status) throw new Error("the link state has no box");
      await owner.mouse.click(status.x + status.width / 2, status.y + status.height / 2);
      await expect(heading).toHaveText(`${name} v2`);
      await expect(owner.getByLabel("Canvas name")).toHaveCount(0);
    });

    await test.step("AC-3: keyboard focus shows the tooltip at once, and Escape hides it", async () => {
      await pencil.focus();
      await owner.keyboard.press("Shift+Tab");
      await owner.keyboard.press("Tab");
      await expect(pencil).toBeFocused();
      await expect(tooltip(owner)).toHaveText("Rename canvas");
      await expect(tooltip(owner)).toBeVisible();
      await owner.keyboard.press("Escape");
      await expect(tooltip(owner)).toBeHidden();
    });

    await test.step("AC-4: the panel, zoom, and sticky actions are icon buttons that keep their names", async () => {
      await expectIconButton(owner.getByRole("button", { name: "Fit all stickies" }));
      await openStickies(owner);
      await owner.getByLabel("Sticky text").fill("Order placed");
      await owner.getByRole("button", { name: "Add sticky" }).click();
      const label = "Domain event: Order placed";
      for (const action of ["Move", "Edit", "Delete"]) {
        await expectIconButton(owner.getByRole("button", { name: `${action} ${label}`, exact: true }));
      }
      await expectIconButton(owner.getByRole("button", { name: "Close panel" }));
      await owner.getByRole("button", { name: `Delete ${label}`, exact: true }).hover();
      await expect(tooltip(owner)).toHaveText(`Delete ${label}`);
      await scan("Stickies panel with icon buttons");
    });

    await test.step("AC-4: the share dialog keeps words on Invite and an icon on Cancel invite", async () => {
      const panel = owner.getByRole("region", { name: "Sharing" });
      await panel.getByRole("button", { name: "Share" }).click();
      await panel.getByLabel("Email").fill("carol@example.test");
      await chooseRole(panel, "viewer");
      await expect(panel.getByRole("button", { name: "Invite", exact: true })).toHaveText("Invite");
      await panel.getByRole("button", { name: "Invite", exact: true }).click();
      const cancel = panel.getByRole("button", { name: "Cancel invite for carol@example.test" });
      await expectIconButton(cancel);
      await expectIconButton(panel.getByRole("button", { name: "Close", exact: true }));
      await expectIconButton(panel.getByRole("button", { name: "Copy board id", exact: true }));
      await expectIconButton(panel.getByRole("button", { name: "Copy board name", exact: true }));
      await scan("share dialog");
      await closeShare(owner);
    });

    expect(found).toEqual([]);

    await test.step("AC-5: a viewer sees the name as plain text, with no pencil", async () => {
      const viewer = await open(browser, "carol", `/c/${canvasId}`);
      await expect(viewer.getByText("View only")).toBeVisible();
      const title = viewer.getByRole("heading", { level: 1 });
      await expect(title).toHaveText(`${name} v2`);
      await expect(viewer.getByRole("button", { name: "Rename canvas" })).toHaveCount(0);
      await title.click();
      await expect(viewer.getByLabel("Canvas name")).toHaveCount(0);
    });
  });

  test("REQ-002: a press on a card's name renames the canvas in place, and the rest of the card opens it", async ({ browser }) => {
    test.setTimeout(120_000);
    const canvasId = `icons-home-${randomBytes(5).toString("hex")}`;
    const name = `Home ${randomBytes(4).toString("hex")}`;
    const renamed = `${name} renamed`;
    const owner = await open(browser, "alice", `/c/${canvasId}`);
    await expect(owner.getByRole("status")).toHaveText("Connected");
    await owner.getByRole("heading", { level: 1 }).click();
    await owner.getByLabel("Canvas name").fill(name);
    await owner.getByLabel("Canvas name").press("Enter");
    await expect(owner.getByRole("heading", { level: 1 })).toHaveText(name);

    await owner.goto("/");
    await waitForCard(owner, name);
    const entry = card(owner, name);
    await expectIconButton(entry.getByRole("button", { name: `Rename ${name}` }));
    await entry.locator(".home-card-name").click();
    const field = owner.getByLabel("Canvas name");
    await expect(field).toBeFocused();
    expect(owner.url()).not.toContain(canvasId);
    expect(await blockingViolations(owner)).toEqual([]);
    await field.fill(renamed);
    await field.press("Enter");
    await expect(card(owner, renamed)).toHaveCount(1);
    await expect(card(owner, renamed).getByRole("button", { name: `Rename ${renamed}` })).toBeFocused();

    // The server stored the name, so it holds after a reload.
    await owner.getByRole("searchbox", { name: "Search canvases" }).fill("");
    await waitForCard(owner, renamed);
    // A press on the details under the name opens the canvas, as the link covers the card.
    const box = await card(owner, renamed).boundingBox();
    if (!box) throw new Error("the card has no box");
    await owner.mouse.click(box.x + 24, box.y + box.height - 12);
    await expect(owner).toHaveURL(new RegExp(`/c/${canvasId}$`));
    await expect(owner.getByRole("heading", { level: 1 })).toHaveText(renamed);
  });
});
