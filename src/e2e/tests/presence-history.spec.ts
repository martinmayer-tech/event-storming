import { randomBytes } from "node:crypto";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { closeShare, openAgentForm } from "../auth/board";
import { signIn } from "../auth/signIn";

const SYNC_HTTP = "http://127.0.0.1:1234";
/** REQ-001 of 0000007: an agent token secret. */
const AGENT_SECRET = /^esa_[A-Za-z0-9_-]{43}$/;
/** REQ-001 and REQ-002: a presence or history push reaches a browser within this time. */
const PUSH_TO_BROWSER_MS = 2000;
const AGENT_NAME = "Summariser";
const STICKY_TEXT = "Order placed";

function newCanvasId(): string {
  return `presence-${randomBytes(5).toString("hex")}`;
}

function stickies(page: Page) {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

function presenceList(page: Page) {
  return page.getByRole("list", { name: "People on this canvas" });
}

function historyPanel(page: Page) {
  return page.getByRole("region", { name: "History" });
}

function historyRows(page: Page) {
  return historyPanel(page).getByRole("list", { name: "History entries" }).getByRole("listitem");
}

/** Issues an editor agent token in the Agents section of the Share panel and returns its secret. */
async function issueAgentToken(owner: Page, name: string): Promise<string> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  await panel.getByRole("button", { name: "Share" }).click();
  const agents = panel.getByRole("region", { name: "Agents" });
  await openAgentForm(agents);
  await agents.getByLabel("Agent token name").fill(name);
  await agents.getByLabel("Token permission").selectOption("editor");
  await agents.getByRole("button", { name: "Add agent" }).click();
  const field = agents.getByLabel("New agent token");
  await expect(field).toHaveValue(AGENT_SECRET);
  const secret = await field.inputValue();
  await agents.getByRole("button", { name: "Done" }).click();
  await expect(field).toHaveCount(0);
  await closeShare(owner);
  return secret;
}

test.describe("0000009 presence and history in the browser", () => {
  let context: BrowserContext | undefined;

  test.afterEach(async () => {
    await context?.close();
    context = undefined;
  });

  test("REQ-002 AC-1 and AC-3: a person sees an agent in presence and history", async ({ browser, request }) => {
    const canvasId = newCanvasId();
    context = await browser.newContext();
    const owner = await context.newPage();
    await signIn(owner, "alice", `/c/${canvasId}`);
    await expect(owner.getByRole("status")).toHaveText("Connected");
    // Connected shows once the socket opens. The access arrives with the server's answer after that.
    await expect(owner.getByRole("button", { name: "Add sticky" })).toBeVisible();
    await expect(stickies(owner)).toHaveCount(0);

    // REQ-001: the person's own verified name shows, with no Agent badge.
    const person = presenceList(owner).getByRole("listitem").filter({ hasText: "alice" });
    await expect(person).toHaveCount(1);
    await expect(person.getByText("Agent", { exact: true })).toHaveCount(0);

    // AC-1: a fresh canvas has no history.
    const history = owner.getByRole("button", { name: "History", exact: true });
    await history.click();
    await expect(history).toHaveAttribute("aria-expanded", "true");
    await expect(historyPanel(owner).getByText("No changes yet")).toBeVisible();
    await expect(historyRows(owner)).toHaveCount(0);
    await expect(historyPanel(owner).getByRole("button", { name: "Load older" })).toHaveCount(0);

    const secret = await issueAgentToken(owner, AGENT_NAME);

    // AC-3: the agent adds a sticky through the REST API.
    const created = await request.post(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/stickies`, {
      headers: { Authorization: `Bearer ${secret}` },
      data: { text: STICKY_TEXT, x: 120, y: 80 },
    });
    expect(created.status()).toBe(201);
    await expect(stickies(owner)).toHaveText([`Domain event: ${STICKY_TEXT}`]);

    // The presence list shows the agent with a text badge, after the person.
    const agent = presenceList(owner).getByRole("listitem").filter({ hasText: AGENT_NAME });
    await expect(agent).toHaveCount(1, { timeout: PUSH_TO_BROWSER_MS });
    await expect(agent.getByText("Agent", { exact: true })).toBeVisible();
    await expect(presenceList(owner).getByRole("listitem")).toHaveCount(2);
    await expect(presenceList(owner).getByRole("listitem").last()).toContainText(AGENT_NAME);

    // The open panel takes the pushed entry at the top, with no reload.
    const top = historyRows(owner).first();
    await expect(top.locator(".history-actor")).toHaveText(AGENT_NAME, { timeout: PUSH_TO_BROWSER_MS });
    await expect(top.getByText("Agent", { exact: true })).toBeVisible();
    await expect(top.locator(".history-action")).toHaveText("added");
    await expect(top.locator(".history-excerpt")).toHaveText(STICKY_TEXT);
    await expect(top.locator("time")).toHaveAttribute("title", /^\d{4}-\d{2}-\d{2}T/);
    await expect(historyPanel(owner).getByText("No changes yet")).toHaveCount(0);

    // A fresh read of the route shows the same top row.
    await history.click();
    await expect(historyPanel(owner)).toHaveCount(0);
    await history.click();
    await expect(historyRows(owner)).toHaveCount(1);
    const reread = historyRows(owner).first();
    await expect(reread.locator(".history-actor")).toHaveText(AGENT_NAME);
    await expect(reread.getByText("Agent", { exact: true })).toBeVisible();
    await expect(reread.locator(".history-action")).toHaveText("added");
    await expect(reread.locator(".history-excerpt")).toHaveText(STICKY_TEXT);
  });
});
