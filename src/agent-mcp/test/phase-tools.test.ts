import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { STICKY_KINDS } from "@event-storming/board-model";
import { createApiClient } from "../src/apiClient";
import type { LogEvent } from "../src/log";
import { createMcpServer } from "../src/server";
import { resultText } from "./harness";

/**
 * REQ-005: the phase tools, the kind filter, and the sticky note against a stub HTTP server.
 * The stub answers in the openapi.yaml shapes. The batch-end suite runs the same tools against the real routes.
 */

const CANVAS = "phase-stub";
const EDITOR = "esa_editor-secret";
const VIEWER = "esa_viewer-secret";
const REVOKED = "esa_revoked-secret";
const BASE = `/api/v1/canvases/${CANVAS}`;

interface Recorded {
  method: string;
  url: string;
  auth: string | undefined;
  body: unknown;
}

interface StubSticky {
  id: string;
  kind: string;
  text: string;
  x: number;
  y: number;
  createdAt: string;
  note?: string;
}

const PHASES = ["big-picture", "process-modelling", "software-design"];

/** A stub sync server that keeps one canvas in memory and records each request. */
function startStub(): Promise<{ server: Server; baseUrl: string; requests: Recorded[]; reset: () => void }> {
  const requests: Recorded[] = [];
  let phase = "big-picture";
  let name = "Untitled canvas";
  let stickies: StubSticky[] = [];
  let counter = 0;

  const send = (res: ServerResponse, status: number, body: unknown) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };

  const handle = (req: IncomingMessage, res: ServerResponse, raw: string) => {
    const auth = req.headers.authorization;
    const body: unknown = raw === "" ? undefined : JSON.parse(raw);
    // The change feed polls the events route in the background. Only tool calls count here.
    if (!req.url?.startsWith(`${BASE}/events`)) requests.push({ method: req.method ?? "", url: req.url ?? "", auth, body });
    const token = auth?.replace(/^Bearer /, "");
    if (token !== EDITOR && token !== VIEWER) return send(res, 401, { error: "invalid-token" });
    const url = new URL(req.url ?? "/", "http://stub");
    const path = url.pathname.slice(BASE.length);
    const write = req.method !== "GET";
    if (write && token === VIEWER) return send(res, 403, { error: "read-only" });

    if (path.startsWith("/events")) return send(res, 200, { events: [], next: 0 });
    if (path === "/format" && req.method === "GET") return send(res, 200, { format: phase });
    if (path === "/format" && req.method === "PUT") {
      const next = (body as { format?: unknown } | undefined)?.format;
      if (typeof next !== "string" || !PHASES.includes(next)) return send(res, 400, { error: "invalid-body" });
      phase = next;
      return send(res, 200, { format: phase });
    }
    if (path === "/phase" && req.method === "GET") return send(res, 200, { phase });
    if (path === "/phase" && req.method === "PUT") {
      const next = (body as { phase?: unknown } | undefined)?.phase;
      if (typeof next !== "string" || !PHASES.includes(next)) return send(res, 400, { error: "invalid-body" });
      phase = next;
      return send(res, 200, { phase });
    }
    if (path === "/name" && req.method === "GET") return send(res, 200, { name });
    if (path === "/name" && req.method === "PUT") {
      const next = (body as { name?: unknown } | undefined)?.name;
      if (typeof next !== "string" || next.trim() === "") return send(res, 400, { error: "invalid-name" });
      name = next.trim();
      return send(res, 200, { name });
    }
    if (path === "/stickies" && req.method === "GET") {
      const kind = url.searchParams.get("kind");
      return send(res, 200, kind === null ? stickies : stickies.filter((sticky) => sticky.kind === kind));
    }
    if (path === "/stickies" && req.method === "POST") {
      const input = body as Partial<StubSticky>;
      counter += 1;
      const sticky: StubSticky = {
        id: `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`,
        kind: input.kind ?? "domain-event",
        text: input.text ?? "",
        x: input.x ?? 0,
        y: input.y ?? 0,
        createdAt: new Date().toISOString(),
        ...(input.note ? { note: input.note } : {}),
      };
      stickies.push(sticky);
      return send(res, 201, sticky);
    }
    const match = /^\/stickies\/([^/]+)$/.exec(path);
    if (match && req.method === "PATCH") {
      const index = stickies.findIndex((sticky) => sticky.id === match[1]);
      const current = stickies[index];
      if (current === undefined) return send(res, 404, { error: "sticky-not-found" });
      const { note, ...rest } = body as Partial<StubSticky>;
      const next: StubSticky = { ...current, ...rest };
      if (note === "") delete next.note;
      else if (note !== undefined) next.note = note;
      stickies[index] = next;
      return send(res, 200, next);
    }
    return send(res, 404, { error: "not-found" });
  };

  const server = createServer((req, res) => {
    let raw = "";
    req.setEncoding("utf8");
    req.on("data", (chunk: string) => {
      raw += chunk;
    });
    req.on("end", () => handle(req, res, raw));
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        server,
        baseUrl: `http://127.0.0.1:${port}`,
        requests,
        reset: () => {
          phase = "big-picture";
          name = "Untitled canvas";
          stickies = [
            { id: "00000000-0000-4000-8000-0000000000aa", kind: "domain-event", text: "Order placed", x: 0, y: 0, createdAt: new Date().toISOString() },
          ];
          requests.length = 0;
        },
      });
    });
  });
}

interface Link {
  client: Client;
  logs: LogEvent[];
  call: (name: string, args?: Record<string, unknown>) => Promise<CallToolResult>;
  close: () => Promise<void>;
}

describe("req-005-phase-notes-mcp: phase and note tools against a stub server", () => {
  let stub: Awaited<ReturnType<typeof startStub>>;
  const links: Link[] = [];

  async function link(token: string): Promise<Link> {
    const config = { url: stub.baseUrl, canvas: CANVAS, token };
    const logs: LogEvent[] = [];
    const mcp = createMcpServer({ config, client: createApiClient(config), log: (event) => logs.push(event) });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    const client = new Client({ name: "phase-test", version: "0.0.0" });
    await client.connect(clientTransport);
    const entry: Link = {
      client,
      logs,
      call: async (name, args = {}) => (await client.callTool({ name, arguments: args })) as CallToolResult,
      close: async () => {
        await client.close();
        await mcp.close();
      },
    };
    links.push(entry);
    return entry;
  }

  beforeAll(async () => {
    stub = await startStub();
  });

  afterEach(async () => {
    for (const entry of links.splice(0)) await entry.close();
  });

  afterAll(async () => {
    await new Promise((resolve) => stub.server.close(resolve));
  });

  it("AC-1: an agent reads and sets the phase, and a viewer gets 403 read-only", async () => {
    stub.reset();
    const editor = await link(EDITOR);
    const viewer = await link(VIEWER);

    const read = await editor.call("get_phase");
    expect(read.isError).toBeFalsy();
    expect(read.structuredContent).toEqual({ phase: "big-picture" });
    expect(JSON.parse(resultText(read))).toEqual({ phase: "big-picture" });

    const set = await editor.call("set_phase", { phase: "software-design" });
    expect(set.isError).toBeFalsy();
    expect(set.structuredContent).toEqual({ phase: "software-design" });
    expect(JSON.parse(resultText(set))).toEqual({ phase: "software-design" });
    expect(stub.requests.slice(0, 2)).toEqual([
      { method: "GET", url: `${BASE}/phase`, auth: `Bearer ${EDITOR}`, body: undefined },
      { method: "PUT", url: `${BASE}/phase`, auth: `Bearer ${EDITOR}`, body: { phase: "software-design" } },
    ]);

    const refused = await viewer.call("set_phase", { phase: "big-picture" });
    expect(refused.isError).toBe(true);
    expect(resultText(refused)).toBe("403 read-only");
    expect(viewer.logs).toContainEqual(expect.objectContaining({ canvas: CANVAS, tool: "set_phase", code: "read-only" }));
  });

  it("ADR-0198: an agent reads and sets the workshop format, and a viewer gets 403 read-only", async () => {
    stub.reset();
    const editor = await link(EDITOR);
    const viewer = await link(VIEWER);

    const read = await editor.call("get_format");
    expect(read.isError, resultText(read)).toBeFalsy();
    expect(read.structuredContent).toEqual({ format: "big-picture" });

    const set = await editor.call("set_format", { format: "process-modelling" });
    expect(set.isError, resultText(set)).toBeFalsy();
    expect(set.structuredContent).toEqual({ format: "process-modelling" });
    expect(stub.requests.slice(0, 2)).toEqual([
      { method: "GET", url: `${BASE}/format`, auth: `Bearer ${EDITOR}`, body: undefined },
      { method: "PUT", url: `${BASE}/format`, auth: `Bearer ${EDITOR}`, body: { format: "process-modelling" } },
    ]);
    // The deprecated phase tools read the same setting over the old route.
    expect((await editor.call("get_phase")).structuredContent).toEqual({ phase: "process-modelling" });

    const before = stub.requests.length;
    expect((await editor.call("set_format", { format: "storming" })).isError).toBe(true);
    expect(stub.requests).toHaveLength(before);

    const refused = await viewer.call("set_format", { format: "big-picture" });
    expect(resultText(refused)).toBe("403 read-only");
  });

  it("ADR-0198: the format tools carry hints, and the phase tools say they are deprecated", async () => {
    const mcp = await link(EDITOR);
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    expect(byName.get("get_format")?.annotations).toMatchObject({ readOnlyHint: true, openWorldHint: false });
    expect(byName.get("set_format")?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false, idempotentHint: true });
    const setInput = byName.get("set_format")?.inputSchema as { properties: Record<string, { enum?: string[] }>; required: string[] };
    expect(setInput.properties.format?.enum).toEqual(PHASES);
    expect(setInput.required).toEqual(["format"]);
    expect(byName.get("get_format")?.description).toMatch(/workshop format/i);
    expect(byName.get("set_format")?.description).toMatch(/refuses no/);
    expect(byName.get("get_phase")?.description).toMatch(/^Deprecated: use get_format\./);
    expect(byName.get("set_phase")?.description).toMatch(/^Deprecated: use set_format\./);
  });

  it("AC-1: the tool list carries the phase hints and a set_phase description that refuses no kind", async () => {
    const mcp = await link(EDITOR);
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    expect(byName.size).toBe(40);
    expect(byName.get("get_phase")?.annotations).toMatchObject({ readOnlyHint: true, openWorldHint: false });
    expect(byName.get("set_phase")?.annotations).toMatchObject({
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    });
    expect(byName.get("set_phase")?.description).toMatch(/palette/);
    expect(byName.get("set_phase")?.description).toMatch(/refuses no/);
    const setInput = byName.get("set_phase")?.inputSchema as {
      properties: Record<string, { enum?: string[] }>;
      required: string[];
    };
    expect(setInput.properties.phase?.enum).toEqual(PHASES);
    expect(setInput.required).toEqual(["phase"]);

    const list = byName.get("list_stickies")?.inputSchema as { properties: Record<string, { enum?: string[] }> };
    // The book kinds reach agents too (ADR-0188).
    expect(list.properties.kind?.enum).toEqual([...STICKY_KINDS]);
    expect(list.properties.kind?.enum).toContain("opportunity");
    for (const name of ["add_sticky", "update_sticky"]) {
      const schema = byName.get(name)?.inputSchema as { properties: Record<string, { maxLength?: number }> };
      expect(schema.properties.note?.maxLength, name).toBe(500);
    }
    for (const name of ["list_stickies", "get_sticky", "add_sticky", "update_sticky"]) {
      expect(byName.get(name)?.description, name).toMatch(/notes? (are|is) untrusted|and notes/i);
    }
  });

  it("0000165 REQ-001 AC-2: an agent reads and renames the canvas, and the tool refuses a bad name before any request (ADR-0181)", async () => {
    stub.reset();
    const editor = await link(EDITOR);
    const viewer = await link(VIEWER);

    const read = await editor.call("get_canvas_name");
    expect(read.structuredContent).toEqual({ name: "Untitled canvas" });
    const set = await editor.call("set_canvas_name", { name: "  Checkout flow " });
    expect(set.isError).toBeFalsy();
    expect(set.structuredContent).toEqual({ name: "Checkout flow" });
    expect(stub.requests.slice(0, 2)).toEqual([
      { method: "GET", url: `${BASE}/name`, auth: `Bearer ${EDITOR}`, body: undefined },
      { method: "PUT", url: `${BASE}/name`, auth: `Bearer ${EDITOR}`, body: { name: "  Checkout flow " } },
    ]);

    const refused = await viewer.call("set_canvas_name", { name: "Mine" });
    expect(refused.isError).toBe(true);
    expect(resultText(refused)).toBe("403 read-only");

    const before = stub.requests.length;
    for (const bad of ["   ", "x".repeat(81), "Bell\u0007"]) {
      const result = await editor.call("set_canvas_name", { name: bad });
      expect(result.isError, bad).toBe(true);
    }
    expect(stub.requests).toHaveLength(before);

    const { tools } = await editor.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    expect(byName.get("get_canvas_name")?.annotations).toMatchObject({ readOnlyHint: true, openWorldHint: false });
    expect(byName.get("set_canvas_name")?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false, idempotentHint: true });
    expect(byName.get("get_canvas_name")?.description).toMatch(/untrusted/);
  });

  it("AC-2: hotspots and notes travel through the sticky tools", async () => {
    stub.reset();
    const mcp = await link(EDITOR);

    const none = await mcp.call("list_stickies", { kind: "hotspot" });
    expect(none.isError).toBeFalsy();
    expect(none.structuredContent).toEqual({ stickies: [] });
    expect(stub.requests.at(-1)?.url).toBe(`${BASE}/stickies?kind=hotspot`);

    const added = await mcp.call("add_sticky", { text: "Slow", kind: "hotspot", note: "Runs on Kafka", x: 1, y: 2 });
    expect(added.isError).toBeFalsy();
    // add_sticky reads the format after the write, for its soft note (ADR-0207).
    expect(stub.requests.at(-2)?.body).toEqual({ text: "Slow", kind: "hotspot", note: "Runs on Kafka", x: 1, y: 2 });
    const hotspot = added.structuredContent as unknown as StubSticky;
    expect(hotspot).toMatchObject({ kind: "hotspot", note: "Runs on Kafka" });

    const listed = await mcp.call("list_stickies", { kind: "hotspot" });
    expect(listed.structuredContent).toEqual({ stickies: [hotspot] });

    const all = await mcp.call("list_stickies");
    expect(stub.requests.at(-1)?.url).toBe(`${BASE}/stickies`);
    expect((all.structuredContent as { stickies: unknown[] }).stickies).toHaveLength(2);

    const cleared = await mcp.call("update_sticky", { id: hotspot.id, note: "" });
    expect(cleared.isError).toBeFalsy();
    expect(stub.requests.at(-1)).toMatchObject({ method: "PATCH", body: { note: "" } });
    expect(cleared.structuredContent).not.toHaveProperty("note");
    expect(cleared.structuredContent).toMatchObject({ id: hotspot.id, kind: "hotspot", text: "Slow" });
  });

  it("AC-3: bad input stays local, and a revoked token reads 401 invalid-token with no token in any output", async () => {
    stub.reset();
    const mcp = await link(EDITOR);

    const bad = [
      await mcp.call("set_phase", { phase: "storming" }),
      await mcp.call("set_phase", {}),
      await mcp.call("list_stickies", { kind: "storm" }),
      await mcp.call("add_sticky", { text: "a", note: "x".repeat(501), x: 0, y: 0 }),
      await mcp.call("update_sticky", { id: "00000000-0000-4000-8000-0000000000aa", note: "x".repeat(501) }),
    ];
    for (const result of bad) expect(result.isError).toBe(true);
    expect(stub.requests).toHaveLength(0);

    const noteOnly = await mcp.call("update_sticky", { id: "00000000-0000-4000-8000-0000000000aa", note: "Postgres" });
    expect(noteOnly.isError).toBeFalsy();
    expect(noteOnly.structuredContent).toMatchObject({ note: "Postgres" });

    const revoked = await link(REVOKED);
    const result = await revoked.call("get_phase");
    expect(result.isError).toBe(true);
    expect(resultText(result)).toBe("401 invalid-token");
    expect(JSON.stringify(result)).not.toContain(REVOKED);
    expect(JSON.stringify(revoked.logs)).not.toContain(REVOKED);
    expect(revoked.logs).toContainEqual(expect.objectContaining({ tool: "get_phase", code: "invalid-token" }));
  });
});
