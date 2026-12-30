// 0000206 REQ-004 AC-2 (ADR-0209): a write on a sticky that a person holds in the app gets a tool error
// that names the holder and tells the agent to try again later.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { describe, expect, it } from "vitest";
import { ApiError, createApiClient, errorHeldBy, type ApiClient } from "../src/apiClient";
import { lockedHint } from "../src/result";
import { createMcpServer } from "../src/server";
import { resultText } from "./harness";

const STICKY = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("0000206 REQ-004 AC-2: the sticky lock error", () => {
  it("reads the holder from a 423 body, and nobody from any other body", async () => {
    expect(errorHeldBy(JSON.stringify({ error: "sticky-locked", heldBy: "Olive" }))).toBe("Olive");
    expect(errorHeldBy(JSON.stringify({ error: "sticky-locked", heldBy: "x".repeat(100) }))).toBe("x".repeat(64));
    expect(errorHeldBy(JSON.stringify({ error: "sticky-locked", heldBy: "" }))).toBeUndefined();
    expect(errorHeldBy("not json")).toBeUndefined();
    const client = createApiClient({
      url: "http://sync.test",
      canvas: "b",
      token: "esa_x",
      fetch: async () => new Response(JSON.stringify({ error: "sticky-locked", heldBy: "Olive" }), { status: 423 }),
    });
    await expect(client.request("PATCH", `/stickies/${STICKY}`, { text: "x" })).rejects.toMatchObject({
      status: 423,
      code: "sticky-locked",
      heldBy: "Olive",
      message: "423 sticky-locked",
    });
  });

  it("update_sticky and delete_sticky name the holder, quote the name, and say to try again", async () => {
    const fail = async (): Promise<never> => {
      throw new ApiError(423, "sticky-locked", "Olive");
    };
    const fake: ApiClient = { request: fail, requestRoot: fail, requestOn: fail };
    const logs: Record<string, unknown>[] = [];
    const mcp = createMcpServer({ config: { url: "http://127.0.0.1:1", canvas: "b", token: "esa_x" }, client: fake, log: (event) => logs.push(event) });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    const client = new Client({ name: "lock-test", version: "0.0.0" });
    await client.connect(clientTransport);
    try {
      for (const [tool, args] of [
        ["update_sticky", { id: STICKY, text: "Changed" }],
        ["delete_sticky", { id: STICKY }],
      ] as const) {
        const result = (await client.callTool({ name: tool, arguments: args })) as CallToolResult;
        expect(result.isError, tool).toBe(true);
        expect(resultText(result), tool).toBe(`423 sticky-locked. ${lockedHint("Olive")}`);
      }
      expect(lockedHint("Olive")).toContain('The person named "Olive" is editing or moving this sticky in the app');
      expect(lockedHint("Olive")).toContain("Wait a few seconds, then try again");
      expect(lockedHint(undefined)).toMatch(/^Another person is editing/);
      // The log keeps the code and never the name.
      expect(logs.filter((event) => event.event === "tool-error")).toEqual([
        expect.objectContaining({ code: "sticky-locked", status: 423 }),
        expect.objectContaining({ code: "sticky-locked", status: 423 }),
      ]);
      expect(JSON.stringify(logs)).not.toContain("Olive");
      const tools = await client.listTools();
      for (const name of ["update_sticky", "delete_sticky"]) {
        expect(tools.tools.find((tool) => tool.name === name)?.description).toContain("423 sticky-locked");
      }
    } finally {
      await client.close();
      await mcp.close();
    }
  });
});
