import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  expect,
  test,
  type APIRequestContext,
  type Browser,
  type BrowserContext,
  type Page,
  type WebSocketRoute,
} from "@playwright/test";
import * as Y from "yjs";
import { chooseRole, closeShare, openAgentForm, openMenu } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const SYNC_HTTP = "http://127.0.0.1:1234";
const SYNC_SOCKET = "ws://127.0.0.1:1234/**";
/** REQ-001: an agent token secret. */
const AGENT_SECRET = /^esa_[A-Za-z0-9_-]{43}$/;
const RELOAD_PROMPT = "The server refused a change from this page. Reload the page to continue.";

function newCanvasId(): string {
  return `agents-${randomBytes(5).toString("hex")}`;
}

function stickies(page: Page) {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

async function addSticky(page: Page, text: string): Promise<void> {
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

function sharePanel(page: Page) {
  return page.getByRole("region", { name: "Sharing" });
}

async function openShare(page: Page): Promise<void> {
  const panel = sharePanel(page);
  await panel.getByRole("button", { name: "Share" }).click();
  await expect(panel.getByRole("list", { name: "Members" })).toBeVisible();
}

async function share(owner: Page, email: string, role: "editor" | "viewer"): Promise<void> {
  const panel = sharePanel(owner);
  if ((await panel.getByLabel("Email").count()) === 0) {
    await panel.getByRole("button", { name: "Share" }).click();
  }
  await panel.getByLabel("Email").fill(email);
  await chooseRole(panel, role);
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(email);
}

/** Issues an agent token in the open Share panel and returns its secret. */
async function addAgent(owner: Page, name: string, role: "editor" | "viewer"): Promise<string> {
  const agents = sharePanel(owner).getByRole("region", { name: "Agents" });
  await openAgentForm(agents);
  await agents.getByLabel("Agent token name").fill(name);
  await agents.getByLabel("Token permission").selectOption(role);
  await agents.getByRole("button", { name: "Add agent" }).click();
  const field = agents.getByLabel("New agent token");
  await expect(field).toHaveValue(AGENT_SECRET);
  const secret = await field.inputValue();
  await agents.getByRole("button", { name: "Done" }).click();
  await expect(field).toHaveCount(0);
  await expect(agents.getByRole("list", { name: "Agent tokens" })).toContainText(name);
  return secret;
}

/** Reads the canvas through the page's own Export JSON control. */
async function exportedStickies(page: Page): Promise<{ text: string; x: number; y: number }[]> {
  const downloading = page.waitForEvent("download");
  await (await openMenu(page)).getByRole("button", { name: "Export JSON" }).click();
  const download = await downloading;
  return JSON.parse(await readFile(await download.path(), "utf8")).stickies;
}

/** An agent call from Node. It sends the agent token and no Origin header. */
function agentHeaders(secret: string): Record<string, string> {
  return { Authorization: `Bearer ${secret}` };
}

async function errorCode(response: Awaited<ReturnType<APIRequestContext["get"]>>): Promise<string> {
  return ((await response.json()) as { error: string }).error;
}

function writeVarUint(bytes: number[], value: number): void {
  let rest = value;
  while (rest > 0x7f) {
    bytes.push(0x80 | (rest & 0x7f));
    rest = Math.floor(rest / 128);
  }
  bytes.push(rest);
}

/**
 * Builds a Hocuspocus Sync Update message that adds a sticky of 600 characters.
 * It holds the document name, message type 0 (Sync), Yjs sync type 2 (Update), then the update.
 * The update comes from a separate Y.Doc, so it skips the client checks in board-model.
 */
function forgedLongStickyMessage(documentName: string): Buffer {
  const forger = new Y.Doc();
  const id = randomUUID();
  const sticky = new Y.Map<unknown>(
    Object.entries({ id, kind: "domain-event", text: "x".repeat(600), x: 0, y: 0, createdAt: Date.now() }),
  );
  forger.getMap("stickies").set(id, sticky);
  const update = Y.encodeStateAsUpdate(forger);
  const name = Buffer.from(documentName, "utf8");
  const bytes: number[] = [];
  writeVarUint(bytes, name.length);
  bytes.push(...name);
  writeVarUint(bytes, 0);
  writeVarUint(bytes, 2);
  writeVarUint(bytes, update.length);
  bytes.push(...update);
  return Buffer.from(bytes);
}

/** Passes every sync socket of one context through, so a test can send frames as the page. */
class SyncTap {
  readonly sockets: { page: WebSocketRoute; server: WebSocketRoute }[] = [];
  pageFrames = 0;

  static async attach(context: BrowserContext): Promise<SyncTap> {
    const tap = new SyncTap();
    await context.routeWebSocket(SYNC_SOCKET, (page) => {
      const server = page.connectToServer();
      page.onMessage((message) => {
        tap.pageFrames += 1;
        server.send(message);
      });
      tap.sockets.push({ page, server });
    });
    return tap;
  }
}

test.describe("0000007 agent API in the browser", () => {
  const contexts: BrowserContext[] = [];

  async function newContext(browser: Browser): Promise<BrowserContext> {
    const context = await browser.newContext();
    contexts.push(context);
    return context;
  }

  async function openIn(context: BrowserContext, user: TestUser, canvasId: string): Promise<Page> {
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    // Connected shows once the socket opens. The access arrives with the server's answer after that.
    await expect(page.getByRole("button", { name: "Add sticky" }).or(page.getByText("View only"))).toBeVisible();
    return page;
  }

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    return openIn(await newContext(browser), user, canvasId);
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-001 AC-1 and REQ-002 AC-1: an owner issues a token and an agent adds and moves a sticky", async ({
    browser,
    request,
  }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await openShare(alice);
    const secret = await addAgent(alice, "Summariser", "editor");
    await closeShare(alice);

    const created = await request.post(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/stickies`, {
      headers: agentHeaders(secret),
      data: { text: "Order summarised", x: 120, y: 80 },
    });
    expect(created.status()).toBe(201);
    const sticky = (await created.json()) as { id: string; text: string };
    expect(sticky.text).toBe("Order summarised");
    await expect(stickies(alice)).toHaveText(["Domain event: Order summarised"]);

    const moved = await request.patch(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/stickies/${sticky.id}`, {
      headers: agentHeaders(secret),
      data: { x: 640, y: 360 },
    });
    expect(moved.status()).toBe(200);
    await expect
      .poll(async () => (await exportedStickies(alice)).map(({ text, x, y }) => ({ text, x, y })))
      .toEqual([{ text: "Order summarised", x: 640, y: 360 }]);
  });

  test("REQ-001 AC-3: the owner revokes a token and the agent's next request gets 401", async ({
    browser,
    request,
  }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await openShare(alice);
    const secret = await addAgent(alice, "Summariser", "editor");
    const url = `${SYNC_HTTP}/api/v1/canvases/${canvasId}/stickies`;
    expect((await request.get(url, { headers: agentHeaders(secret) })).status()).toBe(200);

    const agents = sharePanel(alice).getByRole("region", { name: "Agents" });
    await agents.getByRole("button", { name: "Revoke Summariser" }).click();
    await expect(agents.getByText("Revoked Summariser.")).toBeVisible();
    await expect(agents.getByRole("button", { name: "Revoke Summariser" })).toHaveCount(0);
    await expect(agents.getByText("No agent has a token for this canvas.")).toBeVisible();

    const refused = await request.get(url, { headers: agentHeaders(secret) });
    expect(refused.status()).toBe(401);
    expect(await errorCode(refused)).toBe("invalid-token");
  });

  test("REQ-001 AC-2: a member who is not the owner sees no Agents region", async ({ browser }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice, "bob@example.test", "editor");
    await expect(sharePanel(alice).getByRole("region", { name: "Agents" })).toBeVisible();

    const bob = await open(browser, "bob", canvasId);
    await expect(bob.getByRole("button", { name: "Add sticky" })).toBeVisible();
    await openShare(bob);
    await expect(sharePanel(bob).getByRole("list", { name: "Members" })).toContainText("bob@example.test");
    await expect(sharePanel(bob).getByRole("region", { name: "Agents" })).toHaveCount(0);
    await expect(bob.getByLabel("Agent token name")).toHaveCount(0);
  });

  test("REQ-004 AC-2: the page shows a reload prompt when the server refuses its forged update", async ({
    browser,
  }) => {
    const canvasId = newCanvasId();
    const context = await newContext(browser);
    const tap = await SyncTap.attach(context);
    const alice = await openIn(context, "alice", canvasId);
    await addSticky(alice, "Valid sticky");
    await expect(stickies(alice)).toHaveText(["Domain event: Valid sticky"]);
    await expect(alice.getByTestId("unsynced-count")).toHaveText("0 unsynced changes");
    // A second page keeps the canvas loaded, since memory storage drops a canvas with no connection.
    const observer = await open(browser, "alice", canvasId);
    await expect(stickies(observer)).toHaveText(["Domain event: Valid sticky"]);

    // The page's own socket carries the forged update, as a tampered client would send it.
    const socket = tap.sockets.at(-1);
    expect(socket).toBeDefined();
    socket!.server.send(forgedLongStickyMessage(canvasId));

    await expect(alice.getByRole("alert")).toHaveText(RELOAD_PROMPT, { timeout: 5000 });
    // The provider stops, so the page sends no further sync message.
    const framesAtRefusal = tap.pageFrames;
    await alice.waitForTimeout(2000);
    expect(tap.pageFrames).toBe(framesAtRefusal);

    // The live document holds only the valid sticky, and the other page never receives the forgery.
    await expect(observer.getByRole("status")).toHaveText("Connected");
    await expect(stickies(observer)).toHaveText(["Domain event: Valid sticky"]);
    const exported = await exportedStickies(observer);
    expect(exported.map(({ text }) => text)).toEqual(["Valid sticky"]);
  });
});
