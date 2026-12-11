import type { Config } from "./config";
import { staticTokenSource, type TokenSource } from "./tokenSource";

/**
 * A failed API call. The message reads `{status} {code}`, such as `403 read-only`.
 * A network failure reads `0 unreachable`.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(`${status} ${code}`);
    this.name = "ApiError";
  }
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiClient {
  /**
   * Calls a route under `/api/v1/canvases/{canvas}`, such as `/stickies`.
   * Resolves to the parsed JSON, or to undefined for a 204 answer. Rejects with an ApiError.
   */
  request: (method: HttpMethod, path: string, body?: unknown) => Promise<unknown>;
}

export interface ApiClientOptions extends Config {
  /** Replaces the global fetch, such as in a test that counts requests. */
  fetch?: typeof fetch;
  /** Hands out the token for each request. Defaults to the static config token (ADR-0034). */
  tokens?: TokenSource;
}

/** Reads the API error code from an error body, or `unknown-error` when it holds none. */
export function errorCode(text: string): string {
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // A body that is not JSON carries no error code.
  }
  return "unknown-error";
}

/** Calls the agent REST API with the token in the Authorization header only. */
export function createApiClient(options: ApiClientOptions): ApiClient {
  const send = options.fetch ?? fetch;
  const tokens = options.tokens ?? staticTokenSource(options.token);
  const base = `${options.url}/api/v1/canvases/${encodeURIComponent(options.canvas)}`;

  async function once(method: HttpMethod, path: string, body: unknown): Promise<unknown> {
    const headers: Record<string, string> = { Authorization: `Bearer ${await tokens.current()}` };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let response: Response;
    let text: string;
    try {
      response = await send(`${base}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      text = await response.text();
    } catch {
      // Drop the cause: a network error names no token, but it adds nothing for the agent.
      throw new ApiError(0, "unreachable");
    }
    if (!response.ok) throw new ApiError(response.status, errorCode(text));
    if (response.status === 204 || text === "") return undefined;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new ApiError(response.status, "invalid-response");
    }
  }

  return {
    async request(method, path, body) {
      try {
        return await once(method, path, body);
      } catch (error) {
        // An expired OIDC token renews once, then the call runs once more (ADR-0034).
        const expired = error instanceof ApiError && error.status === 401 && error.code === "invalid-token";
        if (!expired || !tokens.renewable || !(await tokens.renew())) throw error;
        return once(method, path, body);
      }
    },
  };
}
