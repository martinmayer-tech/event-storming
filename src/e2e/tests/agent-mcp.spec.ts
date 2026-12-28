import path from "node:path";
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { closeShare, openAgentForm, openMenu } from "../auth/board";
import { signIn } from "../auth/signIn";

const SYNC_HTTP = "http://127.0.0.1:1234";
/** The agent-mcp bin, reached through the workspace dev dependency. */
const MCP_BIN = path.resolve(import.meta.dirname, "../node_modules/@event-storming/agent-mcp/bin/event-storming-mcp.mjs");
/** REQ-004 AC-3: the browser shows an agent's sticky within this time. */
const AGENT_TO_BROWSER_MS = 2000;
/** REQ-001 of 0000007: an agent token secret. */
const AGENT_SECRET = /^esa_[A-Za-z0-9_-]{43}$/;

interface ChangeEvent {
  seq: number;
  type: string;
  stickyId: string;
  actor: { kind: string; id: string };
  sticky?: { text: string };
}

interface ChangePage {
  events: ChangeEvent[];
  cursor: number;
  gap: boolean;
}

function newCanvasId(): string {
  return `mcp-${randomBytes(5).toString("hex")}`;
}

function stickies(page: Page) {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

function sharePanel(page: Page) {
  return page.getByRole("region", { name: "Sharing" });
}

/** Issues an agent token in the Agents section of the Share panel and returns its secret. */
async function issueAgentToken(owner: Page, name: string): Promise<string> {
  const panel = sharePanel(owner);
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

/** Reads the canvas through the page's own Export JSON control. */
async function exportedStickies(page: Page): Promise<{ text: string; x: number; y: number }[]> {
  const downloading = page.waitForEvent("download");
  await (await openMenu(page)).getByRole("button", { name: "Export JSON" }).click();
  const download = await downloading;
  return JSON.parse(await readFile(await download.path(), "utf8")).stickies;
}

/** The process env without any EVENT_STORMING_ variable, plus the three the bin reads. */
function agentEnv(canvas: string, token: string): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined && !key.startsWith("EVENT_STORMING_")) env[key] = value;
  }
  return { ...env, EVENT_STORMING_URL: SYNC_HTTP, EVENT_STORMING_CANVAS: canvas, EVENT_STORMING_TOKEN: token };
}

test.describe("0000008 MCP agent and browser on one canvas", () => {
  let context: BrowserContext | undefined;
  let agent: Client | undefined;

  test.afterEach(async () => {
    await agent?.close();
    agent = undefined;
    await context?.close();
    context = undefined;
  });

  test("REQ-004 AC-3: a browser and an MCP agent over stdio edit one canvas", async ({ browser }) => {
    const canvasId = newCanvasId();
    context = await browser.newContext();
    const owner = await context.newPage();
    await signIn(owner, "alice", `/c/${canvasId}`);
    await expect(owner.getByRole("status")).toHaveText("Connected");
    await expect(owner.getByRole("button", { name: "Add sticky" })).toBeVisible();
    await expect(stickies(owner)).toHaveCount(0);
    const token = await issueAgentToken(owner, "MCP agent");

    // The agent starts the bin with node over stdio, as an MCP host does.
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [MCP_BIN],
      env: agentEnv(canvasId, token),
      stderr: "pipe",
    });
    agent = new Client({ name: "e2e-agent", version: "0.0.0" });
    await agent.connect(transport);
    expect(agent.getServerVersion()?.name).toBe("event-storming");
    const call = async (name: string, args: Record<string, unknown> = {}) =>
      (await agent!.callTool({ name, arguments: args })) as CallToolResult;

    // The agent adds a sticky and the browser shows it within 2 s.
    const started = Date.now();
    const added = await call("add_sticky", { text: "From MCP", x: 120, y: 80 });
    expect(added.isError).toBeFalsy();
    const mcpId = (added.structuredContent as { id: string }).id;
    await expect(stickies(owner)).toHaveText(["Domain event: From MCP"], { timeout: AGENT_TO_BROWSER_MS });
    const agentToBrowserMs = Date.now() - started;
    test.info().annotations.push({ type: "agent-to-browser-ms", description: String(agentToBrowserMs) });
    expect(agentToBrowserMs).toBeLessThan(AGENT_TO_BROWSER_MS);

    // The agent moves the sticky and the browser holds the new position.
    const moved = await call("update_sticky", { id: mcpId, x: 640, y: 360 });
    expect(moved.isError).toBeFalsy();
    await expect
      .poll(async () => (await exportedStickies(owner)).map(({ text, x, y }) => ({ text, x, y })))
      .toEqual([{ text: "From MCP", x: 640, y: 360 }]);

    // The agent reads its cursor, then the person adds a sticky in the browser.
    const before = (await call("get_changes", { after: 0, waitMs: 0 })).structuredContent as unknown as ChangePage;
    await owner.getByLabel("Sticky text").fill("From browser");
    await owner.getByRole("button", { name: "Add sticky" }).click();

    let cursor = before.cursor;
    let human: ChangeEvent | undefined;
    for (let attempt = 0; attempt < 3 && human === undefined; attempt += 1) {
      const result = await call("get_changes", { after: cursor, waitMs: 5000 });
      expect(result.isError).toBeFalsy();
      const page = result.structuredContent as unknown as ChangePage;
      expect(page.gap).toBe(false);
      cursor = page.cursor;
      human = page.events.find((event) => event.type === "sticky.added" && event.sticky?.text === "From browser");
    }
    expect(human).toBeDefined();
    expect(human?.actor.kind).toBe("human");

    // The agent deletes its sticky and the browser shows only the person's.
    const deleted = await call("delete_sticky", { id: mcpId });
    expect(deleted.isError).toBeFalsy();
    await expect(stickies(owner)).toHaveText(["Domain event: From browser"]);
  });
});
