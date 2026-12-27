import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "../auth/signIn";

/** The WCAG rule sets that the other specs scan with. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Opens the app signed out, which leads to the sign-in page of the test realm. */
async function openSignIn(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.locator("#username")).toBeVisible({ timeout: 30_000 });
}

/** Lists every WCAG rule that the page as it stands breaks, with its impact. */
async function violations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => `${violation.id} (${violation.impact})`);
}

test.describe("0000164 the sign-in theme (ADR-0180)", () => {
  test("REQ-001 AC-1 and AC-4: the sign-in page uses the EventStorming theme and never names Keycloak", async ({ page }) => {
    await openSignIn(page);
    const sheets = await page.evaluate(() => [...document.styleSheets].map((sheet) => sheet.href ?? ""));
    expect(sheets.some((href) => href.includes("/login/eventstorming/css/login.css"))).toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
    await expect(page.getByRole("banner")).toContainText("Map how your system works");
    await expect(page.getByLabel("Username or email")).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(page.getByText("No account? Ask a team Owner or Admin to add you.")).toBeVisible();
    const text = await page.evaluate(() => `${document.title}\n${document.body.innerText}`);
    expect(text).not.toMatch(/keycloak/i);
    // The fonts come from the theme on the same host, not from a font service.
    const fonts = await page.evaluate(async () => {
      await document.fonts.ready;
      return [...document.fonts].filter((font) => font.status === "loaded").map((font) => font.family.replace(/"/g, ""));
    });
    expect(fonts).toContain("Space Grotesk");
    expect(await violations(page)).toEqual([]);
  });

  test("REQ-001 AC-2: a wrong password shows one alert, and the fields point to it", async ({ page }) => {
    await openSignIn(page);
    await page.locator("#username").fill("alice");
    await page.locator("#password").fill("not-the-password");
    await page.locator("#kc-login").click();
    const alert = page.getByRole("alert");
    await expect(alert).toHaveText("That username or password doesn’t match. Try again.");
    await expect(page.locator("#password")).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#password")).toHaveAttribute("aria-describedby", "es-message");
    await expect(page.locator("#username")).toHaveAttribute("aria-describedby", "es-message");
    expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/keycloak/i);
    expect(await violations(page)).toEqual([]);
    // The right password still signs in from the themed form.
    await signIn(page, "alice", "/");
  });

  test("REQ-001 AC-3: the password field shows and hides what the person typed", async ({ page }) => {
    await openSignIn(page);
    await page.locator("#password").fill("secret");
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.locator("#password")).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "Hide password" }).click();
    await expect(page.locator("#password")).toHaveAttribute("type", "password");
  });
});
