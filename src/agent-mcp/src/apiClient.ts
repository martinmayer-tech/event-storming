import type { Config } from "./config";
import { staticTokenSource, type TokenSource } from "./tokenSource";

/**
 * A failed API call. The message reads `{status} {code}`, such as `403 read-only`.
 * A network failure reads `0 unreachable`. A call past the time limit reads `0 timeout` (ADR-0051).
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    /** The person who holds a sticky, from a 423 `sticky-locked` answer (ADR-0209). */
    readonly heldBy?: string,
    /** The broken rule, from a 400 `invalid-item` answer (ADR-0240). */
    readonly reason?: string,
  ) {
    super(`${status} ${code}`);
    this.name = "ApiError";
  }
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * The open board, shared by the API client and the tools (ADR-0194). Null means no open board.
 * Change it through `openBoard` so the change feed hears of it.
 */
export interface BoardRef {
  current: string | null;
}

/** What a canvas route answers while no board is open (ADR-0194). */
export const NO_BOARD = "no-board";
/** The log field `canvas` while no board is open. */
export const NO_BOARD_LOG = "none";

const boardListeners = new WeakMap<BoardRef, Set<(canvas: string) => void>>();

/** Makes `canvas` the open board and tells every listener of this reference (ADR-0194). */
export function openBoard(board: BoardRef, canvas: string): void {
  const changed = board.current !== canvas;
  board.current = canvas;
  if (!changed) return;
  for (const listener of [...(boardListeners.get(board) ?? [])]) listener(canvas);
}

/** Calls `listener` each time `openBoard` moves this reference to another board. Returns the unsubscribe. */
export function onBoardChange(board: BoardRef, listener: (canvas: string) => void): () => void {
  let listeners = boardListeners.get(board);
  if (!listeners) {
    listeners = new Set();
    boardListeners.set(board, listeners);
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The open board, or `none` for the log (ADR-0194). */
export function boardLabel(board: BoardRef | undefined, fallback?: string): string {
  return board ? (board.current ?? NO_BOARD_LOG) : (fallback ?? NO_BOARD_LOG);
}

export interface ApiClient {
  /**
   * Calls a route under `/api/v1/canvases/{canvas}`, such as `/stickies`.
   * Resolves to the parsed JSON, or to undefined for a 204 answer. Rejects with an ApiError.
   */
  request: (method: HttpMethod, path: string, body?: unknown) => Promise<unknown>;
  /**
   * Calls the root route `/api/v1/canvases`, which lists and creates the boards of a team token (ADR-0194).
   * Needs no open board. `createApiClient` always sets it. A fake client in a test may leave it out.
   */
  requestRoot?: (method: HttpMethod, body?: unknown) => Promise<unknown>;
  /** Calls a route under `/api/v1/canvases/{canvasId}` of the given board, open or not (ADR-0194). Set as above. */
  requestOn?: (canvasId: string, method: HttpMethod, path: string, body?: unknown) => Promise<unknown>;
  /**
   * Calls a `GET` route of the open board that answers bytes, such as `/image` (ADR-0203). Resolves to the
   * body and its content type. Rejects with an ApiError. `createApiClient` always sets it.
   */
  requestBytes?: (path: string) => Promise<{ contentType: string; bytes: Uint8Array }>;
  /**
   * Posts raw bytes to a route of the open board, such as `/files` (ADR-0252). Resolves to the parsed JSON.
   * Rejects with an ApiError. `createApiClient` always sets it.
   */
  requestUpload?: (path: string, bytes: Uint8Array) => Promise<unknown>;
  /**
   * Reads `GET /api/v1/version`, the product version and commit of the sync server, with no token
   * (0000213, ADR-0215). Resolves to undefined when the server is older or does not answer.
   */
  requestVersion?: () => Promise<ServerVersion | undefined>;
}

/** The version of the sync server, as `GET /api/v1/version` gives it. */
export interface ServerVersion {
  product: string;
  commit: string | null;
}

export interface ApiClientOptions extends Config {
  /** Replaces the global fetch, such as in a test that counts requests. */
  fetch?: typeof fetch;
  /** The open board, read at each request. Defaults to a fixed reference to `canvas` (ADR-0194). */
  board?: BoardRef;
  /** Hands out the token for each request. Defaults to the static config token (ADR-0034). */
  tokens?: TokenSource;
  /** The time limit of each call, from the request to the end of the body. Defaults to API_REQUEST_TIMEOUT_MS. */
  timeoutMs?: number;
}

/** A call to the sync server ends after this long (ADR-0051). 30 s leaves room for a 5 MiB import. */
export const API_REQUEST_TIMEOUT_MS = 30_000;

/** The longest holder name the client keeps, as the server stamps at most 64 characters. */
const MAX_HELD_BY_LENGTH = 64;

/** Reads the holder's name from a 423 `sticky-locked` body, or undefined (ADR-0209). */
export function errorHeldBy(text: string): string | undefined {
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null && "heldBy" in body && typeof body.heldBy === "string") {
      const name = Array.from(body.heldBy).slice(0, MAX_HELD_BY_LENGTH).join("");
      return name.length > 0 ? name : undefined;
    }
  } catch {
    // A body that is not JSON names nobody.
  }
  return undefined;
}

/** The longest rule text the client keeps from an error body. */
const MAX_REASON_LENGTH = 200;

/** Reads the broken rule from an error body, such as a 400 `invalid-item` answer, or undefined (ADR-0240). */
export function errorReason(text: string): string | undefined {
  try {
    const body: unknown = JSON.parse(text);
    if (typeof body === "object" && body !== null && "reason" in body && typeof body.reason === "string") {
      // eslint-disable-next-line no-control-regex
      const reason = Array.from(body.reason.replace(/[\u0000-\u001f\u007f]/g, " ")).slice(0, MAX_REASON_LENGTH).join("");
      return reason.length > 0 ? reason : undefined;
    }
  } catch {
    // A body that is not JSON names no rule.
  }
  return undefined;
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
  const root = `${options.url}/api/v1/canvases`;
  const board: BoardRef = options.board ?? { current: options.canvas ?? null };
  const timeoutMs = options.timeoutMs ?? API_REQUEST_TIMEOUT_MS;

  /** Sends one request and reads the whole body as bytes. A failed status rejects with its error code. */
  async function fetchBody(method: HttpMethod, url: string, body: unknown): Promise<{ response: Response; bytes: Uint8Array }> {
    const headers: Record<string, string> = { Authorization: `Bearer ${await tokens.current()}` };
    const raw = body instanceof Uint8Array;
    if (body !== undefined) headers["Content-Type"] = raw ? "application/octet-stream" : "application/json";
    let response: Response;
    let bytes: Uint8Array;
    // One signal covers the request and the body read, so a stalled answer ends too.
    const signal = AbortSignal.timeout(timeoutMs);
    try {
      response = await send(url, {
        method,
        headers,
        body: body === undefined ? undefined : raw ? body : JSON.stringify(body),
        signal,
      });
      bytes = new Uint8Array(await response.arrayBuffer());
    } catch {
      // Drop the cause: a network error names no token, but it adds nothing for the agent.
      throw new ApiError(0, signal.aborted ? "timeout" : "unreachable");
    }
    if (!response.ok) {
      const text = new TextDecoder().decode(bytes);
      throw new ApiError(response.status, errorCode(text), errorHeldBy(text), errorReason(text));
    }
    return { response, bytes };
  }

  async function once(method: HttpMethod, url: string, body: unknown): Promise<unknown> {
    const { response, bytes } = await fetchBody(method, url, body);
    const text = new TextDecoder().decode(bytes);
    if (response.status === 204 || text === "") return undefined;
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new ApiError(response.status, "invalid-response");
    }
  }

  async function renewing<T>(attempt: () => Promise<T>): Promise<T> {
    try {
      return await attempt();
    } catch (error) {
      // An expired OIDC token renews once, then the call runs once more (ADR-0034).
      const expired = error instanceof ApiError && error.status === 401 && error.code === "invalid-token";
      if (!expired || !tokens.renewable || !(await tokens.renew())) throw error;
      return attempt();
    }
  }

  const call = (method: HttpMethod, url: string, body: unknown): Promise<unknown> => renewing(() => once(method, url, body));

  const canvasUrl = (canvasId: string, path: string) => `${root}/${encodeURIComponent(canvasId)}${path}`;

  return {
    async request(method, path, body) {
      // The board is read per request, so open_board moves every later call (ADR-0194).
      const canvas = board.current;
      if (canvas === null) throw new ApiError(400, NO_BOARD);
      return call(method, canvasUrl(canvas, path), body);
    },
    requestRoot: (method, body) => call(method, root, body),
    requestOn: (canvasId, method, path, body) => call(method, canvasUrl(canvasId, path), body),
    async requestVersion() {
      try {
        const response = await send(`${options.url}/api/v1/version`, { signal: AbortSignal.timeout(timeoutMs) });
        if (!response.ok) return undefined;
        const body: unknown = await response.json();
        if (typeof body !== "object" || body === null) return undefined;
        const { product, commit } = body as Record<string, unknown>;
        if (typeof product !== "string" || (commit !== null && typeof commit !== "string")) return undefined;
        return { product: product.slice(0, 40), commit: commit === null ? null : commit.slice(0, 40) };
      } catch {
        return undefined;
      }
    },
    async requestUpload(path, bytes) {
      const canvas = board.current;
      if (canvas === null) throw new ApiError(400, NO_BOARD);
      return call("POST", canvasUrl(canvas, path), bytes);
    },
    async requestBytes(path) {
      const canvas = board.current;
      if (canvas === null) throw new ApiError(400, NO_BOARD);
      const { response, bytes } = await renewing(() => fetchBody("GET", canvasUrl(canvas, path), undefined));
      return { contentType: response.headers.get("content-type") ?? "", bytes };
    },
  };
}

/** The item routes of ADR-0240, under the open board. */
const itemPath = (id = "") => (id === "" ? "/items" : `/items/${encodeURIComponent(id)}`);

/** Lists the items of the open board, bottom to top. */
export async function listItems(client: ApiClient): Promise<unknown[]> {
  return (await client.request("GET", itemPath())) as unknown[];
}

/** Adds one item and resolves to the stored item. */
export async function addItem(client: ApiClient, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  return (await client.request("POST", itemPath(), body)) as Record<string, unknown>;
}

/** Changes one item and resolves to the item after the change. */
export async function updateItem(client: ApiClient, id: string, patch: Record<string, unknown>): Promise<Record<string, unknown>> {
  return (await client.request("PATCH", itemPath(id), patch)) as Record<string, unknown>;
}

/** Deletes one item. */
export async function deleteItem(client: ApiClient, id: string): Promise<void> {
  await client.request("DELETE", itemPath(id));
}
