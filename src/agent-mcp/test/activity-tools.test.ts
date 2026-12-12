import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "../src/apiClient";
import type { LogEvent } from "../src/log";
import { createMcpServer, type AgentMcpServer } from "../src/server";
import { resultText } from "./harness";

/**
 * REQ-005: list_presence and get_history against a stub HTTP server that answers in the
 * openapi.yaml shapes. U6 and the batch-end suite cover the real sync server routes.
 */

const CANVAS = "activity-board";
const TOKEN = "esa_sentinel-token-activity-0009";
const SENTINEL_EMAIL = "sentinel-owner@example.com";

const AGENT = { kind: "agent", id: "tok-1", name: "Summariser" } as const;
const PERSON = { kind: "human", id: "owner-sub", name: "Owner" } as const;

/** Four entries newest first: the agent added one sticky after a person added three. */
const ENTRIES = [
  { id: "4", at: "2026-12-10T10:00:04.000Z", actor: AGENT, action: "add", stickyId: "s-4", stickyKind: "policy", excerpt: "Notify" },
  { id: "3", at: "2026-12-10T10:00:03.000Z", actor: PERSON, action: "add", stickyId: "s-3", stickyKind: "command", excerpt: "Pay" },
  { id: "2", at: "2026-12-10T10:00:02.000Z", actor: PERSON, action: "add", stickyId: "s-2", stickyKind: "domain-event", excerpt: "Paid" },
  { id: "1", at: "2026-12-10T10:00:01.000Z", actor: PERSON, action: "add", stickyId: "s-1", stickyKind: "domain-event", excerpt: "Order placed" },
];

interface Seen {
  path: string;
  query: Record<string, string>;
  authorization: string | undefined;
}

interface StubState {
  /** When true, every route answers 401 invalid-token, as after a revoke. */
  revoked: boolean;
  /** When true, history holds no entry. */
  empty: boolean;
  requests: Seen[];
}

function json(res: import("node:http").ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

/** Answers GET /presence and GET /history in the openapi.yaml shapes. */
function stubHandler(state: StubState) {
  return (req: IncomingMessage, res: import("node:http").ServerResponse) => {
    const url = new URL(req.url ?? "/", "http://stub");
    state.requests.push({
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      authorization: req.headers.authorization,
    });
    if (req.headers.authorization !== `Bearer ${TOKEN}` || state.revoked) {
      json(res, 401, { error: "invalid-token" });
      return;
    }
    const base = `/api/v1/canvases/${CANVAS}`;
    if (req.method === "GET" && url.pathname === `${base}/presence`) {
      json(res, 200, { actors: [{ ...AGENT, lastSeenAt: "2026-12-10T10:00:05.000Z" }] });
      return;
    }
    if (req.method === "GET" && url.pathname === `${base}/history`) {
      const before = url.searchParams.get("before");
      const limitText = url.searchParams.get("limit");
      if ((before !== null && !/^[0-9]{1,19}$/.test(before)) || (limitText !== null && !/^[0-9]{1,3}$/.test(limitText))) {
        json(res, 400, { error: "invalid-query" });
        return;
      }
      const limit = limitText === null ? 50 : Number(limitText);
      if (limit < 1 || limit > 100) {
        json(res, 400, { error: "invalid-query" });
        return;
      }
      const all = state.empty ? [] : ENTRIES;
      const older = before === null ? all : all.filter((entry) => BigInt(entry.id) < BigInt(before));
      const entries = older.slice(0, limit);
      const next = older.length > limit ? (entries[entries.length - 1]?.id ?? null) : null;
      json(res, 200, { entries, next });
      return;
    }
    json(res, 404, { error: "not-found" });
  };
}

describe("req-005-presence-history-mcp: activity tools over the stub API", () => {
  const state: StubState = { revoked: false, empty: false, requests: [] };
  let http: Server;
  let baseUrl: string;
  let mcp: AgentMcpServer | undefined;
  let client: Client | undefined;
  const logs: LogEvent[] = [];
  const results: CallToolResult[] = [];

  beforeAll(async () => {
    http = createServer(stubHandler(state));
    await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await client?.close();
    await mcp?.close();
    client = undefined;
    mcp = undefined;
    state.revoked = false;
    state.empty = false;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => http.close(() => resolve()));
    // The token and the sentinel email appear in no tool result and no log line.
    const output = JSON.stringify({ results, logs });
    expect(output).not.toContain(TOKEN);
    expect(output).not.toContain(SENTINEL_EMAIL);
  });

  /** Links an SDK client to a fresh MCP server that talks to the stub. */
  async function link(): Promise<(name: string, args?: Record<string, unknown>) => Promise<CallToolResult>> {
    const config = { url: baseUrl, canvas: CANVAS, token: TOKEN };
    const apiClient = createApiClient(config);
    mcp = createMcpServer({ config, client: apiClient, log: (event) => logs.push(event) });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    client = new Client({ name: "activity-test", version: "0.0.0" });
    await client.connect(clientTransport);
    const sdk = client;
    return async (name, args = {}) => {
      const result = (await sdk.callTool({ name, arguments: args })) as CallToolResult;
      results.push(result);
      return result;
    };
  }

  /** Requests from the two tools. The change feed also dials `/events`, which the stub refuses. */
  const toolRequests = () => state.requests.filter((seen) => !seen.path.endsWith("/events"));
  const historyRequests = () => state.requests.filter((seen) => seen.path.endsWith("/history"));

  it("AC-1: get_history on an empty canvas reads no entries, and list_presence shows the agent", async () => {
    state.empty = true;
    const call = await link();

    const history = await call("get_history");
    expect(history.isError).toBeFalsy();
    expect(history.structuredContent).toEqual({ entries: [], next: null });
    expect(JSON.parse(resultText(history))).toEqual({ entries: [], next: null });
    expect(historyRequests().at(-1)?.query).toEqual({});

    const presence = await call("list_presence");
    expect(presence.isError).toBeFalsy();
    const { actors } = presence.structuredContent as { actors: { kind: string; name: string }[] };
    expect(actors).toHaveLength(1);
    expect(actors[0]).toMatchObject({ kind: "agent", name: "Summariser" });
    expect(JSON.parse(resultText(presence))).toEqual(presence.structuredContent);
    expect(state.requests.at(-1)?.authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("AC-2: get_history pages with next, and both tools are read-only with the untrusted note", async () => {
    const call = await link();

    const first = await call("get_history", { limit: 2 });
    expect(first.isError).toBeFalsy();
    const page1 = first.structuredContent as { entries: { id: string }[]; next: string | null };
    expect(page1.entries.map((entry) => entry.id)).toEqual(["4", "3"]);
    expect(page1.next).toBe("3");
    expect(historyRequests().at(-1)?.query).toEqual({ limit: "2" });

    const second = await call("get_history", { before: page1.next ?? undefined });
    expect(second.isError).toBeFalsy();
    const page2 = second.structuredContent as { entries: { id: string }[]; next: string | null };
    expect(page2.entries.map((entry) => entry.id)).toEqual(["2", "1"]);
    expect(page2.next).toBeNull();
    expect(historyRequests().at(-1)?.query).toEqual({ before: "3" });

    const agentEntries = [...ENTRIES].filter((entry) => entry.actor.kind === "agent");
    const seen = [...(page1.entries as typeof ENTRIES), ...(page2.entries as typeof ENTRIES)];
    expect(seen.filter((entry) => entry.actor.kind === "agent")).toEqual(agentEntries);
    for (const entry of agentEntries) expect(entry.actor.name).toBe("Summariser");

    const { tools } = await client!.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    for (const name of ["list_presence", "get_history"]) {
      expect(byName.get(name)?.annotations?.readOnlyHint, name).toBe(true);
      expect(byName.get(name)?.description, name).toContain("untrusted");
    }
    const schema = byName.get("get_history")?.inputSchema as {
      properties?: Record<string, { pattern?: string; minimum?: number; maximum?: number }>;
    };
    expect(schema.properties?.before?.pattern).toBe("^[0-9]{1,19}$");
    expect(schema.properties?.limit?.minimum).toBe(1);
    expect(schema.properties?.limit?.maximum).toBe(100);
  });

  it.each([{ limit: 0 }, { limit: 101 }, { limit: 2.5 }, { before: "abc" }, { before: "12345678901234567890" }])(
    "AC-3: get_history refuses %j with no HTTP request",
    async (args) => {
      const call = await link();
      const before = toolRequests().length;
      const result = await call("get_history", args);
      expect(result.isError).toBe(true);
      expect(resultText(result)).toContain("Input validation error");
      expect(toolRequests().length).toBe(before);
    },
  );

  it("AC-3: with a revoked token both tools return 401 invalid-token and log the code", async () => {
    state.revoked = true;
    const call = await link();
    for (const name of ["list_presence", "get_history"]) {
      const result = await call(name);
      expect(result.isError, name).toBe(true);
      expect(resultText(result), name).toBe("401 invalid-token");
      expect(logs).toContainEqual(expect.objectContaining({ canvas: CANVAS, tool: name, code: "invalid-token", status: 401 }));
    }
  });

  it("0000078 REQ-001 AC-1: get_history refuses a before above the server bound with no request (ADR-0094)", async () => {
    const call = await link();
    const before = toolRequests().length;
    const result = await call("get_history", { before: "9223372036854775808" });
    expect(result.isError).toBe(true);
    expect(resultText(result)).toContain("Input validation error");
    expect(toolRequests().length).toBe(before);
  });

  it("0000078 REQ-001 AC-2: get_history sends a before at the server bound (ADR-0094)", async () => {
    const call = await link();
    const result = await call("get_history", { before: "9223372036854775807" });
    expect(result.isError).toBeFalsy();
    expect(historyRequests().at(-1)?.query).toEqual({ before: "9223372036854775807" });
  });
});
