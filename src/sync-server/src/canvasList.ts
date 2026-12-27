import type { IncomingMessage, ServerResponse } from "node:http";
import { DEFAULT_CANVAS_NAME, DEFAULT_PHASE } from "@event-storming/board-model";
import type { AccessStore } from "./access";
import { AGENT_TOKEN_PATTERN } from "./agentTokens";
import { ApiError, bearerToken, type CallerResolver } from "./api";
import { InvalidTokenError } from "./auth";
import type { Logger, RequestHandler } from "./index";
import type { CallLimiter } from "./rateLimit";
import type { CanvasSummaryReader } from "./storage";

/** The path of the list route (ADR-0181). */
export const CANVAS_LIST_PATH = "/api/v1/canvases";

export interface CanvasListHandlerOptions {
  callLimiter: CallLimiter;
  accessStore: AccessStore;
  summaries: CanvasSummaryReader;
  resolveCaller: CallerResolver;
  allowedOrigins: readonly string[];
  isAllowedOrigin: (origin: string | undefined, allowed: readonly string[]) => boolean;
  log: Logger;
}

/** One entry of the list, as the route answers it. */
export interface CanvasListEntry {
  canvasId: string;
  name: string;
  role: "owner" | "editor" | "viewer";
  phase: string;
  /** ISO 8601: the last change of the stored canvas, or the claim when nothing is stored yet. */
  changedAt: string;
  /** Up to six sticky kinds, from left to right on the board. */
  preview: string[];
  /** True for a pending invite, which the first visit accepts. */
  invited: boolean;
}

/**
 * Serves `GET /api/v1/canvases`: the canvases the signed-in person can open, last change first
 * (ADR-0181). Agent tokens belong to one canvas, so the route refuses them.
 */
export function createCanvasListHandler(options: CanvasListHandlerOptions): RequestHandler {
  const { accessStore, summaries, resolveCaller, allowedOrigins, log } = options;

  function send(response: ServerResponse, status: number, body: unknown, headers: Record<string, string>): void {
    response.writeHead(status, { ...headers, "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  }

  async function list(request: IncomingMessage): Promise<CanvasListEntry[]> {
    const token = bearerToken(request);
    if (AGENT_TOKEN_PATTERN.test(token)) throw new ApiError(403, "human-only");
    let caller;
    try {
      caller = await resolveCaller(token, "list");
    } catch (error) {
      if (!(error instanceof InvalidTokenError)) throw error;
      // Never log the token.
      log({ event: "rejected", route: "listCanvases", reason: "invalid-token" });
      throw new ApiError(401, "invalid-token");
    }
    if (caller.kind !== "human") throw new ApiError(403, "human-only");
    if (!options.callLimiter.take(caller.subject, false)) throw new ApiError(429, "rate-limited");
    const openable = await accessStore.canvasesOf(caller.verified);
    const stored = await summaries.read(openable.map((canvas) => canvas.canvasId));
    const entries = openable.map((canvas): CanvasListEntry => {
      const summary = stored.get(canvas.canvasId);
      return {
        canvasId: canvas.canvasId,
        name: summary?.name ?? DEFAULT_CANVAS_NAME,
        role: canvas.role,
        phase: summary?.phase ?? DEFAULT_PHASE,
        changedAt: (summary?.changedAt ?? canvas.createdAt).toISOString(),
        preview: summary?.preview ?? [],
        invited: canvas.invited,
      };
    });
    // ISO times in UTC sort as text.
    return entries.sort((a, b) => b.changedAt.localeCompare(a.changedAt) || a.canvasId.localeCompare(b.canvasId));
  }

  return async (request, response) => {
    const path = (request.url ?? "").split("?")[0] ?? "";
    // A preflight, or another method, passes on to the sharing API, which answers both.
    if (path !== CANVAS_LIST_PATH || request.method !== "GET") return false;

    const origin = request.headers.origin;
    if (!options.isAllowedOrigin(origin, allowedOrigins)) {
      // Never log the header value: a foreign page chose it.
      log({ event: "rejected", route: "listCanvases", reason: "origin" });
      send(response, 403, { error: "origin" }, {});
      return true;
    }
    const cors: Record<string, string> =
      origin === undefined ? {} : { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
    try {
      send(response, 200, { canvases: await list(request) }, cors);
    } catch (error) {
      if (error instanceof ApiError) {
        send(response, error.status, { error: error.code }, cors);
      } else {
        // A store has logged its own storage-error code.
        log({ event: "api-error", route: "listCanvases" });
        send(response, 500, { error: "server-error" }, cors);
      }
    }
    return true;
  };
}
