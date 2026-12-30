// 0000207: the full path through the proximity service (ADR-0213). Two people hear each other and chat,
// an agent posts through the REST route, and a person removed from the board loses voice and chat.
// It runs against the proximity service of `docker compose up proximity-server`, as CI starts it.
// The Chromium project runs with fake media devices, so each browser sends a test tone (ADR-0137).
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { closeShare, openAgentForm } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";
import { joinVoice, share, talkingWith, voicePanel } from "../voice/panel";

const SYNC_HTTP = process.env.E2E_SYNC_HTTP ?? "http://127.0.0.1:1234";
const AGENT_SECRET = /^esa_[A-Za-z0-9_-]{43}$/;
/** The near browsers list each other within this time. */
const LINK_WITHIN_MS = 10_000;
/** A message reaches a near browser within this time. */
const PUSH_TO_BROWSER_MS = 5000;
/** The removal reaches the removed page and the service within this time. */
const REMOVAL_WITHIN_MS = 10_000;
const NO_ACCESS = "You do not have access to this canvas. Ask its owner to share it with you.";
/** The WCAG rule sets of 0000011 REQ-005. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

function newCanvasId(): string {
  return `proximity-${randomBytes(5).toString("hex")}`;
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

async function sendChat(page: Page, text: string): Promise<void> {
  const box = chatPanel(page).getByLabel("Message", { exact: true });
  await box.fill(text);
  await box.press("Enter");
  await expect(box).toHaveValue("");
}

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
  await closeShare(owner);
  return secret;
}

async function removeMember(owner: Page, email: string): Promise<void> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  // A fresh open of the dialog reads the access list again.
  await panel.getByRole("button", { name: "Share" }).click();
  const members = panel.getByRole("list", { name: "Members" });
  await expect(members).toContainText(email);
  await members.getByRole("button", { name: `Remove ${email}` }).click();
  await expect(members).not.toContainText(email);
  await closeShare(owner);
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

test.describe("0000207 voice and chat through the proximity service", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext({ permissions: ["microphone"] });
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: "Add sticky" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
    return page;
  }

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("two people talk and chat, an agent posts, and a removed person loses both", async ({ browser, browserName, request }) => {
    // Only Chromium offers a fake microphone that sends a test tone (ADR-0137).
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "bob@example.test");
    const secret = await issueAgentToken(alice, "Helper");
    const bob = await open(browser, "bob", canvasId);

    // Voice: both join and hear each other.
    for (const page of [alice, bob]) await joinVoice(page);
    await expect(talkingWith(alice).getByRole("listitem")).toHaveText(["bob"], { timeout: LINK_WITHIN_MS });
    await expect(talkingWith(bob).getByRole("listitem")).toHaveText(["alice"], { timeout: LINK_WITHIN_MS });
    // The Voice panel closes, so the Chat panel has the side to itself.
    for (const page of [alice, bob]) await page.getByRole("button", { name: "Voice", exact: true }).click();

    // Chat: Alice sends, and Bob reads it.
    for (const page of [alice, bob]) await openChat(page);
    await sendChat(alice, "Shall we walk the checkout flow?");
    await expect(chatRows(bob)).toHaveCount(1, { timeout: PUSH_TO_BROWSER_MS });
    await expect(chatRows(bob).first()).toContainText("alice");
    await expect(chatRows(bob).first()).toContainText("Shall we walk the checkout flow?");

    // The agent posts through the REST route, and both people see it with the Agent label.
    const sent = await request.post(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/chat`, {
      headers: { Authorization: `Bearer ${secret}` },
      data: { text: "Start at the basket.", x: 600, y: 300 },
    });
    expect(sent.status()).toBe(201);
    for (const page of [alice, bob]) {
      await expect(chatRows(page)).toHaveCount(2, { timeout: PUSH_TO_BROWSER_MS });
      await expect(chatRows(page).last()).toContainText("Helper");
      await expect(chatRows(page).last().getByText("Agent", { exact: true })).toBeVisible();
    }
    expect(await blockingViolations(alice)).toEqual([]);

    // Alice removes Bob. His page loses the board, the Voice panel, and the Chat panel.
    await removeMember(alice, "bob@example.test");
    await expect(bob.getByRole("alert")).toHaveText(NO_ACCESS, { timeout: REMOVAL_WITHIN_MS });
    await expect(bob.getByRole("button", { name: "Voice", exact: true })).toHaveCount(0);
    await expect(chatPanel(bob)).toHaveCount(0);
    await expect(voicePanel(bob)).toHaveCount(0);

    // The service dropped Bob from the space, so Alice hears nobody.
    await alice.getByRole("button", { name: "Voice", exact: true }).click();
    await expect(voicePanel(alice).getByText("Nobody nearby in voice")).toBeVisible({ timeout: REMOVAL_WITHIN_MS });
    await expect(talkingWith(alice).getByRole("listitem")).toHaveCount(0);

    // Chat goes on for those who stay. The agent reads all three messages.
    await alice.getByRole("button", { name: "Voice", exact: true }).click();
    if (!(await chatPanel(alice).isVisible())) await openChat(alice);
    await sendChat(alice, "Bob left, so I carry on.");
    await expect(chatRows(alice)).toHaveCount(3, { timeout: PUSH_TO_BROWSER_MS });
    const listed = await request.get(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/chat`, {
      headers: { Authorization: `Bearer ${secret}` },
    });
    expect(listed.status()).toBe(200);
    const { messages } = (await listed.json()) as { messages: { text: string }[] };
    expect(messages.map((message) => message.text)).toEqual([
      "Shall we walk the checkout flow?",
      "Start at the basket.",
      "Bob left, so I carry on.",
    ]);
  });
});
