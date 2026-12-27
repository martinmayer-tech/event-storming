/** The sharing and voice steps that the voice spec and the rehearsal share. */
import { expect, type Page } from "@playwright/test";
import { chooseRole, closeShare } from "../auth/board";

export function voicePanel(page: Page) {
  return page.getByRole("region", { name: "Voice" });
}

export function talkingWith(page: Page) {
  return voicePanel(page).getByRole("list", { name: "Talking with" });
}

export async function share(owner: Page, email: string): Promise<void> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  if ((await panel.getByLabel("Email").count()) === 0) {
    await panel.getByRole("button", { name: "Share" }).click();
  }
  await panel.getByLabel("Email").fill(email);
  await chooseRole(panel, "editor");
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(email);
  // The share dialog is modal, so it closes before the caller goes back to the board.
  await closeShare(owner);
}

export async function joinVoice(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Voice", exact: true }).click();
  await expect(voicePanel(page)).toBeVisible();
  await voicePanel(page).getByRole("button", { name: "Join voice" }).click();
  await expect(voicePanel(page).getByRole("button", { name: "Leave voice" })).toBeVisible();
}
