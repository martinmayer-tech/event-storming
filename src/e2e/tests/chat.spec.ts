// 0000024 REQ-002: proximity chat between two near browsers, a far browser, and an agent (ADR-0035).
// Chat runs in the proximity service of `docker compose up proximity-server` (ADR-0213).
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { chooseRole, closeShare, openAgentForm } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const SYNC_HTTP = process.env.E2E_SYNC_HTTP ?? "http://127.0.0.1:1234";
const AGENT_SECRET = /^esa_[A-Za-z0-9_-]{43}$/;
/** NFR-001: a message reaches a near browser within this time on a local run. */
const PUSH_TO_BROWSER_MS = 2000;
/** Six Shift+ArrowRight presses of 200 screen pixels each, at zoom 1. */
const FAR_PAN_UNITS = 1200;
/** The WCAG rule sets of 0000011 REQ-005. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

function newCanvasId(): string {
  return `chat-${randomBytes(5).toString("hex")}`;
}

function chatPanel(page: Page) {
  return page.getByRole("region", { name: "Chat" });
}

function chatRows(page: Page) {
  return chatPanel(page).getByRole("log", { name: "Chat messages" }).getByRole("listitem");
}

async function openChat(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Chat", exact: true }).click();
  await expect(chatPanel(page)).toBeVisible();
}

async function share(owner: Page, email: string): Promise<void> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  if ((await panel.getByLabel("Email").count()) === 0) {
    await panel.getByRole("button", { name: "Share" }).click();
  }
  await panel.getByLabel("Email").fill(email);
  await chooseRole(panel, "editor");
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(email);
}

async function issueAgentToken(owner: Page, name: string): Promise<string> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  if ((await panel.getByRole("region", { name: "Agents" }).count()) === 0) {
    await panel.getByRole("button", { name: "Share" }).click();
  }
  const agents = panel.getByRole("region", { name: "Agents" });
  await openAgentForm(agents);
  await agents.getByLabel("Agent token name").fill(name);
  await agents.getByLabel("Token permission").selectOption("editor");
  await agents.getByRole("button", { name: "Add agent" }).click();
  const field = agents.getByLabel("New agent token");
  await expect(field).toHaveValue(AGENT_SECRET);
  const secret = await field.inputValue();
  await agents.getByRole("button", { name: "Done" }).click();
  // The share dialog is modal, so it closes before the spec goes back to the board.
  await closeShare(owner);
  return secret;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

test.describe("0000024 proximity chat in the browser", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: "Add sticky" })).toBeVisible();
    // Reset view turns on once the canvas scene runs. Before that, the Canvas view drops pan keys (ADR-0067).
    await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
    return page;
  }

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("REQ-002: near browsers and an agent chat, and a far browser sees nothing", async ({ browser, request }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "bob@example.test");
    await share(alice, "carol@example.test");
    const secret = await issueAgentToken(alice, "Helper");
    const bob = await open(browser, "bob", canvasId);
    const carol = await open(browser, "carol", canvasId);

    // Carol pans 1,200 screen pixels at zoom 1, so her view centre lies 1,200 canvas units away.
    const region = carol.getByRole("region", { name: "Canvas view" });
    await region.focus();
    for (let i = 0; i < 6; i += 1) await carol.keyboard.press("Shift+ArrowRight");

    for (const page of [alice, bob, carol]) await openChat(page);
    // AC-1: an empty canvas shows the empty log and the note.
    await expect(chatPanel(alice).getByText("No messages nearby")).toBeVisible();
    await expect(chatPanel(alice).getByText(/Chat carries your messages to everyone on this board/)).toBeVisible();
    expect(await blockingViolations(alice)).toEqual([]);

    // AC-3: Alice sends by keyboard. Bob sees it. Carol does not.
    const box = chatPanel(alice).getByLabel("Message", { exact: true });
    await box.fill("Is this the payment flow?");
    await box.press("Enter");
    await expect(box).toHaveValue("");
    await expect(chatRows(alice)).toHaveCount(1);
    await expect(chatRows(bob)).toHaveCount(1, { timeout: PUSH_TO_BROWSER_MS });
    await expect(chatRows(bob).first()).toContainText("alice");
    await expect(chatRows(bob).first()).toContainText("Is this the payment flow?");

    // AC-2: an agent message near Alice and Bob shows with the Agent label.
    const sent = await request.post(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/chat`, {
      headers: { Authorization: `Bearer ${secret}` },
      data: { text: "Yes, from checkout to receipt.", x: 600, y: 300 },
    });
    expect(sent.status()).toBe(201);
    await expect(chatRows(bob)).toHaveCount(2, { timeout: PUSH_TO_BROWSER_MS });
    const agentRow = chatRows(alice).last();
    await expect(agentRow).toContainText("Helper");
    await expect(agentRow.getByText("Agent", { exact: true })).toBeVisible();

    // The far browser shows neither message.
    await expect(chatRows(carol)).toHaveCount(0);
    await expect(chatPanel(carol).getByText("No messages nearby")).toBeVisible();

    // Carol's own message still shows for her, and stays away from Alice.
    const carolBox = chatPanel(carol).getByLabel("Message", { exact: true });
    await carolBox.fill("Anyone over here?");
    await chatPanel(carol).getByRole("button", { name: "Send" }).click();
    await expect(chatRows(carol)).toHaveCount(1);
    await expect(chatRows(alice)).toHaveCount(2);

    // AC-1 of 0000051: every pan landed, so Carol's point lies 1,200 units right of Alice's.
    const listed = await request.get(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/chat`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    expect(listed.status()).toBe(200);
    const { messages } = (await listed.json()) as { messages: { text: string; x: number; y: number }[] };
    const pointX = (text: string) => messages.find((message) => message.text === text)?.x ?? Number.NaN;
    expect(pointX("Anyone over here?") - pointX("Is this the payment flow?")).toBeCloseTo(FAR_PAN_UNITS);

    expect(await blockingViolations(bob)).toEqual([]);
  });
});
