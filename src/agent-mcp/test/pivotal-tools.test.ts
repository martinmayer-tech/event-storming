// 0000191 REQ-005 AC-2 and AC-3: add_pivotal_event, set_pivotal_label, update_sticky with pivotalLabel,
// and arrange_board over the arrange route (ADR-0197).
import type { Sticky } from "@event-storming/board-model";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, type ApiClient, type HttpMethod } from "../src/apiClient";
import { createMcpServer } from "../src/server";
import { resultText, startHarness, type Harness } from "./harness";

describe("0000191 REQ-005 AC-2: pivotal event tools on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  async function editor(prefix: string) {
    const canvas = h.fresh(prefix);
    await h.claim(canvas);
    return h.link({ canvas, token: await h.issue(canvas, "editor") });
  }

  const stickyOf = (result: CallToolResult) => {
    expect(result.isError, resultText(result)).toBeFalsy();
    return result.structuredContent as unknown as Sticky;
  };

  it("adds a pivotal event with its label after a given event, on the same row", async () => {
    const mcp = await editor("pivotal-after");
    const first = stickyOf(await mcp.call("add_sticky", { text: "Person signed in", x: 100, y: 40 }));
    const pivotal = stickyOf(await mcp.call("add_pivotal_event", { text: "Board created", label: "Phase 2: boards", after: first.id }));
    expect(pivotal).toMatchObject({ kind: "domain-event", text: "Board created", pivotal: true, pivotalLabel: "Phase 2: boards", y: first.y });
    expect(pivotal.x).toBeGreaterThan(first.x);
    const stored = stickyOf(await mcp.call("get_sticky", { id: pivotal.id }));
    expect(stored).toMatchObject({ pivotal: true, pivotalLabel: "Phase 2: boards" });
  });

  it("adds a pivotal event at a given x and y, and with no place after the rightmost event", async () => {
    const mcp = await editor("pivotal-place");
    const placed = stickyOf(await mcp.call("add_pivotal_event", { text: "Order paid", label: "Paid", x: 700, y: 30 }));
    expect(placed).toMatchObject({ x: 700, y: 30, pivotal: true, pivotalLabel: "Paid" });
    await mcp.call("add_sticky", { text: "Order shipped", x: 1200, y: 30 });
    const last = stickyOf(await mcp.call("add_pivotal_event", { text: "Order delivered", label: "Delivered" }));
    expect(last.x).toBeGreaterThan(1200);
    expect(last.pivotalLabel).toBe("Delivered");
  });

  it("refuses an after that names no domain event, and a bad label before any request", async () => {
    const mcp = await editor("pivotal-bad");
    const hotspot = stickyOf(await mcp.call("add_sticky", { text: "Why?", kind: "hotspot", x: 0, y: 0 }));
    const notEvent = await mcp.call("add_pivotal_event", { text: "Paid", label: "Paid", after: hotspot.id });
    expect(notEvent.isError).toBe(true);
    const missing = await mcp.call("add_pivotal_event", { text: "Paid", label: "Paid", after: "00000000-0000-4000-8000-000000000000" });
    expect(missing.isError).toBe(true);
    const before = h.requestCount();
    expect((await mcp.call("add_pivotal_event", { text: "Paid", label: "" })).isError).toBe(true);
    expect((await mcp.call("add_pivotal_event", { text: "Paid", label: "x".repeat(81) })).isError).toBe(true);
    expect((await mcp.call("add_pivotal_event", { text: "Paid", label: "Paid", after: hotspot.id, x: 5 })).isError).toBe(true);
    expect((await mcp.call("add_pivotal_event", { text: "Paid", label: "Paid", y: 5 })).isError).toBe(true);
    expect(h.requestCount()).toBe(before);
  });

  it("set_pivotal_label renames the label, update_sticky takes pivotalLabel, and pivotal false clears both", async () => {
    const mcp = await editor("pivotal-label");
    const event = stickyOf(await mcp.call("add_pivotal_event", { text: "Order paid", label: "Paid", x: 0, y: 0 }));
    const renamed = stickyOf(await mcp.call("set_pivotal_label", { id: event.id, label: "Phase 3: paid" }));
    expect(renamed.pivotalLabel).toBe("Phase 3: paid");
    const viaUpdate = stickyOf(await mcp.call("update_sticky", { id: event.id, pivotalLabel: "Phase 3: money in" }));
    expect(viaUpdate.pivotalLabel).toBe("Phase 3: money in");
    const cleared = stickyOf(await mcp.call("update_sticky", { id: event.id, pivotal: false }));
    expect(cleared.pivotal).toBeUndefined();
    expect(cleared.pivotalLabel).toBeUndefined();
  });

  it("lists the tools with labels and places described, and update_sticky says pivotal false removes the label", async () => {
    const mcp = await editor("pivotal-list");
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    const add = byName.get("add_pivotal_event");
    expect(add?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false });
    expect(Object.keys((add?.inputSchema as { properties: object }).properties).sort()).toEqual(["after", "label", "text", "x", "y"]);
    expect(add?.description).toMatch(/Pivotal events lane/);
    const set = byName.get("set_pivotal_label");
    expect(Object.keys((set?.inputSchema as { properties: object }).properties).sort()).toEqual(["id", "label"]);
    expect(byName.get("update_sticky")?.description).toMatch(/pivotal false/i);
    expect(byName.get("update_sticky")?.description).toMatch(/label/);
  });
});

describe("0000191 REQ-005 AC-3: arrange_board", () => {
  const calls: { method: HttpMethod; path: string; body: unknown }[] = [];
  let answer: () => unknown = () => ({ moved: 12, lanes: 2, frames: 1 });
  let client: Client;

  beforeAll(async () => {
    const fake: ApiClient = {
      request: async (method, path, body) => {
        calls.push({ method, path, body });
        return answer();
      },
    };
    const mcp = createMcpServer({ config: { url: "http://127.0.0.1:1", canvas: "board-1", token: "esa_x" }, client: fake, log: () => {} });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    client = new Client({ name: "arrange-test", version: "0.0.0" });
    await client.connect(clientTransport);
  });

  afterAll(async () => {
    await client?.close();
  });

  const call = async (name: string, args: Record<string, unknown> = {}) =>
    (await client.callTool({ name, arguments: args })) as CallToolResult;

  it("posts an empty body to /arrange and returns the counts", async () => {
    calls.length = 0;
    const result = await call("arrange_board");
    expect(result.isError, resultText(result)).toBeFalsy();
    expect(calls).toEqual([{ method: "POST", path: "/arrange", body: {} }]);
    expect(result.structuredContent).toEqual({ moved: 12, lanes: 2, frames: 1 });
  });

  it("a viewer gets 403 read-only", async () => {
    answer = () => {
      throw new ApiError(403, "read-only");
    };
    expect(resultText(await call("arrange_board"))).toBe("403 read-only");
    answer = () => ({ moved: 0, lanes: 0, frames: 0 });
  });

  it("is listed as a destructive edit that takes no input", async () => {
    const { tools } = await client.listTools();
    const tool = tools.find((entry) => entry.name === "arrange_board");
    expect(tool?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true });
    expect(Object.keys((tool?.inputSchema as { properties?: object }).properties ?? {})).toEqual([]);
    expect(tool?.description).toMatch(/lane/i);
  });
});
