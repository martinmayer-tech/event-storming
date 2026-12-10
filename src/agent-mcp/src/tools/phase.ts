import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { runTool } from "../result";
import { phaseSchema } from "../schemas";
import type { Disposer, ToolContext } from "../server";

/** Registers `get_phase` and `set_phase` over the phase route (REQ-005, ADR-0024). */
export function registerPhaseTools(server: McpServer, ctx: ToolContext): Disposer {
  const { client } = ctx;

  server.registerTool(
    "get_phase",
    {
      description:
        "Read the EventStorming phase of the canvas: big-picture, process-modelling, or software-design. " +
        "A canvas with no stored phase reads as big-picture. Returns { phase }.",
      annotations: { readOnlyHint: true, openWorldHint: false },
      inputSchema: {},
    },
    () => runTool(ctx, "get_phase", async () => (await client.request("GET", "/phase")) as Record<string, unknown>),
  );

  server.registerTool(
    "set_phase",
    {
      description:
        "Set the EventStorming phase of the canvas. Every open browser sees the change. " +
        "The phase guides the palette and legend only. The canvas refuses no sticky kind because of it. " +
        "Returns { phase }.",
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      inputSchema: { phase: phaseSchema },
    },
    ({ phase }) =>
      runTool(ctx, "set_phase", async () => (await client.request("PUT", "/phase", { phase })) as Record<string, unknown>),
  );

  return () => {};
}
