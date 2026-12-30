// 0000191 REQ-005 AC-2 and AC-3: add_pivotal_event, set_pivotal_label, update_sticky with pivotalLabel,
// and arrange_board over the arrange route (ADR-0197). A pivotal event names no phase, so every old
// label field marks the event pivotal and the text goes nowhere (ADR-0198).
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

  it("adds a pivotal event after a given event, on the same row, and stores no label", async () => {
    const mcp = await editor("pivotal-after");
    const first = stickyOf(await mcp.call("add_sticky", { text: "Person signed in", x: 100, y: 40 }));
    const pivotal = stickyOf(await mcp.call("add_pivotal_event", { text: "Board created", after: first.id }));
    expect(pivotal).toMatchObject({ kind: "domain-event", text: "Board created", pivotal: true, y: first.y });
    expect(pivotal).not.toHaveProperty("pivotalLabel");
    // 0000200 (ADR-0200): the new event sits a domain event's width and the small gap to the right.
    expect(pivotal.x).toBe(first.x + 160 + 8);
    const stored = stickyOf(await mcp.call("get_sticky", { id: pivotal.id }));
    expect(stored).toMatchObject({ pivotal: true });
    expect(stored).not.toHaveProperty("pivotalLabel");
  });

  it("0000192 (ADR-0202): takes a column no lane uses, moves later stickies right, and lands as one batch", async () => {
    const mcp = await editor("pivotal-free-column");
    const added = (await mcp.call("add_stickies", {
      lanes: [
        { key: "a", name: "Customer" },
        { key: "b", name: "Shop" },
      ],
      stickies: [
        { key: "placed", text: "Order placed", lane: "a" },
        { key: "paid", text: "Payment taken", lane: "b" },
      ],
    })).structuredContent as { stickies: { key: string; id: string; x: number }[] };
    const [placed, paid] = added.stickies;
    const result = await mcp.call("add_pivotal_event", { text: "Order confirmed", after: placed!.id });
    const pivotal = stickyOf(result) as Sticky & { moved: { stickies: number; frames: number } };
    expect(pivotal.moved).toEqual({ stickies: 1, frames: 0 });
    expect(pivotal.batch).toMatch(/^[0-9a-f-]{36}$/);
    const movedPaid = stickyOf(await mcp.call("get_sticky", { id: paid!.id }));
    // The other lane's later event now starts past the new event's column.
    expect(movedPaid.x).toBeGreaterThanOrEqual(pivotal.x + 208 + 8);
  });

  it("adds a pivotal event at a given x and y, and with no place after the rightmost event", async () => {
    const mcp = await editor("pivotal-place");
    const placed = stickyOf(await mcp.call("add_pivotal_event", { text: "Order paid", x: 700, y: 30 }));
    expect(placed).toMatchObject({ x: 700, y: 30, pivotal: true });
    await mcp.call("add_sticky", { text: "Order shipped", x: 1200, y: 30 });
    const last = stickyOf(await mcp.call("add_pivotal_event", { text: "Order delivered" }));
    expect(last.x).toBe(1200 + 160 + 8);
    expect(last.pivotal).toBe(true);
    // After a pivotal event, the next one clears its larger width.
    const after = stickyOf(await mcp.call("add_pivotal_event", { text: "Order returned", after: last.id }));
    expect(after.x).toBe(last.x + 208 + 8);
  });

  it("ADR-0198: an old label on add_pivotal_event goes nowhere, and the event still turns pivotal", async () => {
    const mcp = await editor("pivotal-old-label");
    const event = stickyOf(await mcp.call("add_pivotal_event", { text: "Order paid", label: "Phase 2: paid", x: 0, y: 0 }));
    expect(event).toMatchObject({ pivotal: true, text: "Order paid" });
    expect(event).not.toHaveProperty("pivotalLabel");
    expect(JSON.stringify(event)).not.toContain("Phase 2");
    // Any old label string passes, even one the old schema refused.
    const blank = stickyOf(await mcp.call("add_pivotal_event", { text: "Order shipped", label: "", x: 300, y: 0 }));
    expect(blank.pivotal).toBe(true);
  });

  it("refuses an after that names no domain event, and a bad place before any request", async () => {
    const mcp = await editor("pivotal-bad");
    const hotspot = stickyOf(await mcp.call("add_sticky", { text: "Why?", kind: "hotspot", x: 0, y: 0 }));
    const notEvent = await mcp.call("add_pivotal_event", { text: "Paid", after: hotspot.id });
    expect(notEvent.isError).toBe(true);
    const missing = await mcp.call("add_pivotal_event", { text: "Paid", after: "00000000-0000-4000-8000-000000000000" });
    expect(missing.isError).toBe(true);
    const before = h.requestCount();
    expect((await mcp.call("add_pivotal_event", { text: "Paid", after: hotspot.id, x: 5 })).isError).toBe(true);
    expect((await mcp.call("add_pivotal_event", { text: "Paid", y: 5 })).isError).toBe(true);
    expect((await mcp.call("add_pivotal_event", { text: "Paid", label: 7 })).isError).toBe(true);
    expect(h.requestCount()).toBe(before);
  });

  it("ADR-0198: the deprecated set_pivotal_label marks the event pivotal, stores no label, and null changes nothing", async () => {
    const mcp = await editor("pivotal-label");
    const event = stickyOf(await mcp.call("add_sticky", { text: "Order paid", x: 0, y: 0 }));
    const marked = stickyOf(await mcp.call("set_pivotal_label", { id: event.id, label: "Phase 3: paid" }));
    expect(marked.pivotal).toBe(true);
    expect(marked).not.toHaveProperty("pivotalLabel");
    expect(JSON.stringify(marked)).not.toContain("Phase 3");

    const plain = stickyOf(await mcp.call("add_sticky", { text: "Order shipped", x: 300, y: 0 }));
    const same = stickyOf(await mcp.call("set_pivotal_label", { id: plain.id, label: null }));
    expect(same).toMatchObject({ id: plain.id, text: "Order shipped" });
    expect(same.pivotal).toBeUndefined();
  });

  it("ADR-0198: update_sticky takes an old pivotalLabel as a pivotal mark, null alone changes nothing, and pivotal false clears", async () => {
    const mcp = await editor("pivotal-update");
    const event = stickyOf(await mcp.call("add_sticky", { text: "Order paid", x: 0, y: 0 }));
    const viaUpdate = stickyOf(await mcp.call("update_sticky", { id: event.id, pivotalLabel: "Phase 3: money in" }));
    expect(viaUpdate.pivotal).toBe(true);
    expect(viaUpdate).not.toHaveProperty("pivotalLabel");
    const unchanged = stickyOf(await mcp.call("update_sticky", { id: event.id, pivotalLabel: null }));
    expect(unchanged.pivotal).toBe(true);
    const cleared = stickyOf(await mcp.call("update_sticky", { id: event.id, pivotal: false }));
    expect(cleared.pivotal).toBeUndefined();
  });

  it("lists the tools with the book's rules, and marks every label field deprecated", async () => {
    const mcp = await editor("pivotal-list");
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    const add = byName.get("add_pivotal_event");
    expect(add?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false });
    const addSchema = add?.inputSchema as { properties: Record<string, { description?: string }>; required?: string[] };
    expect(Object.keys(addSchema.properties).sort()).toEqual(["after", "label", "text", "x", "y"]);
    expect(addSchema.required).toEqual(["text"]);
    expect(addSchema.properties.label?.description).toMatch(/Deprecated/);
    const text = add?.description ?? "";
    expect(text).toMatch(/4 or 5/);
    expect(text).toMatch(/next phase/);
    expect(text).toMatch(/never invent/i);
    expect(text).toMatch(/dashed boundary line/);
    expect(text).toMatch(/ignores/);
    expect(text).not.toMatch(/phase label/i);
    const set = byName.get("set_pivotal_label");
    expect(set?.description).toMatch(/^Deprecated:/);
    expect(set?.description).not.toMatch(/phase label/i);
    expect(Object.keys((set?.inputSchema as { properties: object }).properties).sort()).toEqual(["id", "label"]);
    for (const name of ["update_sticky", "add_stickies"]) {
      const description = byName.get(name)?.description ?? "";
      expect(description, name).toMatch(/pivotalLabel/);
      expect(description, name).toMatch(/deprecated/i);
      expect(description, name).not.toMatch(/phase label|names its phase|event's phase/i);
    }
    expect(byName.get("update_sticky")?.description).toMatch(/pivotal false/i);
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
