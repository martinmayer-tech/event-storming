import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { DEFAULT_CANVAS_NAME, DEFAULT_FORMAT } from "@event-storming/board-model";
import { CanvasLimitError, type AccessStore, type OpenableCanvas } from "./access";
import {
  AGENT_TOKEN_PATTERN,
  MAX_TEAM_TOKEN_BOARDS,
  type AgentTokenStore,
  type VerifiedAgentToken,
} from "./agentTokens";
import { agentSubject, ApiError, bearerToken, readJsonBody, type CallerResolver } from "./api";
import { InvalidTokenError } from "./auth";
import type { Logger, RequestHandler } from "./index";
import type { CallLimiter } from "./rateLimit";
import type { CanvasSummaryReader } from "./storage";
import { refuseUpload } from "./uploadDrain";

/** The path of the list route (ADR-0181). */
export const CANVAS_LIST_PATH = "/api/v1/canvases";

export interface CanvasListHandlerOptions {
  callLimiter: CallLimiter;
  accessStore: AccessStore;
  summaries: CanvasSummaryReader;
  resolveCaller: CallerResolver;
  /** Checks team tokens, which create boards and list them (ADR-0194). */
  agentTokens: AgentTokenStore;
  allowedOrigins: readonly string[];
  isAllowedOrigin: (origin: string | undefined, allowed: readonly string[]) => boolean;
  log: Logger;
}

/** One entry of the list, as the route answers it. */
export interface CanvasListEntry {
  canvasId: string;
  name: string;
  role: "owner" | "editor" | "viewer";
  /** The workshop format (ADR-0198). */
  format: string;
  /** The deprecated copy of format, for clients from before ADR-0198. */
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
 * (ADR-0181). A canvas token belongs to one canvas, so the list refuses it. A team token lists the
 * boards it created, and `POST /api/v1/canvases` lets it create one (ADR-0194).
 */
export function createCanvasListHandler(options: CanvasListHandlerOptions): RequestHandler {
  const { accessStore, summaries, resolveCaller, allowedOrigins, log } = options;

  function send(response: ServerResponse, status: number, body: unknown, headers: Record<string, string>): void {
    response.writeHead(status, { ...headers, "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  }

  /** The grant of an `esa_` token. Refuses an unknown or ended token with 401. */
  async function verifyAgent(token: string, route: string): Promise<VerifiedAgentToken> {
    // A store failure rejects with its own error and ends as a 500. The store has logged its code.
    const grant = await options.agentTokens.verify(token);
    if (!grant) {
      // Never log the token.
      log({ event: "rejected", route, reason: "invalid-token" });
      throw new ApiError(401, "invalid-token");
    }
    return grant;
  }

  /** Builds the list entries of the openable canvases, last change first. */
  async function entriesOf(openable: OpenableCanvas[], role?: CanvasListEntry["role"]): Promise<CanvasListEntry[]> {
    const stored = await summaries.read(openable.map((canvas) => canvas.canvasId));
    const entries = openable.map((canvas): CanvasListEntry => {
      const summary = stored.get(canvas.canvasId);
      return {
        canvasId: canvas.canvasId,
        name: summary?.name ?? DEFAULT_CANVAS_NAME,
        role: role ?? canvas.role,
        format: summary?.phase ?? DEFAULT_FORMAT,
        phase: summary?.phase ?? DEFAULT_FORMAT,
        changedAt: (summary?.changedAt ?? canvas.createdAt).toISOString(),
        preview: summary?.preview ?? [],
        invited: role === undefined ? canvas.invited : false,
      };
    });
    // ISO times in UTC sort as text.
    return entries.sort((a, b) => b.changedAt.localeCompare(a.changedAt) || a.canvasId.localeCompare(b.canvasId));
  }

  /** The boards a team token created, with the token's role on each (ADR-0194). */
  async function listForTeamToken(grant: VerifiedAgentToken): Promise<CanvasListEntry[]> {
    if (!options.callLimiter.take(agentSubject(grant.tokenId), false)) throw new ApiError(429, "rate-limited");
    const boards = new Set(grant.canvases);
    // The issuer owns each board the token created, so their list holds the claim times.
    const owned = await accessStore.canvasesOf({ subject: grant.createdBy, emailVerified: false });
    return entriesOf(
      owned.filter((canvas) => boards.has(canvas.canvasId)),
      grant.role,
    );
  }

  async function list(request: IncomingMessage): Promise<CanvasListEntry[]> {
    const token = bearerToken(request);
    if (AGENT_TOKEN_PATTERN.test(token)) {
      const grant = await verifyAgent(token, "listCanvases");
      // A board token belongs to one board, so the error names the token it lacks (ADR-0197).
      if (grant.scope !== "team") throw new ApiError(403, "team-token-required");
      return listForTeamToken(grant);
    }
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
    return entriesOf(await accessStore.canvasesOf(caller.verified));
  }

  /** Reads an optional create body. Only no body or an empty JSON object passes. */
  async function readCreateBody(request: IncomingMessage): Promise<void> {
    const length = request.headers["content-length"];
    const chunked = request.headers["transfer-encoding"] !== undefined;
    if ((length === undefined || length === "0") && !chunked) return;
    let body: unknown;
    try {
      body = await readJsonBody(request);
    } catch (error) {
      if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, "invalid-body");
      throw error;
    }
    if (typeof body !== "object" || body === null || Array.isArray(body) || Object.keys(body).length > 0) {
      throw new ApiError(400, "invalid-body");
    }
  }

  /**
   * Creates a board for a team token (ADR-0194). The issuer owns it, and the token works on it with
   * its own role. A person gets 403 `team-token-only`, and a canvas token gets 403 `team-token-required`.
   */
  async function create(request: IncomingMessage): Promise<{ canvasId: string; name: string; role: string }> {
    const token = bearerToken(request);
    if (!AGENT_TOKEN_PATTERN.test(token)) {
      try {
        await resolveCaller(token, "create");
      } catch (error) {
        if (!(error instanceof InvalidTokenError)) throw error;
        log({ event: "rejected", route: "createCanvas", reason: "invalid-token" });
        throw new ApiError(401, "invalid-token");
      }
      throw new ApiError(403, "team-token-only");
    }
    const grant = await verifyAgent(token, "createCanvas");
    if (grant.scope !== "team") throw new ApiError(403, "team-token-required");
    if (grant.role === "viewer") throw new ApiError(403, "read-only");
    if (!options.callLimiter.take(agentSubject(grant.tokenId), true)) throw new ApiError(429, "rate-limited");
    await readCreateBody(request);
    if (grant.canvases.length >= MAX_TEAM_TOKEN_BOARDS) throw new ApiError(409, "board-limit");
    const canvasId = randomUUID();
    try {
      // The claim makes the issuer the owner. The owner cap applies to them.
      await accessStore.resolveRole(canvasId, { subject: grant.createdBy, emailVerified: false });
    } catch (error) {
      if (error instanceof CanvasLimitError) throw new ApiError(409, "canvas-limit");
      throw error;
    }
    // A revocation or a full token meanwhile would leave the issuer an empty board, so the server
    // deletes the claim and reports which of the two happened (ADR-0195).
    if (!(await options.agentTokens.addCanvas(grant.tokenId, canvasId))) {
      await accessStore.releaseClaim(canvasId, grant.createdBy);
      if (!(await options.agentTokens.verify(token))) {
        log({ event: "rejected", route: "createCanvas", reason: "invalid-token" });
        throw new ApiError(401, "invalid-token");
      }
      throw new ApiError(409, "board-limit");
    }
    log({ event: "canvas-created", canvasId, tokenId: grant.tokenId, subject: grant.createdBy });
    return { canvasId, name: DEFAULT_CANVAS_NAME, role: grant.role };
  }

  return async (request, response) => {
    const path = (request.url ?? "").split("?")[0] ?? "";
    // A preflight, or another method, passes on to the sharing API, which answers both.
    const method = request.method;
    if (path !== CANVAS_LIST_PATH || (method !== "GET" && method !== "POST")) return false;
    const route = method === "GET" ? "listCanvases" : "createCanvas";

    const origin = request.headers.origin;
    if (!options.isAllowedOrigin(origin, allowedOrigins)) {
      // Never log the header value: a foreign page chose it.
      log({ event: "rejected", route, reason: "origin" });
      send(response, 403, { error: "origin" }, {});
      return true;
    }
    const cors: Record<string, string> =
      origin === undefined ? {} : { "Access-Control-Allow-Origin": origin, Vary: "Origin" };
    try {
      if (method === "GET") send(response, 200, { canvases: await list(request) }, cors);
      else send(response, 201, await create(request), cors);
    } catch (error) {
      if (error instanceof ApiError) {
        const answer = { error: error.code };
        if (error.code === "body-too-large") await refuseUpload(request, response, error.status, answer, cors);
        else send(response, error.status, answer, cors);
      } else {
        // A store has logged its own storage-error code.
        log({ event: "api-error", route });
        send(response, 500, { error: "server-error" }, cors);
      }
    }
    return true;
  };
}
