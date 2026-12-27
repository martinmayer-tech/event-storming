import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Steps on the board page that many specs share (ADR-0183). The board keeps its text view in the
 * Stickies side panel, its canvas file and Sign out in the user menu, and its phase as radios.
 */

/** Where the board puts the canvas origin on the screen when it opens, clear of the rail and the top bar. */
export const HOME_OFFSET = { x: 112, y: 80 } as const;

/** The Stickies toggle of the panel dock. Its exact name keeps it apart from the Stickies list and region. */
export function stickiesToggle(page: Page): Locator {
  return page.getByRole("button", { name: "Stickies", exact: true });
}

/** Opens the Stickies side panel, which holds the add form and the sticky list. It does nothing if the panel is open. */
export async function openStickies(page: Page): Promise<void> {
  const toggle = stickiesToggle(page);
  await expect(toggle).toBeVisible({ timeout: 30_000 });
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
  await expect(page.getByRole("region", { name: "Stickies" })).toBeVisible();
}

/**
 * Opens the Stickies panel if the page offers it. A refused board offers none. The board can refuse a
 * moment after it renders, so a toggle that goes away mid-click is no failure.
 */
export async function openStickiesIfOffered(page: Page): Promise<void> {
  const toggle = stickiesToggle(page);
  if (!(await toggle.isVisible())) return;
  // A refusal can take the toggle away after the check above, so the read gives up instead of waiting.
  const expanded = await toggle.getAttribute("aria-expanded", { timeout: 5_000 }).catch(() => null);
  if (expanded === null || expanded === "true") return;
  await toggle.click({ timeout: 5_000 }).catch(() => undefined);
}

/** Opens the user menu of the board and returns it. It does nothing if the menu is open. */
export async function openMenu(page: Page): Promise<Locator> {
  const menu = page.getByTestId("user-menu");
  const trigger = menu.getByRole("button", { name: /^Your menu/ });
  if ((await trigger.getAttribute("aria-expanded")) !== "true") await trigger.click();
  return menu;
}

/** One phase radio of the top bar's phase switch. */
export function phaseRadio(page: Page, label: string): Locator {
  return page.getByRole("group", { name: "Phase" }).getByRole("radio", { name: label, exact: true });
}

/** Switches the board to a phase by its label, such as "Software Design". */
export async function pickPhase(page: Page, label: string): Promise<void> {
  await phaseRadio(page, label).check();
}

/** Picks the role of an invite in the share dialog. */
export async function chooseRole(scope: Locator, role: "editor" | "viewer"): Promise<void> {
  await scope.getByRole("radio", { name: role === "editor" ? "Editor" : "Viewer", exact: true }).check();
}

/** Opens the agent form in the AI agents part of the share dialog, unless it is open. */
export async function openAgentForm(agents: Locator): Promise<void> {
  if ((await agents.getByLabel("Agent name").count()) === 0) {
    await agents.getByRole("button", { name: "Add an AI agent" }).click();
  }
}

/** Closes the share dialog, whose scrim covers the board while it is open. */
export async function closeShare(page: Page): Promise<void> {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Close", exact: true }).click();
  await expect(dialog).toHaveCount(0);
}
