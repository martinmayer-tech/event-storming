import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { chooseRole, closeShare, openMenu } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const SYNC_HTTP = "http://127.0.0.1:1234";

function newCanvasId(): string {
  return `access-${randomBytes(5).toString("hex")}`;
}

function stickies(page: Page) {
  return page
    .getByRole("list", { name: "Stickies" })
    .getByRole("listitem")
    .locator(".sticky-label");
}

async function addSticky(page: Page, text: string): Promise<void> {
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

async function share(owner: Page, email: string, role: "editor" | "viewer"): Promise<void> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  if ((await panel.getByLabel("Email").count()) === 0) {
    await panel.getByRole("button", { name: "Share" }).click();
  }
  await panel.getByLabel("Email").fill(email);
  await chooseRole(panel, role);
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(email);
  // The share dialog is modal, so it closes before the spec goes back to the board.
  await closeShare(owner);
}

test.describe("0000005 human sign-in and canvas access", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-001 AC-1 and AC-2: a user signs in, owns a new canvas, and signs out", async ({ browser }) => {
    const alice = await open(browser, "alice", newCanvasId());
    await expect(alice.getByRole("status")).toHaveText("Connected");
    await expect(alice.getByRole("button", { name: "Add sticky" })).toBeVisible();
    await (await openMenu(alice)).getByRole("button", { name: "Sign out" }).click();
    await expect(alice.locator("#username")).toBeVisible({ timeout: 30_000 });
    await alice.goto(`/c/${newCanvasId()}`);
    await expect(alice.locator("#username")).toBeVisible({ timeout: 30_000 });
    await expect(alice.getByTestId("user-menu")).toHaveCount(0);
  });

  test("REQ-003 AC-1: the server refuses a signed-in non-member", async ({ browser }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await expect(alice.getByRole("status")).toHaveText("Connected");
    const bob = await open(browser, "bob", canvasId);
    await expect(bob.getByRole("alert")).toHaveText(
      "You do not have access to this canvas. Ask its owner to share it with you.",
    );
    await expect(bob.getByRole("list", { name: "Stickies" })).toHaveCount(0);
  });

  test("REQ-004 AC-1 and AC-2: an invited editor edits live, then loses access on removal", async ({
    browser,
  }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await expect(alice.getByRole("status")).toHaveText("Connected");
    await share(alice, "bob@example.test", "editor");

    const bob = await open(browser, "bob", canvasId);
    await expect(bob.getByRole("status")).toHaveText("Connected");
    await addSticky(bob, "Seat reserved");
    await expect(stickies(alice)).toHaveText(["Domain event: Seat reserved"], { timeout: 2000 });

    const panel = alice.getByRole("region", { name: "Sharing" });
    // A fresh open of the dialog reads the access list again.
    await panel.getByRole("button", { name: "Share" }).click();
    const members = panel.getByRole("list", { name: "Members" });
    await expect(members).toContainText("bob@example.test");
    await expect(members).toContainText(/editor/i);
    await expect(panel.getByRole("list", { name: "Pending invites" })).toHaveCount(0);

    await members.getByRole("button", { name: "Remove bob@example.test" }).click();
    await expect(bob.getByRole("alert")).toHaveText(
      "You do not have access to this canvas. Ask its owner to share it with you.",
      { timeout: 5000 },
    );
  });

  test("REQ-005 AC-2 and AC-3: a viewer follows changes and cannot edit", async ({ browser }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await expect(alice.getByRole("status")).toHaveText("Connected");
    await share(alice, "carol@example.test", "viewer");

    const carol = await open(browser, "carol", canvasId);
    await expect(carol.getByText("View only")).toBeVisible();
    await expect(carol.getByRole("button", { name: "Add sticky" })).toHaveCount(0);
    await openMenu(carol);
    await expect(carol.getByRole("button", { name: "Import JSON" })).toHaveCount(0);
    await expect(carol.getByRole("button", { name: "Export JSON" })).toBeVisible();

    await addSticky(alice, "Ticket issued");
    await expect(stickies(carol)).toHaveText(["Domain event: Ticket issued"]);
    await expect(carol.getByRole("button", { name: /^Edit / })).toHaveCount(0);

    const downloading = carol.waitForEvent("download");
    await (await openMenu(carol)).getByRole("button", { name: "Export JSON" }).click();
    const download = await downloading;
    const exported = JSON.parse(await readFile(await download.path(), "utf8"));
    expect(exported.stickies.map((s: { text: string }) => s.text)).toEqual(["Ticket issued"]);
  });

  test("REQ-004 AC-1: the Share panel stays on screen for a short canvas id", async ({ browser }) => {
    const canvasId = `s${randomBytes(2).toString("hex")}`;
    const alice = await open(browser, "alice", canvasId);
    await expect(alice.getByRole("status")).toHaveText("Connected");
    const panel = alice.getByRole("region", { name: "Sharing" });
    await panel.getByRole("button", { name: "Share" }).click();
    const invite = panel.getByRole("button", { name: "Invite", exact: true });
    const box = await invite.boundingBox();
    const viewport = alice.viewportSize();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width);
    await share(alice, "bob@example.test", "editor");
  });

  test("0000191 REQ-008 AC-1, AC-2, and AC-4: the Share panel copies the board id and name, and warns about long tokens", async ({
    browser,
    browserName,
  }) => {
    const canvasId = newCanvasId();
    // Only Chromium grants clipboard read to a test. Firefox and WebKit check the announcement alone.
    const readable = browserName === "chromium";
    const context = await browser.newContext(readable ? { permissions: ["clipboard-read", "clipboard-write"] } : {});
    contexts.push(context);
    const alice = await context.newPage();
    await signIn(alice, "alice", `/c/${canvasId}`);
    await expect(alice.getByRole("status")).toHaveText("Connected");
    const panel = alice.getByRole("region", { name: "Sharing" });
    await panel.getByRole("button", { name: "Share" }).click();
    const dialog = alice.getByRole("dialog");
    const clipboard = () => alice.evaluate(() => navigator.clipboard.readText());

    // The board id shows in code font, with only a copy icon beside it.
    await expect(dialog.locator("code", { hasText: canvasId })).toBeVisible();
    await dialog.getByRole("button", { name: "Copy board id" }).click();
    await expect(dialog.getByText("Board id copied")).toBeVisible();
    if (readable) expect(await clipboard()).toBe(canvasId);

    // The board name has its own copy button, which never copies the id.
    const title = (await dialog.getByRole("heading", { level: 2 }).textContent()) ?? "";
    const boardName = title.replace(/^Share “/, "").replace(/”$/, "");
    await dialog.getByRole("button", { name: "Copy board name" }).click();
    await expect(dialog.getByText("Board name copied")).toBeVisible();
    if (readable) expect(await clipboard()).toBe(boardName);

    // Ends after defaults to 7 days, and 12 months shows a warning that screen readers hear.
    const agents = dialog.getByRole("region", { name: "AI agents" });
    await agents.getByRole("button", { name: "Add an AI agent" }).click();
    const endsAfter = agents.getByLabel("Ends after");
    await expect(endsAfter).toHaveValue("7d");
    await endsAfter.selectOption("12mo");
    await expect(agents.getByRole("alert")).toContainText("Long-lived tokens are risky.");
    await agents.getByLabel("Agent token name").fill("Year bot");
    await agents.getByRole("button", { name: "Add agent" }).click();
    await agents.getByRole("button", { name: "Done" }).click();
    await expect(agents.getByRole("list", { name: "Agent tokens" })).toContainText("ends in 12 months");
    await closeShare(alice);
  });

  test("REQ-006 AC-2: the API refuses a foreign origin", async ({ request }) => {
    const response = await request.get(`${SYNC_HTTP}/api/v1/canvases/${newCanvasId()}/members`, {
      headers: { Origin: "http://evil.example" },
    });
    expect(response.status()).toBe(403);
    expect(response.headers()["access-control-allow-origin"]).toBeUndefined();
  });
});
