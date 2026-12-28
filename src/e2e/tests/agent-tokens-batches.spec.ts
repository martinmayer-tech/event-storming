import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { closeShare, openAgentForm, openStickies } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

/**
 * 0000183 (ADR-0194): an Owner issues a team token on the Agent tokens page. The token creates a
 * board and adds stickies as one batch. The Owner revokes the token.
 * 0000191 REQ-006 (ADR-0197): a batch lands as finished work with no Keep step. A new batch shows a
 * notice that fades with no click, and the History panel undoes a whole batch as one step.
 */

/** The sync server's HTTP base. A local run on other ports sets E2E_SYNC_HTTP. */
const SYNC_HTTP = process.env.E2E_SYNC_HTTP ?? "http://127.0.0.1:1234";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function agentCall(token: string, method: string, path: string, body?: unknown): Promise<Response> {
  return fetch(`${SYNC_HTTP}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function expectNoBlockingAxe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(blocking.map((v) => v.id)).toEqual([]);
}

test.describe("0000183 agent tokens and agent batches", () => {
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

  test("REQ-007: a team token builds a board, the Owner sees a notice, undoes its batch from History, then revokes the token", async ({ browser }) => {
    const name = `Design bot ${Date.now().toString(36)}`;
    const alice = await open(browser, "alice", "/team");
    await alice.getByRole("link", { name: "Agent tokens" }).click();
    await expect(alice).toHaveURL(/\/team\/agent-tokens$/);

    // Issue a team token with the shared wording of the Share panel.
    const form = alice.getByRole("form", { name: "Create a team token" });
    await form.getByLabel("Agent token name").fill(name);
    await expect(form.getByText("The agent appears under this name on the board.")).toBeVisible();
    await form.getByLabel("Token permission").selectOption("editor");
    await form.getByRole("button", { name: "Create team token" }).click();
    const secret = await alice.getByLabel("New team token").inputValue();
    expect(secret).toMatch(/^esa_/);
    await expectNoBlockingAxe(alice);
    await alice.getByRole("button", { name: "Done" }).click();
    await expect(alice.getByLabel("New team token")).toHaveCount(0);

    // The token creates a board and adds a batch on it, as an MCP session would.
    const created = await agentCall(secret, "POST", "/api/v1/canvases", {});
    expect(created.status).toBe(201);
    const { canvasId } = (await created.json()) as { canvasId: string };
    const batch = await agentCall(secret, "POST", `/api/v1/canvases/${canvasId}/sticky-batches`, {
      stickies: [{ text: "Board opened" }, { text: "Sticky added" }, { text: "Who sees it?", kind: "hotspot", event: 1 }],
    });
    expect(batch.status).toBe(201);

    // The table lists the team token with its board.
    await alice.reload();
    const row = alice.getByRole("row").filter({ hasText: name });
    await expect(row).toContainText("Team token");
    await expect(row.getByRole("link")).toHaveAttribute("href", `/c/${canvasId}`);

    // The batch landed as finished work: no review bar and no Keep step.
    await alice.goto(`/c/${canvasId}`);
    await openStickies(alice);
    const list = alice.getByRole("region", { name: "Stickies" });
    await expect(list.getByText("Board opened")).toBeVisible({ timeout: 30_000 });
    await expect(alice.getByRole("region", { name: "Agent changes" })).toHaveCount(0);
    await expect(alice.getByRole("button", { name: /^Keep / })).toHaveCount(0);

    // A batch that arrives while the board is open shows a notice that fades with no click.
    const second = await agentCall(secret, "POST", `/api/v1/canvases/${canvasId}/sticky-batches`, {
      stickies: [{ text: "Notice seen" }],
    });
    expect(second.status).toBe(201);
    // The live region repeats the text out of sight, so the check reads the visible notice alone.
    const notice = alice.locator(".agent-notice");
    await expect(notice).toHaveText(`${name} added 1 sticky`, { timeout: 30_000 });
    await expectNoBlockingAxe(alice);
    await expect(notice).toHaveCount(0, { timeout: 15_000 });

    // The History panel lists each batch and undoes the first one as one step.
    await alice.getByRole("button", { name: "History", exact: true }).click();
    const batches = alice.getByRole("list", { name: "Agent batches" });
    await expect(batches).toContainText(`${name} added 3 stickies`);
    await expect(batches).toContainText(`${name} added 1 sticky`);
    await expectNoBlockingAxe(alice);
    await batches.getByRole("button", { name: `Undo 3 stickies from ${name}` }).click();
    await expect(batches).not.toContainText(`${name} added 3 stickies`);
    await openStickies(alice);
    await expect(list.getByText("Board opened")).toHaveCount(0);
    await expect(list.getByText("Notice seen")).toBeVisible();
    // One undo brings the whole batch back.
    await alice.locator("canvas").first().click({ position: { x: 600, y: 400 } });
    await alice.keyboard.press("ControlOrMeta+z");
    await expect(list.getByText("Board opened")).toBeVisible();

    // The Share panel reads the token wording too.
    await alice.getByRole("region", { name: "Sharing" }).getByRole("button", { name: "Share" }).click();
    const agents = alice.getByRole("region", { name: "Agents" });
    await expect(agents).toBeVisible();
    await openAgentForm(agents);
    await expect(agents.getByLabel("Agent token name")).toBeVisible();
    await expect(agents.getByLabel("Token permission")).toBeVisible();
    await expect(agents.getByText("The agent appears under this name on the board.")).toBeVisible();
    await closeShare(alice);

    // Revoking on the admin page ends the token at once.
    await alice.goto("/team/agent-tokens");
    await alice.getByRole("row").filter({ hasText: name }).getByRole("button", { name: `Revoke ${name}` }).click();
    await alice.getByRole("dialog", { name: `Revoke ${name}?` }).getByRole("button", { name: "Revoke" }).click();
    await expect(alice.getByRole("row").filter({ hasText: name })).toHaveCount(0);
    expect((await agentCall(secret, "GET", `/api/v1/canvases/${canvasId}/stickies`)).status).toBe(401);
  });

  test("REQ-007: a Member sees no Agent tokens link and no token table", async ({ browser }) => {
    const carol = await open(browser, "carol", "/team/agent-tokens");
    await expect(carol.getByText("Only Owners and Admins manage agent tokens.")).toBeVisible();
    await expect(carol.getByRole("table")).toHaveCount(0);
  });
});
