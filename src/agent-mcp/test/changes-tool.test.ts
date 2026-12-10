import { performance } from "node:perf_hooks";
import { addSticky, type Sticky } from "@event-storming/board-model";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { ChangePage } from "../src/changeFeed";
import type { LogEvent } from "../src/log";
import {
  childEnv,
  MAIN_PATH,
  RecordingStdioTransport,
  resultText,
  startHarness,
  type Harness,
  type McpLink,
} from "./harness";

function occurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

function countEvents(logs: LogEvent[], event: string): number {
  return logs.filter((entry) => entry.event === event).length;
}

/** Waits until the MCP server has opened its event stream, so later writes reach the buffer. */
async function streamOpen(mcp: McpLink): Promise<void> {
  await vi.waitFor(() => expect(countEvents(mcp.logs, "stream-open")).toBeGreaterThan(0), { timeout: 3000 });
}

describe("req-003-mcp-change-feed: get_changes on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("AC-1: the cursor, the empty feed, and the long poll follow a browser's writes", async () => {
    const canvas = h.fresh("changes");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    await streamOpen(mcp);

    const empty = await mcp.call("get_changes");
    expect(empty.isError).toBeFalsy();
    expect(empty.structuredContent).toEqual({ events: [], cursor: 0, gap: false });
    expect(JSON.parse(resultText(empty))).toEqual({ events: [], cursor: 0, gap: false });

    const first = addSticky(browser.document, { text: "From browser", x: 1, y: 2 });
    let page: ChangePage | undefined;
    await vi.waitFor(async () => {
      page = (await mcp.call("get_changes", { after: 0 })).structuredContent as unknown as ChangePage;
      expect(page.events).toHaveLength(1);
    });
    expect(page).toEqual({
      events: [{ seq: 1, type: "sticky.added", stickyId: first.id, actor: { kind: "human", id: "owner-sub" }, sticky: first }],
      cursor: 1,
      gap: false,
    });

    expect((await mcp.call("get_changes", { after: 1 })).structuredContent).toEqual({ events: [], cursor: 1, gap: false });

    const waiting = mcp.call("get_changes", { after: 1, waitMs: 5000 });
    await new Promise((resolve) => setTimeout(resolve, 100));
    const writtenAt = performance.now();
    const second: Sticky = addSticky(browser.document, { text: "Second", x: 3, y: 4 });
    const answered = await waiting;
    const latency = performance.now() - writtenAt;
    expect(answered.isError).toBeFalsy();
    const next = answered.structuredContent as unknown as ChangePage;
    expect(next.events.map((event) => [event.seq, event.type, event.stickyId])).toEqual([[2, "sticky.added", second.id]]);
    expect(next.cursor).toBe(2);
    expect(latency).toBeLessThan(200);

    const quietStart = performance.now();
    const quiet = await mcp.call("get_changes", { after: 2, waitMs: 300 });
    const quietMs = performance.now() - quietStart;
    expect(quiet.structuredContent).toEqual({ events: [], cursor: 2, gap: false });
    expect(quietMs).toBeGreaterThanOrEqual(300);
    expect(quietMs).toBeLessThanOrEqual(500);
  });

  it("AC-3: a refused upgrade with invalid-token gives 401 access-lost after one attempt", async () => {
    const canvas = h.fresh("refused");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: `esa_${"x".repeat(43)}` });
    await vi.waitFor(async () => {
      expect(resultText(await mcp.call("get_changes"))).toBe("401 access-lost");
    });
    const result = await mcp.call("get_changes", { after: 0, waitMs: 1000 });
    expect(result.isError).toBe(true);
    expect(resultText(result)).toBe("401 access-lost");
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(countEvents(mcp.logs, "stream-connect")).toBe(1);
    expect(mcp.logs).toContainEqual(
      expect.objectContaining({ event: "stream-refused", canvas, status: 401, code: "invalid-token" }),
    );
  });

  it("AC-3: a revoked token closes the feed with 4401, gives 401 access-lost, makes 0 reconnects in 5 s, and never leaks", async () => {
    const canvas = h.fresh("revoked");
    await h.claim(canvas);
    const sentinel = await h.issue(canvas, "editor");
    const transport = new RecordingStdioTransport(
      process.execPath,
      ["--import", "tsx", MAIN_PATH],
      childEnv({ EVENT_STORMING_URL: h.baseUrl, EVENT_STORMING_CANVAS: canvas, EVENT_STORMING_TOKEN: sentinel }),
    );
    const client = new Client({ name: "revocation", version: "0.0.0" });
    await client.connect(transport);
    const results: CallToolResult[] = [];
    const call = async (args: Record<string, unknown> = {}) => {
      const result = (await client.callTool({ name: "get_changes", arguments: args })) as CallToolResult;
      results.push(result);
      return result;
    };

    await vi.waitFor(() => expect(transport.stderr).toContain('"event":"stream-open"'), { timeout: 5000 });
    expect((await call()).structuredContent).toEqual({ events: [], cursor: 0, gap: false });
    const waiting = call({ after: 0, waitMs: 10_000 });

    // The owner revokes the token, as DELETE /agent-tokens/{tokenId} does.
    const [token] = await h.server.agentTokens.list(canvas);
    expect(token).toBeDefined();
    expect(await h.server.agentTokens.revoke(canvas, token?.id ?? "")).toBe(true);
    h.server.closeConnections(canvas, `agent:${token?.id ?? ""}`);

    const lost = await waiting;
    expect(lost.isError).toBe(true);
    expect(resultText(lost)).toBe("401 access-lost");
    const next = await call({ after: 0 });
    expect(next.isError).toBe(true);
    expect(resultText(next)).toBe("401 access-lost");

    await new Promise((resolve) => setTimeout(resolve, 5000));
    expect(occurrences(transport.stderr, '"event":"stream-connect"')).toBe(1);
    expect(transport.stderr).toContain('"event":"access-lost"');
    expect(transport.stderr).toContain('"code":4401');
    expect(transport.stderr).toContain(canvas);
    expect(resultText(await call())).toBe("401 access-lost");

    await client.close();
    expect(transport.badLines).toEqual([]);
    expect(transport.stdout.length).toBeGreaterThan(0);
    expect(occurrences(transport.stdout, sentinel)).toBe(0);
    expect(occurrences(transport.stderr, sentinel)).toBe(0);
    expect(occurrences(JSON.stringify(results), sentinel)).toBe(0);
  });
});
