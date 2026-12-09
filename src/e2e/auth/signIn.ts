import { expect, type Page } from "@playwright/test";
import { TEST_PASSWORD_SUFFIX } from "./tokens";

export const TEST_USERS = ["alice", "bob", "carol"] as const;
export type TestUser = (typeof TEST_USERS)[number];

/**
 * Opens a path in the app and signs in on the Keycloak page.
 * Returns once the app shows the user menu for that user.
 */
export async function signIn(page: Page, username: TestUser, path: string): Promise<void> {
  await page.goto(path);
  await page.locator("#username").fill(username);
  await page.locator("#password").fill(`${username}${TEST_PASSWORD_SUFFIX}`);
  await page.locator("#kc-login").click();
  await expect(page.getByTestId("user-menu")).toContainText(username, { timeout: 30_000 });
}
