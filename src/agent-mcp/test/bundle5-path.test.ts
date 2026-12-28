// 0000183 REQ-010: the bundle 5 path. A session starts the bin as Claude Code would, with a team
// token and no canvas, and builds a Big Picture board through the tools and prompts (ADR-0194).
// 0000186 REQ-003: the session names the web address with no scheme, as a person copies it from the
// browser, and the server finds the sync server through the discovery file (ADR-0196).
import { mkdtempSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { childEnv, startHarness, type Harness } from "./harness";

const BIN_PATH = fileURLToPath(new URL("../bin/event-storming-mcp.mjs", import.meta.url));

describe("REQ-010 the bundle 5 path over stdio", () => {
  let h: Harness;
  let client: Client;
  let stderr = "";
  let token: string;
  let web: Server;
  const webRequests: { url: string; authorization?: string }[] = [];

  beforeAll(async () => {
    h = await startHarness();
    token = await h.issueTeam("editor");
    // The web app as nginx serves it: the discovery file, and the page for every other path.
    web = createServer((request, response) => {
      webRequests.push({ url: request.url ?? "", authorization: request.headers.authorization });
      if (request.url === "/.well-known/event-storming.json") {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ service: "event-storming", apiVersion: "v1", apiUrl: h.baseUrl, syncUrl: h.baseUrl.replace(/^http/, "ws") }));
        return;
      }
      response.writeHead(200, { "Content-Type": "text/html" });
      response.end("<!doctype html><html></html>");
    });
    await new Promise<void>((resolve) => web.listen(0, "127.0.0.1", resolve));
    const webAddress = `127.0.0.1:${(web.address() as AddressInfo).port}`;
    // Claude Code starts the server from the person's project folder, not from this package.
    const elsewhere = mkdtempSync(path.join(tmpdir(), "es-mcp-"));
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [BIN_PATH],
      cwd: elsewhere,
      env: childEnv({ EVENT_STORMING_URL: webAddress, EVENT_STORMING_TOKEN: token }) as Record<string, string>,
      stderr: "pipe",
    });
    transport.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    client = new Client({ name: "bundle5", version: "1.0.0" });
    await client.connect(transport);
  }, 30_000);

  afterAll(async () => {
    await client?.close();
    await h?.stop();
    await new Promise((resolve) => web?.close(resolve));
  });

  async function call(name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const result = (await client.callTool({ name, arguments: args })) as CallToolResult;
    if (result.isError) throw new Error(`${name}: ${JSON.stringify(result.content)}`);
    return result.structuredContent as Record<string, unknown>;
  }

  it("creates a board, seeds a timeline from a prompt, structures it, and reads a summary", async () => {
    const prompts = await client.listPrompts();
    expect(prompts.prompts.map((p) => p.name)).toContain("seed_timeline");

    const board = await call("create_board", { name: "Event Storming app design" });
    expect(board).toMatchObject({ name: "Event Storming app design", role: "editor" });

    const seed = await client.getPrompt({ name: "seed_timeline", arguments: { description: "sign-in, boards, teams, stickies, sync, voting, agents" } });
    const seedText = JSON.stringify(seed.messages);
    expect(seedText).toContain("add_stickies");
    expect(seedText).toContain("Event Storming app design");

    const added = await call("add_stickies", {
      stickies: [
        { text: "Person signed in" },
        { text: "Board created", pivotal: true },
        { text: "Sticky added" },
        { text: "Change synced" },
        { text: "Vote revealed", pivotal: true },
        { text: "Keycloak", kind: "external-system", event: 0 },
        { text: "Facilitator", kind: "actor", event: 4 },
        { text: "Offline edits can clash?", kind: "hotspot", event: 3 },
      ],
    });
    expect(added.count).toBe(8);
    const ids = (added.stickies as { id: string }[]).map((s) => s.id);

    await call("add_lane", { name: "Identity", y: -200, height: 400 });
    await call("add_connector", { from: ids[1], to: ids[2] });
    await call("update_sticky", { id: ids[3], validated: true });

    const { summary } = (await call("get_board_summary")) as { summary: string };
    expect(summary).toContain("Event Storming app design");
    expect(summary).toContain("Board created");
    expect(summary).toMatch(/pivotal/);
    // 0000191 REQ-005: a batch lands as finished work, so the summary lists it without a review warning.
    expect(summary).toMatch(/^Agent batches: 1$/m);
    expect(summary).toMatch(/Hotspots: 1 open/);

    const listed = (await call("list_boards")) as { boards: { canvasId: string }[] };
    expect(listed.boards.map((b) => b.canvasId)).toContain(board.canvasId);

    const resource = await client.readResource({ uri: "event-storming://board/summary" });
    expect(JSON.stringify(resource.contents)).toContain("Board created");

    expect(stderr).not.toContain(token);
    // The server asked the web address for health and the discovery file, and sent the token to neither.
    expect(webRequests.map((r) => r.url)).toEqual(["/health", "/.well-known/event-storming.json"]);
    expect(webRequests.every((r) => r.authorization === undefined)).toBe(true);
  }, 30_000);
});
