// 0000024 REQ-004: send_chat and read_chat against a stub HTTP server in the openapi.yaml shapes (ADR-0035).
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApiClient } from "../src/apiClient";
import type { LogEvent } from "../src/log";
import { createMcpServer, type AgentMcpServer } from "../src/server";
import { resultText } from "./harness";

const CANVAS = "chat-board";
const TOKEN = "esa_sentinel-token-chat-0024";
const AGENT = { kind: "agent", id: "tok-1", name: "Helper" } as const;

interface Seen {
  method: string;
  path: string;
  query: Record<string, string>;
  body: unknown;
}

interface StubState {
  messages: { seq: number; at: string; actor: typeof AGENT; text: string; x: number; y: number }[];
  /** When true, a post answers 429 rate-limited. */
  limited: boolean;
  requests: Seen[];
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req as AsyncIterable<Buffer>) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text === "" ? undefined : (JSON.parse(text) as unknown);
}

/** Answers POST and GET /chat in the openapi.yaml shapes. */
function stubHandler(state: StubState) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? "/", "http://stub");
    const body = await readBody(req);
    state.requests.push({ method: req.method ?? "", path: url.pathname, query: Object.fromEntries(url.searchParams), body });
    if (req.headers.authorization !== `Bearer ${TOKEN}`) {
      json(res, 401, { error: "invalid-token" });
      return;
    }
    if (url.pathname !== `/api/v1/canvases/${CANVAS}/chat`) {
      json(res, 404, { error: "not-found" });
      return;
    }
    if (req.method === "POST") {
      if (state.limited) {
        json(res, 429, { error: "rate-limited" });
        return;
      }
      const { text, x, y } = body as { text: string; x: number; y: number };
      const message = { seq: state.messages.length + 1, at: "2026-12-11T10:00:00.000Z", actor: AGENT, text, x, y };
      state.messages.push(message);
      json(res, 201, message);
      return;
    }
    const after = Number(url.searchParams.get("after") ?? "0");
    const x = url.searchParams.get("x");
    const y = url.searchParams.get("y");
    const near = (m: { x: number; y: number }) =>
      x === null || y === null || Math.hypot(m.x - Number(x), m.y - Number(y)) <= 1000;
    json(res, 200, { messages: state.messages.filter((m) => m.seq > after && near(m)), cursor: state.messages.length });
  };
}

describe("0000024 REQ-004 chat tools over the stub API (ADR-0035)", () => {
  const state: StubState = { messages: [], limited: false, requests: [] };
  let http: Server;
  let baseUrl: string;
  let mcp: AgentMcpServer | undefined;
  let client: Client | undefined;
  const logs: LogEvent[] = [];

  beforeAll(async () => {
    http = createServer((req, res) => void stubHandler(state)(req, res));
    await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    await client?.close();
    await mcp?.close();
    client = undefined;
    mcp = undefined;
    state.limited = false;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => http.close(() => resolve()));
    expect(JSON.stringify(logs)).not.toContain(TOKEN);
  });

  async function link(): Promise<(name: string, args?: Record<string, unknown>) => Promise<CallToolResult>> {
    const config = { url: baseUrl, canvas: CANVAS, token: TOKEN };
    mcp = createMcpServer({ config, client: createApiClient(config), log: (event) => logs.push(event) });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    client = new Client({ name: "chat-test", version: "0.0.0" });
    await client.connect(clientTransport);
    const sdk = client;
    return async (name, args = {}) => (await sdk.callTool({ name, arguments: args })) as CallToolResult;
  }

  const chatRequests = () => state.requests.filter((seen) => seen.path.endsWith("/chat"));

  it("AC-1: read_chat on an empty canvas returns no message and cursor 0, with the untrusted note", async () => {
    const call = await link();
    const result = await call("read_chat");
    expect(result.isError).toBeFalsy();
    expect(result.structuredContent).toEqual({ messages: [], cursor: 0 });
    expect(chatRequests().at(-1)?.query).toEqual({});

    const { tools } = await (client as Client).listTools();
    const read = tools.find((tool) => tool.name === "read_chat");
    const send = tools.find((tool) => tool.name === "send_chat");
    expect(read?.annotations?.readOnlyHint).toBe(true);
    expect(send?.annotations?.readOnlyHint).toBe(false);
    expect(read?.description).toContain("untrusted");
    // The proximity service holds chat in memory, so its restart clears chat and a sync server restart keeps it (ADR-0213).
    expect(read?.description).toContain("A restart of the proximity service clears chat.");
    // The limit counts code points after a trim, so the schema names it in the description (ADR-0079).
    expect(send?.inputSchema.properties?.text).toMatchObject({ minLength: 1 });
    expect(send?.inputSchema.properties?.text).not.toHaveProperty("maxLength");
    expect(JSON.stringify(send?.inputSchema.properties?.text)).toContain("500 code points after a trim");
  });

  it("AC-2: send_chat posts the body, and read_chat reads near a point after a cursor", async () => {
    const call = await link();
    const sent = await call("send_chat", { text: "hello", x: 10, y: 20 });
    expect(sent.isError).toBeFalsy();
    expect(chatRequests().at(-1)).toMatchObject({ method: "POST", body: { text: "hello", x: 10, y: 20 } });
    expect(sent.structuredContent).toMatchObject({ seq: 1, text: "hello", actor: AGENT });

    await call("send_chat", { text: "far", x: 5000, y: 0 });
    const read = await call("read_chat", { x: 0, y: 0 });
    expect(chatRequests().at(-1)?.query).toEqual({ x: "0", y: "0" });
    expect((read.structuredContent as { messages: { text: string }[] }).messages.map((m) => m.text)).toEqual(["hello"]);
    expect(JSON.parse(resultText(read))).toEqual(read.structuredContent);

    const after = await call("read_chat", { after: "1" });
    expect(chatRequests().at(-1)?.query).toEqual({ after: "1" });
    expect((after.structuredContent as { messages: { text: string }[] }).messages.map((m) => m.text)).toEqual(["far"]);
  });

  it("0000063 REQ-001: send_chat counts code points after a trim, as the server does (ADR-0079)", async () => {
    const call = await link();
    // AC-1: 300 emoji are 600 UTF-16 units but 300 code points.
    const emoji = "\u{1F600}".repeat(300);
    const sent = await call("send_chat", { text: emoji, x: 0, y: 0 });
    expect(sent.isError).toBeFalsy();
    expect(chatRequests().at(-1)).toMatchObject({ method: "POST", body: { text: emoji } });

    // AC-2: spaces around 500 characters pass, and 501 code points fail before any request.
    const padded = await call("send_chat", { text: ` ${"a".repeat(500)}  `, x: 0, y: 0 });
    expect(padded.isError).toBeFalsy();
    const before = chatRequests().length;
    const over = await call("send_chat", { text: "\u{1F600}".repeat(501), x: 0, y: 0 });
    expect(over.isError).toBe(true);
    expect(resultText(over)).toMatch(/Input validation error/);
    expect(chatRequests().length).toBe(before);
  });

  it("0000107 REQ-001 AC-1: send_chat counts a CRLF once, as the server does (ADR-0123)", async () => {
    const call = await link();
    const text = `${"ab\r\n".repeat(166)}z`;
    expect(Array.from(text).length).toBe(665);
    const sent = await call("send_chat", { text, x: 0, y: 0 });
    expect(sent.isError).toBeFalsy();
    // The tool posts the normalised text, as the server stores it (ADR-0147).
    expect(chatRequests().at(-1)).toMatchObject({ method: "POST", body: { text: text.replace(/\r\n/g, "\n") } });
  });

  it("0000132 REQ-001 AC-1: send_chat posts the trimmed text, so padding stays under the body cap (ADR-0147)", async () => {
    const call = await link();
    const sent = await call("send_chat", { text: `a${" ".repeat(9000)}`, x: 0, y: 0 });
    expect(sent.isError).toBeFalsy();
    expect(chatRequests().at(-1)).toMatchObject({ method: "POST", body: { text: "a", x: 0, y: 0 } });
  });

  it.each([["   \n "], ["bad\u0001text"], ["bad\u0085text"]])(
    "0000107 REQ-001 AC-2: send_chat refuses %j with no HTTP request (ADR-0123)",
    async (text) => {
      const call = await link();
      const before = chatRequests().length;
      const result = await call("send_chat", { text, x: 0, y: 0 });
      expect(result.isError).toBe(true);
      expect(resultText(result)).toMatch(/Input validation error/);
      expect(chatRequests().length).toBe(before);
    },
  );

  it.each([
    ["send_chat", { text: "", x: 0, y: 0 }],
    ["send_chat", { text: "a".repeat(501), x: 0, y: 0 }],
    ["send_chat", { text: "no point" }],
    ["send_chat", { text: "far", x: 1e11, y: 0 }],
    ["read_chat", { after: "-1" }],
    ["read_chat", { x: 1 }],
    ["read_chat", { y: 1 }],
  ])("AC-3: %s refuses %j with no HTTP request", async (tool, args) => {
    const call = await link();
    const before = chatRequests().length;
    const result = await call(tool, args);
    expect(result.isError).toBe(true);
    expect(resultText(result)).toMatch(/Input validation error|x and y/);
    expect(chatRequests().length).toBe(before);
  });

  it("AC-3: a 429 reaches the agent as 429 rate-limited", async () => {
    state.limited = true;
    const call = await link();
    const result = await call("send_chat", { text: "again", x: 0, y: 0 });
    expect(result.isError).toBe(true);
    expect(resultText(result)).toBe("429 rate-limited");
    expect(logs.at(-1)).toMatchObject({ event: "tool-error", tool: "send_chat", code: "rate-limited", status: 429 });
  });
  it("0000074 REQ-001 AC-1: read_chat takes its own numeric cursor as after (ADR-0090)", async () => {
    const call = await link();
    await call("send_chat", { text: "first", x: 0, y: 0 });
    const first = await call("read_chat");
    const cursor = (first.structuredContent as { cursor: unknown }).cursor;
    expect(typeof cursor).toBe("number");
    await call("send_chat", { text: "second", x: 0, y: 0 });
    const next = await call("read_chat", { after: cursor });
    expect(next.isError).toBeFalsy();
    expect(chatRequests().at(-1)?.query).toEqual({ after: String(cursor) });
    expect((next.structuredContent as { messages: { text: string }[] }).messages.map((m) => m.text)).toEqual(["second"]);
    const zero = await call("read_chat", { after: 0 });
    expect(zero.isError).toBeFalsy();
    expect(chatRequests().at(-1)?.query).toEqual({ after: "0" });
  });

  it("0000074 REQ-001 AC-2: a bad numeric cursor stays local (ADR-0090)", async () => {
    const call = await link();
    for (const after of [-1, 1.5, 1_000_000_000_000_000]) {
      const before = chatRequests().length;
      const result = await call("read_chat", { after });
      expect(result.isError).toBe(true);
      expect(chatRequests().length).toBe(before);
    }
  });
  it("0000110 REQ-001 AC-1: a lone x or y gets the SDK -32602 text with no request (ADR-0126)", async () => {
    const call = await link();
    for (const args of [{ x: 0 }, { y: 5 }, { after: "0", x: 1 }]) {
      const before = chatRequests().length;
      const result = await call("read_chat", args);
      expect(result.isError).toBe(true);
      expect(resultText(result)).toMatch(/^MCP error -32602: Input validation error/);
      expect(chatRequests().length).toBe(before);
    }
    const both = await call("read_chat", { x: 0, y: 5 });
    expect(both.isError).toBeFalsy();
    expect(chatRequests().at(-1)?.query).toEqual({ x: "0", y: "5" });
    const { tools } = await (client as Client).listTools();
    const read = tools.find((tool) => tool.name === "read_chat");
    expect(Object.keys(read?.inputSchema.properties ?? {}).sort()).toEqual(["after", "x", "y"]);
  });
});
