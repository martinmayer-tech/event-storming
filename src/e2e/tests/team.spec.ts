import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { openMenu } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

/** The WCAG rule sets that REQ-005 of 0000011 names. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function row(page: Page, username: string) {
  return page.getByRole("table", { name: "People" }).getByRole("row").filter({ hasText: username });
}

test.describe("0000155 the team page", () => {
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

  test("REQ-001 AC-1: an Owner opens Team from the menu and sees every role", async ({ browser }) => {
    const alice = await open(browser, "alice", `/c/team-${randomBytes(5).toString("hex")}`);
    await (await openMenu(alice)).getByRole("link", { name: "Team" }).click();
    await expect(alice).toHaveURL(/\/team$/);
    await expect(row(alice, "alice")).toContainText("Owner");
    await expect(row(alice, "bob")).toContainText("Admin");
    await expect(row(alice, "carol")).toContainText("Member");
    await expect(row(alice, "carol").getByRole("button", { name: "Remove carol" })).toBeVisible();
    const results = await new AxeBuilder({ page: alice }).withTags(WCAG_TAGS).analyze();
    const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(blocking.map((v) => v.id)).toEqual([]);
    // 0000163: the add form opens in a modal dialog, and axe checks the page with it open.
    await alice.getByRole("button", { name: "Add a person" }).click();
    const dialog = alice.getByRole("dialog", { name: "Add a person" });
    await expect(dialog.getByRole("form", { name: "Add a person" })).toBeVisible();
    await expect(dialog.getByLabel("First name")).toBeFocused();
    const withDialog = await new AxeBuilder({ page: alice }).withTags(WCAG_TAGS).analyze();
    const dialogBlocking = withDialog.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(dialogBlocking.map((v) => v.id)).toEqual([]);
    await alice.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(alice.getByRole("button", { name: "Add a person" })).toBeFocused();
  });

  test("REQ-001 AC-3: an Admin gets actions on Members only", async ({ browser }) => {
    const bob = await open(browser, "bob", "/team");
    await expect(row(bob, "carol").getByRole("button", { name: "Edit carol" })).toBeVisible();
    await expect(row(bob, "alice").getByRole("button")).toHaveCount(0);
    // 0000159: a person edits their own name and email, but never removes themselves.
    await expect(row(bob, "bob").getByRole("button")).toHaveCount(1);
    await expect(row(bob, "bob").getByRole("button")).toHaveAccessibleName("Edit bob");
  });

  test("REQ-001 AC-4: a Member sees no Team link and no team page", async ({ browser }) => {
    const carol = await open(browser, "carol", "/team");
    await expect(carol.getByText("Only Owners and Admins manage the team.")).toBeVisible();
    await expect(carol.getByRole("table", { name: "People" })).toHaveCount(0);
    await expect(carol.getByTestId("user-menu").getByRole("link", { name: "Team" })).toHaveCount(0);
  });
});
