import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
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

/** The Keycloak link of a set-up email, from the HTML of the message in Mailpit. */
async function setupLink(mail: MailSummary): Promise<string> {
  const response = await fetch(`${MAILPIT}/api/v1/message/${mail.ID}`);
  const { HTML = "", Text = "" } = (await response.json()) as { HTML?: string; Text?: string };
  const link = `${HTML} ${Text}`.match(/https?:\/\/[^"\s<>]+\/login-actions\/action-token[^"\s<>]+/)?.[0];
  if (!link) throw new Error("no set-up link in the email");
  return link.replace(/&amp;/g, "&");
}

const SETUP_PASSWORD = "Setup-Pass-229!";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The serious and critical axe violations inside the page's main region. */
async function blocking(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).include("main").withTags(WCAG_TAGS).analyze();
  return results.violations.filter((violation) => ["serious", "critical"].includes(violation.impact ?? "")).map((violation) => violation.id);
}

/** Follows the emailed link through the Keycloak pages, then signs in with the address (ADR-0233). */
async function acceptInvite(page: Page, link: string, email: string): Promise<void> {
  await page.goto(link);
  await expect(page.getByRole("heading", { name: "Finish setting up your account" })).toBeVisible();
  await page.getByRole("link", { name: "Continue" }).click();
  // The password page comes first, and no Keycloak profile page follows it.
  await page.locator("#password-new").fill(SETUP_PASSWORD);
  await page.locator("#password-confirm").fill(SETUP_PASSWORD);
  await page.locator("#kc-passwd-update-form input[name=login]").click();
  await expect(page.getByText("Your account is ready.", { exact: false })).toBeVisible();
  await page.goto("/");
  await page.locator("#username").fill(email);
  await page.locator("#password").fill(SETUP_PASSWORD);
  await page.locator("#kc-login").click();
  await expect(page.getByRole("heading", { name: "Finish setting up your account" })).toBeVisible({ timeout: 30_000 });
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

    // Resend runs the delivery again for a pending invite. The panel drops a press while its list reloads,
    // so the press waits for the list to name carol.
    await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText("carol@example.test");
    await panel.getByRole("button", { name: `Resend invite to ${newcomer}` }).click();
    await expect(panel.getByText(`Email sent to ${newcomer} with a link to the board.`)).toBeVisible();
  });
});

test.describe("0000229 an invited person picks a username", () => {
  const contexts: BrowserContext[] = [];

  async function fresh(browser: Browser): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    return context.newPage();
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  /** Alice invites a new address to a new board, and returns the board and the emailed link. */
  async function invited(browser: Browser, email: string): Promise<{ canvasId: string; link: string }> {
    const canvasId = `setup-${randomBytes(5).toString("hex")}`;
    const alice = await fresh(browser);
    await signIn(alice, "alice", `/c/${canvasId}`);
    await expect(alice.getByRole("status").filter({ hasText: "Connected" })).toBeVisible();
    const panel = alice.getByRole("region", { name: "Sharing" });
    await panel.getByRole("button", { name: "Share" }).click();
    await invite(panel, email);
    await expect(panel.getByText(`Invitation sent to ${email}.`, { exact: false })).toBeVisible();
    return { canvasId, link: await setupLink(await waitForMail(`to:"${email}" subject:"Your invitation"`)) };
  }

  test("REQ-001 and REQ-002: the emailed link leads to a set-up page with the invited address and a checked username", async ({ browser }) => {
    const tag = randomBytes(4).toString("hex");
    const email = `new.${tag}+e2e@example.test`;
    const { canvasId, link } = await invited(browser, email);
    const page = await fresh(browser);
    await acceptInvite(page, link, email);

    // The address is always there, because the page reads it from the account (ADR-0233).
    await expect(page.getByLabel("Email")).toHaveValue(email);
    const username = page.getByLabel("Username");
    const status = page.locator("#setup-username-status");
    const finish = page.getByRole("button", { name: "Finish set-up" });

    await username.fill("alice");
    await expect(status).toHaveText("Taken. Choose another name.");
    await expect(finish).toBeDisabled();
    // REQ-002 AC-3: the cross carries text, and axe finds nothing.
    expect(await blocking(page)).toEqual([]);
    await username.fill("Al");
    await expect(status).toContainText("Use 3 to 64");
    await expect(finish).toBeDisabled();
    const chosen = `new-${tag}`;
    await username.fill(chosen);
    await expect(status).toHaveText("Available");
    await page.getByLabel("First name").fill("New");
    await page.getByLabel("Last name").fill("Person");
    await expect(finish).toBeEnabled();

    expect(await blocking(page)).toEqual([]);

    await finish.click();
    await expect(page.getByTestId("user-menu")).toContainText(chosen, { timeout: 30_000 });
    // The invite to the address became a membership, so the board opens.
    await page.goto(`/c/${canvasId}`);
    await expect(page.getByRole("status").filter({ hasText: "Connected" })).toBeVisible({ timeout: 30_000 });
  });

  test("REQ-003: a changed address gets its own link, and sign-in waits for it", async ({ browser }) => {
    const tag = randomBytes(4).toString("hex");
    const email = `old.${tag}+e2e@example.test`;
    const { link } = await invited(browser, email);
    const page = await fresh(browser);
    await acceptInvite(page, link, email);

    // An address that another account holds says only that it is not available.
    await page.getByLabel("Email").fill("carol@example.test");
    await page.getByLabel("Username").fill(`moved-${tag}`);
    await page.getByLabel("First name").fill("Moved");
    await page.getByLabel("Last name").fill("Person");
    await expect(page.locator("#setup-username-status")).toHaveText("Available");
    await page.getByRole("button", { name: "Finish set-up" }).click();
    await expect(page.getByText("This address is not available.")).toBeVisible();

    const moved = `moved.${tag}+e2e@example.test`;
    await page.getByLabel("Email").fill(moved);
    await page.getByRole("button", { name: "Finish set-up" }).click();
    await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
    await expect(page.getByText(moved, { exact: false })).toBeVisible();
    await waitForMail(`to:"${moved}"`);

    // Keycloak holds the sign-in on its confirm page until the new link is used.
    await page.getByRole("button", { name: "Sign in to get a new link" }).click();
    await page.waitForURL(/\/realms\/eventstorming\//);
    await page.goto("/");
    await page.locator("#username").fill(moved);
    await page.locator("#password").fill(SETUP_PASSWORD);
    await page.locator("#kc-login").click();
    await expect(page.getByText("Confirm your email address")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("user-menu")).toHaveCount(0);
  });
});
