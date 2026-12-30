import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { runTool } from "../result";
import { formatSchema, phaseSchema } from "../schemas";
import type { Disposer, ToolContext } from "../server";

/**
 * Registers `get_format` and `set_format` over the format route, and the deprecated `get_phase` and
 * `set_phase` over the old phase route (REQ-005, ADR-0024, ADR-0198). The book calls Big Picture,
 * Process Modelling, and Software Design formats, and keeps "phase" for stages of the business flow.
 */
export function registerPhaseTools(server: McpServer, ctx: ToolContext): Disposer {
  const { client } = ctx;

  server.registerTool(
    "get_format",
    {
      description:
        "Read the workshop format of the canvas: big-picture, process-modelling, or software-design. " +
        "A canvas with no stored format reads as big-picture. Returns { format }.",
      annotations: { readOnlyHint: true, openWorldHint: false },
      inputSchema: {},
    },
    () => runTool(ctx, "get_format", async () => (await client.request("GET", "/format")) as Record<string, unknown>),
  );

  server.registerTool(
    "set_format",
    {
      description:
        "Set the workshop format of the canvas. Every open browser sees the change. " +
        "The format guides the palette, the legend, and the guide steps and hints. The canvas refuses no sticky kind because of it. " +
        "Call it only when a person chooses the format. When every step of a format is done, suggest the next one instead. " +
        "Returns { format }.",
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      inputSchema: { format: formatSchema },
    },
    ({ format }) =>
      runTool(ctx, "set_format", async () => (await client.request("PUT", "/format", { format })) as Record<string, unknown>),
  );

  server.registerTool(
    "get_phase",
    {
      description:
        "Deprecated: use get_format. Reads the workshop format under its old name: big-picture, process-modelling, or software-design. " +
        "A canvas with no stored format reads as big-picture. Returns { phase }.",
      annotations: { readOnlyHint: true, openWorldHint: false },
      inputSchema: {},
    },
    () => runTool(ctx, "get_phase", async () => (await client.request("GET", "/phase")) as Record<string, unknown>),
  );

  server.registerTool(
    "set_phase",
    {
      description:
        "Deprecated: use set_format. Sets the workshop format under its old name. Every open browser sees the change. " +
        "The format guides the palette, the legend, and the guide steps and hints. The canvas refuses no sticky kind because of it. " +
        "Returns { phase }.",
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
      inputSchema: { phase: phaseSchema },
    },
    ({ phase }) =>
      runTool(ctx, "set_phase", async () => (await client.request("PUT", "/phase", { phase })) as Record<string, unknown>),
  );

  return () => {};
}
