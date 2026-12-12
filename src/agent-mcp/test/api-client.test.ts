import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { API_REQUEST_TIMEOUT_MS, ApiError, createApiClient } from "../src/apiClient";

const TOKEN = "esa_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ";

interface Seen {
  method: string;
  url: string;
  authorization: string | undefined;
  contentType: string | undefined;
  body: string;
}

interface Reply {
  status: number;
  body?: string;
}

describe("req-001-mcp-sticky-tools: API client", () => {
  let server: Server;
  let baseUrl: string;
  const seen: Seen[] = [];
  let reply: Reply = { status: 200, body: "{}" };

  function readBody(request: IncomingMessage): Promise<string> {
    return new Promise((resolve) => {
      let body = "";
      request.setEncoding("utf8");
      request.on("data", (chunk: string) => (body += chunk));
      request.on("end", () => resolve(body));
    });
  }

  beforeAll(async () => {
    server = createServer(async (request, response) => {
      seen.push({
        method: request.method ?? "",
        url: request.url ?? "",
        authorization: request.headers.authorization,
        contentType: request.headers["content-type"],
        body: await readBody(request),
      });
      response.writeHead(reply.status, { "Content-Type": "application/json" });
      response.end(reply.body);
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    seen.length = 0;
    reply = { status: 200, body: "{}" };
  });

  const client = () => createApiClient({ url: baseUrl, canvas: "team-board", token: TOKEN });

  it("sends the token in the Authorization header only, under the canvas path", async () => {
    reply = { status: 200, body: "[]" };
    expect(await client().request("GET", "/stickies")).toEqual([]);
    expect(seen).toEqual([
      {
        method: "GET",
        url: "/api/v1/canvases/team-board/stickies",
        authorization: `Bearer ${TOKEN}`,
        contentType: undefined,
        body: "",
      },
    ]);
  });

  it("sends a JSON body with its content type", async () => {
    reply = { status: 201, body: '{"id":"a"}' };
    expect(await client().request("POST", "/stickies", { text: "a", x: 1, y: 2 })).toEqual({ id: "a" });
    expect(seen[0]).toMatchObject({
      method: "POST",
      contentType: "application/json",
      body: '{"text":"a","x":1,"y":2}',
    });
  });

  it("returns undefined for a 204 answer", async () => {
    reply = { status: 204 };
    expect(await client().request("DELETE", "/stickies/x")).toBeUndefined();
  });

  it("maps an API error body to {status} {code}", async () => {
    reply = { status: 403, body: '{"error":"read-only"}' };
    const error = await client()
      .request("POST", "/stickies", {})
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 403, code: "read-only", message: "403 read-only" });
  });

  it("maps an error answer with no error code to {status} unknown-error", async () => {
    reply = { status: 502, body: "<html>bad gateway</html>" };
    await expect(client().request("GET", "/stickies")).rejects.toMatchObject({
      message: "502 unknown-error",
    });
  });

  it("maps a success answer that is not JSON to {status} invalid-response", async () => {
    reply = { status: 200, body: "not json" };
    await expect(client().request("GET", "/stickies")).rejects.toMatchObject({
      message: "200 invalid-response",
    });
  });

  it("maps a network failure to 0 unreachable", async () => {
    const offline = createApiClient({ url: "http://127.0.0.1:1", canvas: "team-board", token: TOKEN });
    const error = await offline.request("GET", "/stickies").catch((caught: unknown) => caught);
    expect(error).toMatchObject({ status: 0, code: "unreachable", message: "0 unreachable" });
    expect(JSON.stringify(error)).not.toContain(TOKEN);
    expect(String((error as Error).stack)).not.toContain(TOKEN);
  });
});

describe("0000037 REQ-001 request timeout (ADR-0051)", () => {
  let server: Server;
  let baseUrl: string;
  /** Sends headers and part of the body for paths under /half, and nothing else for any other path. */
  beforeAll(async () => {
    server = createServer((request, response) => {
      if (request.url?.includes("/half")) {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.write('{"partial":');
      }
      // Never ends the response.
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function failure(promise: Promise<unknown>): Promise<ApiError> {
    try {
      await promise;
    } catch (error) {
      if (error instanceof ApiError) return error;
      throw error;
    }
    throw new Error("the call resolved");
  }

  it("AC-1: a server that never answers ends the call with 0 timeout at the limit", async () => {
    const client = createApiClient({ url: baseUrl, canvas: "team-board", token: TOKEN, timeoutMs: 300 });
    const started = Date.now();
    const error = await failure(client.request("GET", "/stickies"));
    expect(error.message).toBe("0 timeout");
    expect(Date.now() - started).toBeGreaterThanOrEqual(290);
    expect(Date.now() - started).toBeLessThan(1_300);
  });

  it("AC-1: a body that stops part way ends with 0 timeout", async () => {
    const client = createApiClient({ url: baseUrl, canvas: "team-board", token: TOKEN, timeoutMs: 300 });
    expect((await failure(client.request("GET", "/half"))).message).toBe("0 timeout");
  });

  it("AC-2: a refused connection keeps 0 unreachable", async () => {
    const client = createApiClient({ url: "http://127.0.0.1:9", canvas: "team-board", token: TOKEN, timeoutMs: 300 });
    expect((await failure(client.request("GET", "/stickies"))).message).toBe("0 unreachable");
  });

  it("the limit defaults to 30 s", () => {
    expect(API_REQUEST_TIMEOUT_MS).toBe(30_000);
  });
});
