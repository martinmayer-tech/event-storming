import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { chooseRole, openStickies } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

/** The WCAG rule sets that the other specs scan with. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The impacts that fail the spec. */
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

/** The card of one canvas on the home page, found by its name. */
function card(page: Page, name: string) {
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

test.describe("0000165 the home page and canvas names (ADR-0181)", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, path: string): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, path);
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-003 and REQ-004: New canvas opens a board, the owner renames it, and the home page lists it", async ({ browser }) => {
    const name = `Checkout ${randomBytes(4).toString("hex")}`;
    const alice = await open(browser, "alice", "/");
    await expect(alice).toHaveURL(/\/$/);
    await expect(alice.getByRole("heading", { level: 1, name: "Your canvases" })).toBeVisible();
    await expect(alice.getByRole("group", { name: "Show" })).toBeVisible();
    expect(await blockingViolations(alice)).toEqual([]);

    await alice.getByRole("link", { name: "New canvas" }).click();
    await expect(alice).toHaveURL(/\/c\/[0-9a-f-]{36}$/);
    await expect(alice.getByRole("status")).toHaveText("Connected");
    await expect(alice.getByRole("heading", { level: 1 })).toHaveText("Untitled canvas");
    const canvasUrl = alice.url();

    await alice.getByRole("button", { name: "Rename canvas" }).click();
    await alice.getByLabel("Canvas name").fill(`  ${name}  `);
    expect(await blockingViolations(alice)).toEqual([]);
    await alice.getByLabel("Canvas name").press("Enter");
    await expect(alice.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(alice.getByRole("button", { name: "Rename canvas" })).toBeFocused();
    await openStickies(alice);
    await alice.getByLabel("Sticky text").fill("Order placed");
    await alice.getByRole("button", { name: "Add sticky" }).click();

    await alice.goto("/");
    await waitForCard(alice, name);
    const entry = card(alice, name);
    await expect(entry).toContainText("Owner");
    await expect(entry).toContainText("Big Picture");
    await expect(entry).toContainText("Edited");
    expect(await blockingViolations(alice)).toEqual([]);

    await alice.getByRole("button", { name: "Shared with you" }).click();
    await expect(card(alice, name)).toHaveCount(0);
    await alice.getByRole("button", { name: "Owned by you" }).click();
    await card(alice, name).getByRole("link").click();
    await expect(alice).toHaveURL(canvasUrl);
    await expect(alice.getByRole("heading", { level: 1 })).toHaveText(name);
  });

  test("REQ-002 and REQ-004: an invited viewer finds the canvas under Shared with you and cannot rename it", async ({ browser }) => {
    const name = `Shared ${randomBytes(4).toString("hex")}`;
    const canvasId = `home-${randomBytes(5).toString("hex")}`;
    const alice = await open(browser, "alice", `/c/${canvasId}`);
    await expect(alice.getByRole("status")).toHaveText("Connected");
    await alice.getByRole("button", { name: "Rename canvas" }).click();
    await alice.getByLabel("Canvas name").fill(name);
    await alice.getByLabel("Canvas name").press("Enter");
    await expect(alice.getByRole("heading", { level: 1 })).toHaveText(name);
    const panel = alice.getByRole("region", { name: "Sharing" });
    await panel.getByRole("button", { name: "Share" }).click();
    await panel.getByLabel("Email").fill("carol@example.test");
    await chooseRole(panel, "viewer");
    await panel.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText("carol@example.test");

    const carol = await open(browser, "carol", "/");
    await waitForCard(carol, name);
    await carol.getByRole("button", { name: "Shared with you" }).click();
    await expect(card(carol, name)).toContainText("Viewer");
    await expect(card(carol, name)).toContainText("Invited");
    await card(carol, name).getByRole("link").click();
    await expect(carol).toHaveURL(new RegExp(`/c/${canvasId}$`));
    await expect(carol.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(carol.getByText("View only")).toBeVisible();
    await expect(carol.getByRole("button", { name: "Rename canvas" })).toHaveCount(0);
  });
});
