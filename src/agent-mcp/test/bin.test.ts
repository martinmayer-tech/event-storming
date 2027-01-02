import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { childEnv, PACKAGE_DIR, RecordingStdioTransport, startHarness, type Harness } from "./harness";

const BIN_PATH = fileURLToPath(new URL("../bin/event-storming-mcp.mjs", import.meta.url));

const TOOL_NAMES = [
  "add_connector",
  "add_frame",
  "add_item",
  "add_lane",
  "add_link",
  "add_pivotal_event",
  "add_stickies",
  "add_stickies_from_text",
  "add_sticky",
  "arrange_board",
  "compare_snapshots",
  "create_board",
  "delete_connector",
  "delete_frame",
  "delete_item",
  "delete_lane",
  "delete_snapshot",
  "delete_sticky",
  "export_canvas",
  "get_board_image",
  "get_board_report",
  "get_board_summary",
  "get_canvas_name",
  "get_changes",
  "get_format",
  "get_history",
  "get_phase",
  "get_snapshot",
  "get_sticky",
  "get_workshop",
  "import_canvas",
  "layout_items",
  "list_boards",
  "list_chat_people",
  "list_connectors",
  "list_conversations",
  "list_frames",
  "list_items",
  "list_lanes",
  "list_presence",
  "list_snapshots",
  "list_stickies",
  "list_tags",
  "mark_conversation_read",
  "open_board",
  "open_direct_conversation",
  "read_chat",
  "read_conversation",
  "save_snapshot",
  "search_board",
  "send_chat",
  "send_conversation_message",
  "set_canvas_name",
  "set_format",
  "set_phase",
  "set_pivotal_label",
  "set_table_cells",
  "update_connector",
  "update_frame",
  "update_item",
  "update_lane",
  "update_sticky",
  "upload_file",
];

interface JsonSchema {
  type?: string;
  properties?: Record<string, JsonSchema>;
  maxLength?: number;
  maximum?: number;
  minimum?: number;
  pattern?: string;
}

/** Counts how often `needle` occurs in `haystack`. */
function occurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

describe("event-storming-mcp bin", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h.stop();
  });

  it("REQ-004 AC-1: one command starts the server, which lists the 63 tools and edits the canvas", async () => {
    const canvas = h.fresh("bin");
    await h.claim(canvas);
    const token = await h.issue(canvas, "editor");
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [BIN_PATH],
      cwd: PACKAGE_DIR,
      env: childEnv({ EVENT_STORMING_URL: h.baseUrl, EVENT_STORMING_CANVAS: canvas, EVENT_STORMING_TOKEN: token }) as Record<
        string,
        string
      >,
      stderr: "pipe",
    });
    let stderr = "";
    transport.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    const client = new Client({ name: "bin-test", version: "0.0.0" });
    // The SDK reports each stdout line that fails to parse as JSON-RPC here.
    const protocolErrors: Error[] = [];
    client.onerror = (error) => protocolErrors.push(error);
    await client.connect(transport);

    try {
      expect(client.getServerVersion()).toMatchObject({ name: "event-storming", version: "0.12.0" });

      const { tools } = await client.listTools();
      expect(tools.map((tool) => tool.name).sort()).toEqual(TOOL_NAMES);
      for (const tool of tools) expect(tool.inputSchema.type).toBe("object");
      // Each input schema carries its limits (R-008).
      const byName = new Map(tools.map((tool) => [tool.name, tool.inputSchema as JsonSchema]));
      expect(byName.get("add_sticky")?.properties?.text?.maxLength).toBe(500);
      expect(byName.get("update_sticky")?.properties?.text?.maxLength).toBe(500);
      expect(byName.get("add_sticky")?.properties?.note?.maxLength).toBe(500);
      expect(byName.get("update_sticky")?.properties?.note?.maxLength).toBe(500);
      expect(byName.get("get_sticky")?.properties?.id?.pattern).toBeDefined();
      expect(byName.get("get_changes")?.properties?.waitMs?.maximum).toBeGreaterThan(0);
      expect(byName.get("get_changes")?.properties?.after?.minimum).toBe(0);
      expect(byName.get("get_history")?.properties?.before?.pattern).toBe("^[0-9]{1,19}$");
      expect(byName.get("get_history")?.properties?.limit?.maximum).toBe(100);

      const listed = (await client.callTool({ name: "list_stickies", arguments: {} })) as CallToolResult;
      expect(listed.isError).toBeFalsy();
      expect(listed.structuredContent).toEqual({ stickies: [] });

      const added = (await client.callTool({
        name: "add_sticky",
        arguments: { text: "From the bin", x: 10, y: 20 },
      })) as CallToolResult;
      expect(added.isError).toBeFalsy();
      expect(added.structuredContent).toMatchObject({ text: "From the bin", x: 10, y: 20 });

      const after = (await client.callTool({ name: "list_stickies", arguments: {} })) as CallToolResult;
      expect((after.structuredContent as { stickies: unknown[] }).stickies).toHaveLength(1);
    } finally {
      await client.close();
    }

    expect(protocolErrors).toEqual([]);
    expect(stderr).toContain('"event":"started"');
    expect(occurrences(stderr, token)).toBe(0);
  });

  it("REQ-004 AC-1: stdout holds only JSON-RPC lines and no token over all 28 tools", async () => {
    const canvas = h.fresh("bin-stdout");
    await h.claim(canvas);
    const sentinel = await h.issue(canvas, "editor");
    const transport = new RecordingStdioTransport(
      process.execPath,
      [BIN_PATH],
      childEnv({ EVENT_STORMING_URL: h.baseUrl, EVENT_STORMING_CANVAS: canvas, EVENT_STORMING_TOKEN: sentinel }),
    );
    const client = new Client({ name: "bin-stdout", version: "0.0.0" });
    await client.connect(transport);
    const results: CallToolResult[] = [];
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const result = (await client.callTool({ name, arguments: args })) as CallToolResult;
      results.push(result);
      return result;
    };

    try {
      const added = await call("add_sticky", { text: "Order placed", x: 1, y: 2 });
      const id = (added.structuredContent as { id: string }).id;
      await call("list_stickies");
      await call("get_sticky", { id });
      await call("update_sticky", { id, x: 5 });
      const exported = await call("export_canvas");
      await call("get_changes", { after: 0, waitMs: 1000 });
      await call("delete_sticky", { id });
      await call("import_canvas", { file: exported.structuredContent as Record<string, unknown> });
      await call("list_presence");
      await call("get_history", { limit: 2 });
      await call("set_phase", { phase: "software-design" });
      await call("get_phase");
      await call("set_format", { format: "process-modelling" });
      await call("get_format");
      await call("set_canvas_name", { name: "From the bin" });
      await call("get_canvas_name");
      await call("send_chat", { text: "Hello from the bin", x: 1, y: 2 });
      await call("read_chat", { x: 0, y: 0 });
      expect(results.map((result) => result.isError ?? false)).toEqual(new Array(18).fill(false));
    } finally {
      await client.close();
    }

    expect(transport.stdout.length).toBeGreaterThan(0);
    expect(transport.badLines).toEqual([]);
    for (const line of transport.stdout.split("\n").filter((entry) => entry !== "")) {
      expect(JSON.parse(line)).toMatchObject({ jsonrpc: "2.0" });
    }
    expect(occurrences(transport.stdout, sentinel)).toBe(0);
    expect(occurrences(transport.stderr, sentinel)).toBe(0);
    expect(occurrences(JSON.stringify(results), sentinel)).toBe(0);
  });
});
