import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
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

test.describe("0000166 Your account (ADR-0182)", () => {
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

  test("REQ-001 and REQ-004: a Member opens Your account from the menu and sees their details", async ({ browser }) => {
    const carol = await open(browser, "carol", "/");
    await carol.getByTestId("user-menu").getByRole("link", { name: "Your account" }).click();
    await expect(carol).toHaveURL(/\/account$/);
    await expect(carol.getByRole("heading", { level: 1, name: "Your account" })).toBeVisible();
    await expect(carol.getByLabel("First name")).toHaveValue("Carol");
    await expect(carol.getByLabel("Email")).toHaveValue("carol@example.test");
    const profile = carol.getByRole("form", { name: "Profile" });
    await expect(profile.getByText("Username").locator("xpath=following-sibling::dd")).toHaveText("carol");
    await expect(profile.getByText("Team role").locator("xpath=following-sibling::dd")).toHaveText("Member");
    await expect(carol.getByRole("combobox")).toHaveCount(0);
    expect(await blockingViolations(carol)).toEqual([]);
  });

  test("REQ-002: a person renames themselves, and a new email waits for its link", async ({ browser }) => {
    const carol = await open(browser, "carol", "/account");
    const lastName = carol.getByLabel("Last name");
    await expect(lastName).toHaveValue(/.+/);
    const before = await lastName.inputValue();
    const renamed = `Test ${randomBytes(3).toString("hex")}`;
    await lastName.fill(renamed);
    await carol.getByRole("button", { name: "Save changes" }).click();
    await expect(carol.getByText("Saved.", { exact: true })).toBeVisible();
    await carol.reload();
    await expect(carol.getByLabel("Last name")).toHaveValue(renamed);
    await carol.getByLabel("Last name").fill(before);
    await carol.getByRole("button", { name: "Save changes" }).click();
    await expect(carol.getByText("Saved.", { exact: true })).toBeVisible();

    // A bad address stays on the page with its error by the field.
    await carol.getByLabel("Email").fill("not-an-email");
    await carol.getByRole("button", { name: "Save changes" }).click();
    await expect(carol.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");

    const next = `carol-${randomBytes(4).toString("hex")}@example.test`;
    await carol.getByLabel("Email").fill(next);
    await carol.getByRole("button", { name: "Save changes" }).click();
    const waiting = carol.getByRole("status").filter({ hasText: "You asked to change your email to" });
    await expect(waiting).toContainText(next);
    await expect(waiting).toContainText("Until then, you sign in with your current email.");
    // The address stays the same until the link is opened, after a reload too.
    await carol.reload();
    await expect(carol.getByLabel("Email")).toHaveValue("carol@example.test");
    await expect(carol.getByRole("status").filter({ hasText: next })).toBeVisible();
    expect(await blockingViolations(carol)).toEqual([]);
  });

  test("REQ-003: Change password opens the sign-in service's page, and Cancel comes back", async ({ browser }) => {
    const bob = await open(browser, "bob", "/account");
    await expect(bob.getByLabel("First name")).toHaveValue("Bob");
    await bob.getByRole("button", { name: "Change password" }).click();
    await expect(bob.getByRole("heading", { name: "Set your password" })).toBeVisible({ timeout: 30_000 });
    expect(bob.url()).toContain("/realms/eventstorming/");
    await bob.getByRole("button", { name: "Cancel" }).click();
    await expect(bob).toHaveURL(/\/account$/, { timeout: 30_000 });
    await expect(bob.getByText("You kept your current password.")).toBeVisible();
    await expect(bob.getByTestId("user-menu")).toContainText("bob");
  });

  test("REQ-004 AC-2: a used or unknown confirm link says so, signed out", async ({ browser }) => {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await page.goto(`/account/confirm-email?token=${"a".repeat(43)}`);
    await expect(page.getByRole("heading", { level: 1, name: "Confirm your email" })).toBeVisible();
    await expect(page.getByRole("alert")).toHaveText("This link has expired or was already used.");
    await expect(page.getByRole("link", { name: "Go to your account" })).toHaveAttribute("href", "/account");
    expect(await blockingViolations(page)).toEqual([]);
  });
});
