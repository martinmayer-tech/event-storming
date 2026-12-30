// 0000214: direct and group chat and voice (ADR-0216). The owner makes a group in Share, its members chat
// in private, and they talk in the group's own side space of the proximity service with an explicit switch.
// A person who leaves the group, or the board, leaves its voice. It runs against the proximity service of
// `docker compose up proximity-server`, as CI starts it. Chromium sends a test tone as the microphone (ADR-0137).
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { closeShare } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";
import { createTokenSource } from "../auth/tokens";
import { share, talkingWith, voicePanel } from "../voice/panel";

const SYNC_HTTP = process.env.E2E_SYNC_HTTP ?? "http://127.0.0.1:1234";
/** Screenshots for the review land here when the variable is set. */
const SHOT_DIR = process.env.E2E_SHOT_DIR;
const GROUP = "Facilitators";
/** People in one voice list each other within this time. */
const LINK_WITHIN_MS = 15_000;
/** A pushed message reaches a member's page within this time. */
const PUSH_WITHIN_MS = 5000;
/** A removal reaches the page and the service within this time. */
const REMOVAL_WITHIN_MS = 15_000;
const NO_ACCESS = "You do not have access to this canvas. Ask its owner to share it with you.";
const TOO_MANY_TABS = "You have too many tabs open. Close one, then try again.";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

function newCanvasId(): string {
  return `talk-${randomBytes(5).toString("hex")}`;
}

function chatPanel(page: Page) {
  return page.getByRole("region", { name: "Chat" });
}

function sharePanel(page: Page) {
  return page.getByRole("region", { name: "Sharing" });
}

function groupsSection(page: Page) {
  return sharePanel(page).getByRole("region", { name: "Groups" });
}

async function shot(page: Page, name: string): Promise<void> {
  if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/goal20-0214-${name}.png` });
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}): ${violation.nodes.map((node) => node.html).join(" | ")}`);
}

async function openChat(page: Page): Promise<void> {
  if (await chatPanel(page).isVisible()) return;
  await page.getByRole("button", { name: /^Chat\b/ }).click();
  await expect(chatPanel(page)).toBeVisible();
}

async function chatView(page: Page, view: "Nearby" | "People" | "Groups"): Promise<void> {
  await openChat(page);
  await chatPanel(page).getByRole("group", { name: "Chat with" }).getByRole("button", { name: new RegExp(`^${view}\\b`) }).click();
}

async function openVoice(page: Page): Promise<void> {
  if (await voicePanel(page).isVisible()) return;
  await page.getByRole("button", { name: "Voice", exact: true }).click();
  await expect(voicePanel(page)).toBeVisible();
}

async function closeVoice(page: Page): Promise<void> {
  if (await voicePanel(page).isVisible()) await page.getByRole("button", { name: "Voice", exact: true }).click();
}

/** Picks where to talk in the Voice panel and presses its join or switch button. */
async function talkIn(page: Page, where: string): Promise<void> {
  await openVoice(page);
  const panel = voicePanel(page);
  const choice = panel.getByRole("group", { name: "Talk with" });
  await expect(choice).toBeVisible({ timeout: PUSH_WITHIN_MS });
  await choice.getByLabel(where === "nearby" ? "People nearby on the board" : where, { exact: true }).check();
  const name = where === "nearby" ? "people nearby" : where;
  await panel.getByRole("button", { name: new RegExp(`^(Join voice|Switch voice to ${name}|Join voice with ${name})$`) }).click();
}

async function openShare(page: Page): Promise<void> {
  await sharePanel(page).getByRole("button", { name: "Share" }).click();
  await expect(groupsSection(page)).toBeVisible();
}

/** The owner sets the members of a group in Share, making the group if it is missing. */
async function setGroup(owner: Page, members: string[], screenshot?: string): Promise<void> {
  await openShare(owner);
  const groups = groupsSection(owner);
  // The section fetches its groups after the panel opens. Until they arrive, the group looks missing,
  // and a second New group with the same name fails as taken (0000215).
  await expect(groups.getByRole("list", { name: "Groups of this board" }).or(groups.getByText("This board has no group yet."))).toBeVisible();
  const existing = groups.getByRole("button", { name: `Edit group ${GROUP}` });
  if ((await existing.count()) > 0) await existing.click();
  else {
    await groups.getByRole("button", { name: "New group" }).click();
    await groups.getByLabel("Group name").fill(GROUP);
  }
  const boxes = groups.getByRole("group", { name: "Members" }).getByRole("checkbox");
  await expect(boxes.first()).toBeVisible();
  for (const box of await boxes.all()) {
    const label = (await box.evaluate((input) => input.parentElement?.textContent ?? "")).replace(" (you)", "");
    await box.setChecked(members.includes(label));
  }
  if (screenshot) await shot(owner, screenshot);
  await groups.getByRole("button", { name: /^(Make|Save) group$/ }).click();
  // The form closes only once the server has saved the group. A refused save keeps it open with an alert.
  await expect(groups.getByRole("form")).toHaveCount(0);
  await expect(groups.getByRole("alert")).toHaveCount(0);
  await expect(groups.getByRole("list", { name: "Groups of this board" })).toContainText(GROUP);
  await closeShare(owner);
}

async function removeMember(owner: Page, email: string): Promise<void> {
  await sharePanel(owner).getByRole("button", { name: "Share" }).click();
  const members = sharePanel(owner).getByRole("list", { name: "Members" });
  await expect(members).toContainText(email);
  await members.getByRole("button", { name: `Remove ${email}` }).click();
  await expect(members).not.toContainText(email);
  await closeShare(owner);
}

async function api(user: TestUser, method: string, path: string, canvasId: string): Promise<{ status: number; body: unknown }> {
  const token = await createTokenSource(user)();
  const response = await fetch(`${SYNC_HTTP}/api/v1/canvases/${canvasId}${path}`, { method, headers: { Authorization: `Bearer ${token}` } });
  const text = await response.text();
  return { status: response.status, body: text === "" ? null : (JSON.parse(text) as unknown) };
}

test.describe("0000214 direct and group chat and voice", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext({ permissions: ["microphone"], viewport: { width: 1440, height: 900 } });
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status").first()).toHaveText("Connected");
    await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
    return page;
  }

  test.afterEach(async () => {
    while (contexts.length > 0) await contexts.pop()?.close();
  });

  test("a group chats in private, switches voice on purpose, and loses voice with the group or the board", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(240_000);
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "bob@example.test");
    await share(alice, "carol@example.test");
    const bob = await open(browser, "bob", canvasId);
    const carol = await open(browser, "carol", canvasId);

    // The owner makes the group with herself and Bob. Carol stays outside it.
    await setGroup(alice, ["alice", "bob"], "group-management");
    await openShare(alice);
    expect(await blockingViolations(alice)).toEqual([]);
    await closeShare(alice);
    const listed = await api("alice", "GET", "/groups", canvasId);
    const groupId = (listed.body as { groups: { id: string; name: string }[] }).groups.find((group) => group.name === GROUP)?.id ?? "";
    expect(groupId).not.toBe("");

    // Alice posts in the group, and Bob reads it. Carol sees no group and can't reach it.
    await chatView(alice, "Groups");
    await chatPanel(alice).getByRole("list", { name: "Groups" }).getByRole("button", { name: new RegExp(GROUP) }).click();
    const aliceBox = chatPanel(alice).getByLabel(`Message to ${GROUP}`);
    await aliceBox.fill("Shall we split the timeline between us?");
    await aliceBox.press("Enter");
    await expect(aliceBox).toHaveValue("");
    await expect(bob.getByRole("button", { name: /^Chat\s*1\s*unread message$/ })).toBeVisible({ timeout: PUSH_WITHIN_MS });
    await chatView(bob, "Groups");
    await shot(bob, "chat-groups");
    await chatPanel(bob).getByRole("list", { name: "Groups" }).getByRole("button", { name: new RegExp(GROUP) }).click();
    await expect(chatPanel(bob).getByRole("log", { name: `Messages with ${GROUP}` })).toContainText("Shall we split the timeline between us?");
    await expect(chatPanel(bob)).toContainText("Only the members of this group read it: you and alice.");
    await shot(bob, "group-thread");
    expect(await blockingViolations(bob)).toEqual([]);
    await chatView(carol, "Groups");
    await expect(chatPanel(carol)).toContainText("You're in no group on this board.");
    for (const path of [`/conversations/${groupId}/messages`, `/conversations/${groupId}`]) {
      expect((await api("carol", "GET", path, canvasId)).status).toBe(404);
    }
    // The ticket into the group's side space refuses an outsider.
    expect((await api("carol", "POST", `/conversations/${groupId}/ticket`, canvasId)).status).toBe(404);

    // Carol messages Alice directly, and Alice reads it under People.
    await chatView(carol, "People");
    await chatPanel(carol).getByLabel("Message someone on this board").selectOption({ label: "alice" });
    await chatPanel(carol).getByRole("button", { name: "Open", exact: true }).click();
    const carolBox = chatPanel(carol).getByLabel("Message to alice");
    await carolBox.fill("Can I join the facilitators?");
    await carolBox.press("Enter");
    await expect(carolBox).toHaveValue("");
    await chatView(alice, "People");
    await expect(chatPanel(alice).getByRole("list", { name: "Direct messages" })).toContainText("carol", { timeout: PUSH_WITHIN_MS });
    await expect(chatPanel(alice).getByLabel("Message someone on this board")).toBeEnabled();
    await shot(alice, "chat-people");
    expect(await blockingViolations(alice)).toEqual([]);
    await chatView(alice, "Nearby");
    await shot(alice, "chat-nearby");
    for (const page of [alice, bob, carol]) await page.getByRole("button", { name: /^Chat\b/ }).click();

    // All three talk nearby, and Carol hears both.
    for (const page of [alice, bob, carol]) await talkIn(page, "nearby");
    await expect(talkingWith(carol).getByRole("listitem")).toHaveText(["alice", "bob"], { timeout: LINK_WITHIN_MS });

    // Alice and Bob switch to the group. Each leaves nearby voice first, so Carol hears silence.
    for (const page of [alice, bob]) await talkIn(page, GROUP);
    for (const page of [alice, bob]) {
      await expect(voicePanel(page).getByRole("status").filter({ hasText: "You're in voice with" })).toHaveText(`You're in voice with ${GROUP}.`, { timeout: LINK_WITHIN_MS });
    }
    await expect(talkingWith(alice).getByRole("listitem")).toHaveText(["bob"], { timeout: LINK_WITHIN_MS });
    await expect(talkingWith(bob).getByRole("listitem")).toHaveText(["alice"], { timeout: LINK_WITHIN_MS });
    await expect(talkingWith(carol).getByRole("listitem")).toHaveCount(0, { timeout: LINK_WITHIN_MS });
    await talkingWith(alice).scrollIntoViewIfNeeded();
    await shot(alice, "voice-switch");
    expect(await blockingViolations(alice)).toEqual([]);

    // Both switch back, and Carol hears both again.
    for (const page of [alice, bob]) await talkIn(page, "nearby");
    await expect(talkingWith(carol).getByRole("listitem")).toHaveText(["alice", "bob"], { timeout: LINK_WITHIN_MS });

    // Back in the group, Alice takes Bob out of it. Bob's group voice ends with a notice, in no voice.
    for (const page of [alice, bob]) await talkIn(page, GROUP);
    await expect(talkingWith(alice).getByRole("listitem")).toHaveText(["bob"], { timeout: LINK_WITHIN_MS });
    await closeVoice(alice);
    await setGroup(alice, ["alice"]);
    await expect(voicePanel(bob).getByRole("alert")).toHaveText(
      `Voice with ${GROUP} ended, because you're no longer in that conversation. You're in no voice now.`,
      { timeout: REMOVAL_WITHIN_MS },
    );
    await expect(voicePanel(bob).getByText("You're in no voice.")).toBeVisible();
    await openVoice(alice);
    await expect(talkingWith(alice).getByRole("listitem")).toHaveCount(0, { timeout: REMOVAL_WITHIN_MS });

    // Bob comes back into the group and its voice. Then Alice removes him from the board.
    await closeVoice(alice);
    await setGroup(alice, ["alice", "bob"]);
    await talkIn(bob, GROUP);
    await openVoice(alice);
    await expect(talkingWith(alice).getByRole("listitem")).toHaveText(["bob"], { timeout: LINK_WITHIN_MS });
    await closeVoice(alice);
    await removeMember(alice, "bob@example.test");
    await expect(bob.getByRole("alert").filter({ hasText: NO_ACCESS })).toBeVisible({ timeout: REMOVAL_WITHIN_MS });
    await openVoice(alice);
    await expect(talkingWith(alice).getByRole("listitem")).toHaveCount(0, { timeout: REMOVAL_WITHIN_MS });
    // The server took Bob out of the group too, and his ticket stops.
    expect((await api("bob", "POST", `/conversations/${groupId}/ticket`, canvasId)).status).toBe(403);
    const after = await api("alice", "GET", "/groups", canvasId);
    const members = (after.body as { groups: { members: { name: string }[] }[] }).groups[0]?.members.map((member) => member.name);
    expect(members).toEqual(["alice"]);
  });

  test("a group voice that meets the connection cap says so and leaves the person in no voice", async ({ browser, browserName }) => {
    test.skip(browserName !== "chromium", "needs the Chromium fake microphone");
    test.setTimeout(240_000);
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "carol@example.test");
    const carol = await open(browser, "carol", canvasId);
    await setGroup(alice, ["alice", "carol"]);
    const context = carol.context();

    // Carol holds ten connections: ten tabs of the board, each in the board's space.
    const tabs: Page[] = [carol];
    for (let index = 1; index < 10; index += 1) {
      const tab = await context.newPage();
      await tab.goto(`/c/${canvasId}`);
      await expect(tab.getByRole("button", { name: "Reset view" })).toBeEnabled();
      tabs.push(tab);
    }
    for (const tab of tabs) {
      await openChat(tab);
      await expect(chatPanel(tab).getByLabel("Message", { exact: true })).toBeEnabled({ timeout: LINK_WITHIN_MS });
      await tab.getByRole("button", { name: /^Chat\b/ }).click();
    }

    // Nearby voice uses the tab's own connection. The group's side space would be the eleventh.
    await talkIn(carol, "nearby");
    await expect(voicePanel(carol).getByRole("button", { name: "Leave voice" })).toBeVisible();
    await talkIn(carol, "Facilitators");
    await expect(voicePanel(carol).getByRole("alert")).toHaveText(/^Voice with Facilitators didn't start: .+ You're in no voice now\.$/, {
      timeout: LINK_WITHIN_MS,
    });
    await expect(voicePanel(carol).getByText("You're in no voice.")).toBeVisible();
    await expect(voicePanel(carol).getByRole("button", { name: "Leave voice" })).toHaveCount(0);

    // An eleventh tab gets no connection, and its Chat panel says why.
    const eleventh = await context.newPage();
    await eleventh.goto(`/c/${canvasId}`);
    await expect(eleventh.getByRole("button", { name: "Reset view" })).toBeEnabled();
    await openChat(eleventh);
    await expect(chatPanel(eleventh).getByText(TOO_MANY_TABS)).toBeVisible({ timeout: LINK_WITHIN_MS });
  });
});
