import { expect, type Page } from "@playwright/test";
import { TEST_PASSWORD_SUFFIX } from "./tokens";

export const TEST_USERS = ["alice", "bob", "carol"] as const;
export type TestUser = (typeof TEST_USERS)[number];

/**
 * Opens a path in the app and signs in on the Keycloak page.
 * A context that already holds a Keycloak session skips the form.
 * Returns once the app shows the user menu for that user.
 */
export async function signIn(page: Page, username: TestUser, path: string): Promise<void> {
  await page.goto(path);
  const menu = page.getByTestId("user-menu");
  const form = page.locator("#username");
  await expect(menu.or(form)).toBeVisible({ timeout: 30_000 });
  if (await form.isVisible()) {
    await form.fill(username);
    await page.locator("#password").fill(`${username}${TEST_PASSWORD_SUFFIX}`);
    await page.locator("#kc-login").click();
  }
  await expect(menu).toContainText(username, { timeout: 30_000 });
}
