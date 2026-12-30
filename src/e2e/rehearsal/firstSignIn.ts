/** The first sign-in of a new person on a rehearsed server, which both rehearsals share. */
import { randomBytes } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import type { TestUser } from "../auth/signIn";

/** Runs one script of deploy/server and returns what it printed. */
export type ServerScript = (name: string, ...args: string[]) => string;

/** Adds a person with the script of the server, and signs in for the first time with the printed password. */
export async function firstSignIn(page: Page, user: TestUser, url: string, script: ServerScript): Promise<void> {
  const password = script("add-user.sh", user, `${user}@example.test`, user, "Test").match(/first sign-in: (\w+)/)?.[1];
  expect(password).toBeTruthy();
  await page.goto(url);
  await page.locator("#username").fill(user);
  await page.locator("#password").fill(password!);
  await page.locator("#kc-login").click();
  // Keycloak asks for a new password before it lets the person in.
  const chosen = randomBytes(12).toString("hex");
  await page.locator("#password-new").fill(chosen);
  await page.locator("#password-confirm").fill(chosen);
  await page.locator("[type=submit]").click();
  await expect(page.getByTestId("user-menu")).toContainText(user, { timeout: 30_000 });
}
