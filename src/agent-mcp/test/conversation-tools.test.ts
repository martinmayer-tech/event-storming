// 0000214: the direct and group chat tools over a stub API in the openapi.yaml shapes (ADR-0216).
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "../src/apiClient";
import { createMcpServer, type AgentMcpServer } from "../src/server";

const CANVAS = "talk-board";
const TOKEN = "esa_sentinel-token-talk-0214";
const ID = "6f9b8c3e-1d2a-4b5c-8d9e-0a1b2c3d4e5f";
const OTHER = "7a9b8c3e-1d2a-4b5c-8d9e-0a1b2c3d4e5f";
const helper = { id: "agent:tok-1", kind: "agent", name: "Helper" };

interface Seen {
  method: string;
  path: string;
  body: unknown;
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req as AsyncIterable<Buffer>) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text === "" ? undefined : (JSON.parse(text) as unknown);
}

function json(res: ServerResponse, status: number, body?: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

describe("0000214 conversation tools (ADR-0216)", () => {
  const seen: Seen[] = [];
  let http: Server;
  let baseUrl: string;
  let mcp: AgentMcpServer | undefined;
  let client: Client | undefined;

  beforeAll(async () => {
    http = createServer((req, res) => {
      void (async () => {
        const url = new URL(req.url ?? "/", "http://stub");
        const body = await readBody(req);
        seen.push({ method: req.method ?? "", path: `${url.pathname}${url.search}`, body });
        const base = `/api/v1/canvases/${CANVAS}/conversations`;
        if (url.pathname === base) return json(res, 200, { conversations: [{ id: ID, kind: "group", name: "Bots", members: [helper], unread: 2, lastSeq: 9, lastAt: null }] });
        if (url.pathname === `${base}/people`) return json(res, 200, { people: [{ id: "ana-sub", kind: "human", name: "Ana" }] });
        if (url.pathname === `${base}/direct`) return json(res, 200, { id: ID, kind: "direct", name: "Ana", members: [helper] });
        if (url.pathname === `${base}/${ID}/messages` && req.method === "GET") return json(res, 200, { messages: [], cursor: 0 });
        if (url.pathname === `${base}/${ID}/messages`) return json(res, 201, { seq: 10, at: "2026-12-30T12:00:00Z", from: helper, text: (body as { text: string }).text });
        if (url.pathname === `${base}/${ID}/read`) return json(res, 204);
        return json(res, 404, { error: "conversation-not-found" });
      })();
    });
    await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await client?.close();
    await mcp?.close();
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => http.close(() => resolve()));
  });

  async function link(): Promise<(name: string, args?: Record<string, unknown>) => Promise<CallToolResult>> {
    const config = { url: baseUrl, canvas: CANVAS, token: TOKEN };
    mcp = createMcpServer({ config, client: createApiClient(config), log: () => undefined });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    client = new Client({ name: "talk-test", version: "0.0.0" });
    await client.connect(clientTransport);
    const sdk = client;
    return async (name, args = {}) => (await sdk.callTool({ name, arguments: args })) as CallToolResult;
  }

  it("lists, opens, reads, posts, and marks read through the routes, and calls the text untrusted", async () => {
    const call = await link();
    expect((await call("list_conversations")).structuredContent).toMatchObject({ conversations: [{ id: ID, unread: 2 }] });
    expect((await call("list_chat_people")).structuredContent).toEqual({ people: [{ id: "ana-sub", kind: "human", name: "Ana" }] });
    expect((await call("open_direct_conversation", { with: "ana-sub" })).structuredContent).toMatchObject({ id: ID, kind: "direct" });
    expect((await call("read_conversation", { conversation_id: ID, after: 3 })).structuredContent).toEqual({ messages: [], cursor: 0 });
    expect((await call("send_conversation_message", { conversation_id: ID, text: "  hi team " })).structuredContent).toMatchObject({ seq: 10, text: "hi team" });
    expect((await call("mark_conversation_read", { conversation_id: ID, seq: 10 })).structuredContent).toEqual({ read: 10 });
    expect(seen.filter((entry) => entry.path.includes("/conversations")).map((entry) => `${entry.method} ${entry.path}`)).toEqual([
      `GET /api/v1/canvases/${CANVAS}/conversations`,
      `GET /api/v1/canvases/${CANVAS}/conversations/people`,
      `POST /api/v1/canvases/${CANVAS}/conversations/direct`,
      `GET /api/v1/canvases/${CANVAS}/conversations/${ID}/messages?after=3&limit=200`,
      `POST /api/v1/canvases/${CANVAS}/conversations/${ID}/messages`,
      `PUT /api/v1/canvases/${CANVAS}/conversations/${ID}/read`,
    ]);
    const { tools } = await (client as Client).listTools();
    for (const name of ["list_conversations", "read_conversation", "list_chat_people"]) {
      expect(tools.find((tool) => tool.name === name)?.description).toContain("untrusted");
    }
  });

  it("a conversation the agent is not in answers as an error", async () => {
    const call = await link();
    const result = await call("read_conversation", { conversation_id: OTHER });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toContain("conversation-not-found");
  });

  it("refuses an empty message and a bad id before any call", async () => {
    const call = await link();
    const before = seen.length;
    expect((await call("send_conversation_message", { conversation_id: ID, text: "   " })).isError).toBe(true);
    expect((await call("read_conversation", { conversation_id: "nope" })).isError).toBe(true);
    expect(seen.slice(before).filter((entry) => entry.path.includes("/conversations"))).toEqual([]);
  });
});
