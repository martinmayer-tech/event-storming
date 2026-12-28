// 0000191 REQ-005 AC-5: a board token on a team-only tool gets an error that names the team token
// and the Agent tokens page (ADR-0197).
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, type ApiClient } from "../src/apiClient";
import { TEAM_TOKEN_HINT } from "../src/result";
import { createMcpServer } from "../src/server";
import { resultText, startHarness, type Harness } from "./harness";

const HINT =
  "This tool needs a team agent token. A team owner or admin creates one on the Agent tokens page of the team " +
  "(Team, then Agent tokens). The current token belongs to one board.";

describe("0000191 REQ-005 AC-5: the team token error", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("exports the hint the tools give", () => {
    expect(TEAM_TOKEN_HINT).toBe(HINT);
  });

  it("list_boards and create_board with a board token name the team token and the Agent tokens page", async () => {
    const canvas = h.fresh("team-hint");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    for (const tool of ["list_boards", "create_board"]) {
      const result = await mcp.call(tool);
      expect(result.isError, tool).toBe(true);
      const text = resultText(result);
      expect(text, tool).toContain("403 team-token-required");
      expect(text, tool).toContain(HINT);
    }
    // The log keeps the plain code.
    expect(mcp.logs.filter((event) => event.event === "tool-error").map((event) => event.code)).toEqual([
      "team-token-required",
      "team-token-required",
    ]);
  });

  it("an older server's human-only answer on list_boards and create_board gets the same hint", async () => {
    const fake: ApiClient = {
      request: async () => {
        throw new ApiError(403, "human-only");
      },
      requestRoot: async () => {
        throw new ApiError(403, "human-only");
      },
      requestOn: async () => {
        throw new ApiError(403, "human-only");
      },
    };
    const mcp = createMcpServer({ config: { url: "http://127.0.0.1:1", canvas: "b", token: "esa_x" }, client: fake, log: () => {} });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    const client = new Client({ name: "hint-test", version: "0.0.0" });
    await client.connect(clientTransport);
    try {
      for (const tool of ["list_boards", "create_board"]) {
        const result = (await client.callTool({ name: tool, arguments: {} })) as CallToolResult;
        expect(resultText(result), tool).toContain(HINT);
      }
      // Other tools keep the plain code.
      const other = (await client.callTool({ name: "list_stickies", arguments: {} })) as CallToolResult;
      expect(resultText(other)).toBe("403 human-only");
    } finally {
      await client.close();
      await mcp.close();
    }
  });
});
