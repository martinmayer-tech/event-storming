// 0000191 REQ-005 AC-6: the bundle 7 path. A session starts the bin as Claude Code would, with a board
// token and the board id, and names the web address with no scheme. One add_stickies call builds lanes,
// people, a hotspot, connectors, a frame, and a pivotal event. Then the session adds and marks
// pivotal events, tidies the board, reads the summary back, and meets the team token error (ADR-0197, ADR-0198).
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
import { childEnv, resultText, startHarness, type Harness } from "./harness";

const BIN_PATH = fileURLToPath(new URL("../bin/event-storming-mcp.mjs", import.meta.url));

describe("0000191 REQ-005 AC-6: the bundle 7 path over stdio with a board token", () => {
  let h: Harness;
  let client: Client;
  let stderr = "";
  let token: string;
  let web: Server;
  const webRequests: { url: string; authorization?: string }[] = [];

  beforeAll(async () => {
    h = await startHarness();
    const canvas = h.fresh("bundle7");
    await h.claim(canvas);
    token = await h.issue(canvas, "editor");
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
    const elsewhere = mkdtempSync(path.join(tmpdir(), "es-mcp-"));
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [BIN_PATH],
      cwd: elsewhere,
      env: childEnv({ EVENT_STORMING_URL: webAddress, EVENT_STORMING_CANVAS: canvas, EVENT_STORMING_TOKEN: token }) as Record<string, string>,
      stderr: "pipe",
    });
    transport.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    client = new Client({ name: "bundle7", version: "1.0.0" });
    await client.connect(transport);
  }, 30_000);

  afterAll(async () => {
    await client?.close();
    await h?.stop();
    await new Promise((resolve) => web?.close(resolve));
  });

  async function raw(name: string, args: Record<string, unknown> = {}): Promise<CallToolResult> {
    return (await client.callTool({ name, arguments: args })) as CallToolResult;
  }

  async function call(name: string, args: Record<string, unknown> = {}): Promise<Record<string, unknown>> {
    const result = await raw(name, args);
    if (result.isError) throw new Error(`${name}: ${JSON.stringify(result.content)}`);
    return result.structuredContent as Record<string, unknown>;
  }

  it("builds a flow in one batch, adds and marks pivotal events, tidies, and reads the links back", async () => {
    const added = await call("add_stickies", {
      lanes: [
        { key: "editing", name: "Editing" },
        { key: "workshop", name: "Workshop" },
      ],
      stickies: [
        { key: "signed", text: "Person signed in", lane: "editing" },
        { key: "created", text: "Board created", lane: "editing", pivotalLabel: "Phase 2: boards" },
        { key: "added", text: "Sticky added", lane: "editing" },
        { key: "synced", text: "Change synced", lane: "workshop" },
        { key: "voted", text: "Vote cast", lane: "workshop" },
        { key: "member", text: "Team member", kind: "actor", event: 0, lane: "editing" },
        { key: "facilitator", text: "Facilitator", kind: "actor", event: 4, lane: "workshop" },
        { key: "clash", text: "Offline edits can clash?", kind: "hotspot", event: 3, lane: "workshop" },
      ],
      connectors: [
        { from: "signed", to: "created" },
        { from: "created", to: "added" },
        { from: "added", to: "synced" },
        { from: "clash", to: "synced" },
      ],
      frames: [{ key: "core", name: "Core editing", around: ["created", "added"] }],
    });
    expect(added.count).toBe(8);
    expect((added.lanes as unknown[]).length).toBe(2);
    expect((added.frames as unknown[]).length).toBe(1);
    expect((added.connectors as unknown[]).length).toBe(4);
    const keyed = new Map((added.stickies as { key: string; id: string }[]).map((s) => [s.key, s.id]));

    const pivotal = await call("add_pivotal_event", { text: "Vote revealed", after: keyed.get("voted") });
    expect(pivotal).toMatchObject({ kind: "domain-event", pivotal: true });
    expect(pivotal).not.toHaveProperty("pivotalLabel");
    // The deprecated tool still works: it marks an event pivotal and stores no label (ADR-0198).
    const marked = await call("set_pivotal_label", { id: keyed.get("synced"), label: "Phase 3: votes in" });
    expect(marked).toMatchObject({ pivotal: true });
    expect(marked).not.toHaveProperty("pivotalLabel");

    const arranged = await call("arrange_board");
    expect(arranged).toMatchObject({ moved: expect.any(Number), lanes: expect.any(Number), frames: expect.any(Number) });
    // 0000192 (ADR-0202): a tidy that moves anything names its batch, so a person can undo it as one step.
    if ((arranged as { moved: number }).moved > 0) expect(arranged).toMatchObject({ batch: expect.any(String) });

    const { summary } = (await call("get_board_summary")) as { summary: string };
    expect(summary).toMatch(/"Board created" -> .*"Sticky added"/);
    expect(summary).toMatch(/"Sticky added" -> .*"Change synced"/);
    expect(summary).toMatch(/"Offline edits can clash\?".*event "Change synced" \(by connector\)/);
    const head = summary.indexOf("Pivotal events");
    expect(head).toBeGreaterThan(0);
    const pivotalPart = summary.slice(head);
    expect(pivotalPart).not.toContain("Phase 2: boards");
    expect(pivotalPart).not.toContain("Phase 3: votes in");
    expect(pivotalPart).toMatch(/^Pivotal events, left to right: 3$/m);
    expect(pivotalPart.indexOf('"Board created"')).toBeLessThan(pivotalPart.indexOf('"Vote revealed"'));
    expect(pivotalPart).toMatch(/^Phases between pivotal events: 4$/m);
    expect(pivotalPart).toMatch(/^ {2}- before "Board created"$/m);
    expect(pivotalPart).toMatch(/^ {2}- after "Vote revealed"$/m);
    expect(summary).toMatch(/\(format: big-picture\)/);
    // 0000192 (ADR-0202): the pivotal event lands as a batch of its own.
    expect(summary).toMatch(/^Agent batches: 2$/m);
    expect(summary).not.toMatch(/Pending/);

    const refused = await raw("list_boards");
    expect(refused.isError).toBe(true);
    expect(resultText(refused)).toContain("team agent token");
    expect(resultText(refused)).toContain("Agent tokens page");

    expect(stderr).not.toContain(token);
    expect(webRequests.every((r) => r.authorization === undefined)).toBe(true);
  }, 30_000);
});
