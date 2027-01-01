import { randomBytes } from "node:crypto";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { chooseRole } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

/** The Mailpit that takes the mail of Keycloak and the sync server (ADR-0172, ADR-0175). */
const MAILPIT = process.env.TEST_MAILPIT_URL ?? "http://127.0.0.1:8025";

interface MailSummary {
  ID: string;
  Subject: string;
}

/** Waits until Mailpit holds a message for the search, and returns the newest. */
async function waitForMail(query: string): Promise<MailSummary> {
  let found: MailSummary | undefined;
  await expect
    .poll(
      async () => {
        const response = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(query)}`);
        const body = (await response.json()) as { messages: MailSummary[] };
        found = body.messages[0];
        return body.messages.length;
      },
      { timeout: 20_000 },
    )
    .toBeGreaterThan(0);
  if (!found) throw new Error(`no mail for ${query}`);
  return found;
}

async function invite(panel: ReturnType<Page["getByRole"]>, email: string): Promise<void> {
  await panel.getByLabel("Invite by email").fill(email);
  await chooseRole(panel, "editor");
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
}

test.describe("0000228 a board invite sends an email", () => {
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

  test("REQ-002 to REQ-004: an Owner invites a new address and a member, and each email reaches Mailpit", async ({ browser }) => {
    const canvasId = `invite-${randomBytes(5).toString("hex")}`;
    const alice = await open(browser, "alice", `/c/${canvasId}`);
    await expect(alice.getByRole("status").filter({ hasText: "Connected" })).toBeVisible();
    const panel = alice.getByRole("region", { name: "Sharing" });
    await panel.getByRole("button", { name: "Share" }).click();

    // An Owner chooses what a new address becomes, guest by default (ADR-0231).
    const choice = panel.getByRole("group", { name: "If they have no account yet" });
    await expect(choice.getByRole("radio", { name: "Board guest" })).toBeChecked();

    const newcomer = `guest.${randomBytes(4).toString("hex")}+e2e@example.test`;
    await invite(panel, newcomer);
    await expect(panel.getByText(`Invitation sent to ${newcomer}.`, { exact: false })).toBeVisible();
    await expect(panel.getByText("They join as a board guest.", { exact: false })).toBeVisible();
    expect((await waitForMail(`to:"${newcomer}"`)).Subject).toBe("Your invitation to EventStorming");
    await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(newcomer);

    // A person with an account gets a link to the board from the sync server.
    await invite(panel, "carol@example.test");
    await expect(panel.getByText("Email sent to carol@example.test with a link to the board.")).toBeVisible();
    const link = await waitForMail(`to:carol@example.test "${canvasId}"`);
    expect(link.Subject).toContain("You are invited to the board");

    // Resend runs the delivery again for a pending invite.
    await panel.getByRole("button", { name: `Resend invite to ${newcomer}` }).click();
    await expect(panel.getByText(`Email sent to ${newcomer} with a link to the board.`)).toBeVisible();
  });
});
