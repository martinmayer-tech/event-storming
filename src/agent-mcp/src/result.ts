import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { ApiError } from "./apiClient";
import type { ToolContext } from "./server";

/** A tool result with the API JSON in `structuredContent` and a JSON text copy. */
export function successResult(value: Record<string, unknown>): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value) }], structuredContent: value };
}

/** A tool error with the text `{status} {error code}`. */
export function errorResult(text: string): CallToolResult {
  return { content: [{ type: "text", text }], isError: true };
}

/**
 * Runs one tool body. An ApiError becomes a tool error, and the log names the canvas,
 * the tool, and the code.
 */
export async function runTool(
  ctx: ToolContext,
  tool: string,
  body: () => Promise<Record<string, unknown>>,
): Promise<CallToolResult> {
  try {
    return successResult(await body());
  } catch (error) {
    const failure = error instanceof ApiError ? error : new ApiError(0, "internal-error");
    ctx.log({ event: "tool-error", canvas: ctx.config.canvas, tool, code: failure.code, status: failure.status });
    return errorResult(failure.message);
  }
}
