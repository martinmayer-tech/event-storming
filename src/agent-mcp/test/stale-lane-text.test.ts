// 0000192 REQ-005 (ADR-0202): no tool description, schema text, or doc still describes the removed
// Pivotal events lane, its header strip, or a dotted line (ADR-0199). The deprecated fields still work.
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, type ApiClient } from "../src/apiClient";
import { createMcpServer } from "../src/server";

/** Words that only the removed lane strip used. */
const STALE = [/pivotal events lane/i, /\bstrip\b/i, /dotted/i, /names? (its|the|a) phase/i, /phase name/i, /\btape\b/i];

let sdk: Client;
let close: () => Promise<void>;

beforeAll(async () => {
  const client: ApiClient = {
    request: async () => {
      throw new ApiError(400, "no-board");
    },
  };
  const mcp = createMcpServer({ config: { url: "http://127.0.0.1:1", canvas: "none", token: "esa_x" }, client, log: () => {} });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await mcp.server.connect(serverTransport);
  sdk = new Client({ name: "stale-test", version: "0.0.0" });
  await sdk.connect(clientTransport);
  close = async () => {
    await sdk.close();
    await mcp.close();
  };
});

afterAll(async () => {
  await close?.();
});

describe("0000192 REQ-005: no stale lane text", () => {
  it("no tool description or input schema names the removed lane, strip, or dotted line", async () => {
    const { tools } = await sdk.listTools();
    for (const tool of tools) {
      const text = `${tool.description ?? ""} ${JSON.stringify(tool.inputSchema)}`;
      for (const pattern of STALE) expect(text, `${tool.name} ${pattern}`).not.toMatch(pattern);
    }
  });

  it("the deprecated pivotalLabel and label fields stay in the schemas", async () => {
    const { tools } = await sdk.listTools();
    const fields = (name: string) => Object.keys((tools.find((tool) => tool.name === name)?.inputSchema.properties ?? {}) as object);
    expect(fields("update_sticky")).toContain("pivotalLabel");
    expect(fields("add_pivotal_event")).toContain("label");
    expect(fields("set_pivotal_label")).toContain("label");
    expect(JSON.stringify(tools.find((tool) => tool.name === "add_stickies")?.inputSchema)).toContain("pivotalLabel");
  });

  it("the MCP and API pages describe the dashed line, not the lane", () => {
    for (const file of ["../../../docs/agent-mcp.md", "../../../docs/agent-api.md"]) {
      const text = readFileSync(new URL(file, import.meta.url), "utf8");
      for (const pattern of STALE) expect(text, `${file} ${pattern}`).not.toMatch(pattern);
    }
  });
});
