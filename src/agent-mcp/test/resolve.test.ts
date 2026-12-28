// 0000186 REQ-003: the MCP server finds the sync server from the web address at start (ADR-0196).
import { describe, expect, it } from "vitest";
import { normaliseAddress } from "../src/config";
import { ResolveError, resolveServiceUrl } from "../src/resolve";

const HEALTHY = { status: 200, type: "application/json", body: JSON.stringify({ status: "ok" }) };
// nginx answers every unknown path with the page, so a web host's /health is HTML with status 200.
const PAGE = { status: 200, type: "text/html", body: "<!doctype html><html></html>" };
const MISSING = { status: 404, type: "text/plain", body: "not found" };

interface Reply {
  status: number;
  type: string;
  body: string;
}

function discovery(apiUrl: string, apiVersion = "v1"): Reply {
  return {
    status: 200,
    type: "application/json",
    body: JSON.stringify({ service: "event-storming", apiVersion, apiUrl, syncUrl: apiUrl.replace(/^http/, "ws") }),
  };
}

/** A fetch that answers from a table and records every request with its headers. Unknown URLs fail as a network error. */
function fakeNet(table: Record<string, Reply>) {
  const requests: { url: string; headers: Headers }[] = [];
  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    requests.push({ url, headers: new Headers(init?.headers) });
    const reply = table[url];
    if (reply === undefined) throw new TypeError("fetch failed");
    return new Response(reply.body, { status: reply.status, headers: { "Content-Type": reply.type } });
  }) as typeof fetch;
  return { fetcher, requests };
}

/** The production layout of an app at event-storming.domain.com (deploy/server/Caddyfile). */
const PRODUCTION: Record<string, Reply> = {
  "https://event-storming.domain.com/health": PAGE,
  "https://event-storming.domain.com/.well-known/event-storming.json": discovery("https://sync.event-storming.domain.com"),
  "https://sync.event-storming.domain.com/health": HEALTHY,
};

/** The local layout: the web dev server on 5173 and the sync server on 1234. */
const LOCAL: Record<string, Reply> = {
  "http://localhost:5173/health": PAGE,
  "http://localhost:5173/.well-known/event-storming.json": discovery("http://localhost:1234"),
  "http://localhost:1234/health": HEALTHY,
  "http://127.0.0.1:1234/health": HEALTHY,
};

describe("req-003-resolve-sync-url (0000186)", () => {
  it.each([
    "event-storming.domain.com",
    "sync.event-storming.domain.com",
    "https://event-storming.domain.com",
    "https://sync.event-storming.domain.com",
  ])("AC-1: the form %s resolves to https://sync.event-storming.domain.com", async (value) => {
    const { fetcher } = fakeNet(PRODUCTION);
    const resolved = await resolveServiceUrl(normaliseAddress(value), { fetch: fetcher });
    expect(resolved.url).toBe("https://sync.event-storming.domain.com");
  });

  it.each([
    ["localhost:1234", "http://localhost:1234"],
    ["127.0.0.1:1234", "http://127.0.0.1:1234"],
    ["http://localhost:1234", "http://localhost:1234"],
    ["localhost:5173", "http://localhost:1234"],
  ])("AC-1: the local form %s resolves to %s", async (value, url) => {
    const { fetcher } = fakeNet(LOCAL);
    expect((await resolveServiceUrl(normaliseAddress(value), { fetch: fetcher })).url).toBe(url);
  });

  it("AC-2: a sync address that answers health is used as is, with no discovery request", async () => {
    const { fetcher, requests } = fakeNet(PRODUCTION);
    const resolved = await resolveServiceUrl("https://sync.event-storming.domain.com", { fetch: fetcher });
    expect(resolved).toEqual({ url: "https://sync.event-storming.domain.com", via: "address" });
    expect(requests.map((r) => r.url)).toEqual(["https://sync.event-storming.domain.com/health"]);
  });

  it("AC-2: a web address follows the discovery file and checks the sync server's health", async () => {
    const { fetcher, requests } = fakeNet(PRODUCTION);
    const resolved = await resolveServiceUrl("https://event-storming.domain.com", { fetch: fetcher });
    expect(resolved).toEqual({ url: "https://sync.event-storming.domain.com", via: "discovery" });
    expect(requests.map((r) => r.url)).toEqual([
      "https://event-storming.domain.com/health",
      "https://event-storming.domain.com/.well-known/event-storming.json",
      "https://sync.event-storming.domain.com/health",
    ]);
  });

  it("AC-2: with no discovery file the server tries sync plus the host", async () => {
    const { fetcher } = fakeNet({
      "https://event-storming.domain.com/health": PAGE,
      "https://event-storming.domain.com/.well-known/event-storming.json": PAGE,
      "https://sync.event-storming.domain.com/health": HEALTHY,
    });
    expect(await resolveServiceUrl("https://event-storming.domain.com", { fetch: fetcher })).toEqual({
      url: "https://sync.event-storming.domain.com",
      via: "sync-host",
    });
  });

  it("AC-3: when every step fails the error names each address it tried", async () => {
    const { fetcher } = fakeNet({ "https://event-storming.domain.com/health": PAGE });
    const error = await resolveServiceUrl("https://event-storming.domain.com", { fetch: fetcher }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ResolveError);
    const message = (error as Error).message;
    expect(message).toContain("https://event-storming.domain.com/health");
    expect(message).toContain("https://event-storming.domain.com/.well-known/event-storming.json");
    expect(message).toContain("https://sync.event-storming.domain.com/health");
    expect((error as ResolveError).tried).toHaveLength(3);
  });

  it("AC-4: a discovery file that points at another domain is refused, and the token cannot follow it", async () => {
    const { fetcher, requests } = fakeNet({
      "https://event-storming.domain.com/health": PAGE,
      "https://event-storming.domain.com/.well-known/event-storming.json": discovery("https://sync.elsewhere.example"),
      "https://sync.elsewhere.example/health": HEALTHY,
    });
    const error = await resolveServiceUrl("https://event-storming.domain.com", { fetch: fetcher }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ResolveError);
    expect((error as Error).message).toMatch(/another domain/);
    expect(requests.map((r) => r.url)).not.toContain("https://sync.elsewhere.example/health");
  });

  it("AC-4: a lookalike suffix counts as another domain", async () => {
    const { fetcher } = fakeNet({
      "https://domain.com/health": PAGE,
      "https://domain.com/.well-known/event-storming.json": discovery("https://evildomain.com"),
      "https://evildomain.com/health": HEALTHY,
    });
    await expect(resolveServiceUrl("https://domain.com", { fetch: fetcher })).rejects.toThrow(/another domain/);
  });

  it("AC-4: a discovery file that points at plain http on a public host is refused", async () => {
    const { fetcher } = fakeNet({
      "https://event-storming.domain.com/health": PAGE,
      "https://event-storming.domain.com/.well-known/event-storming.json": discovery("http://sync.event-storming.domain.com"),
      "http://sync.event-storming.domain.com/health": HEALTHY,
    });
    await expect(resolveServiceUrl("https://event-storming.domain.com", { fetch: fetcher })).rejects.toThrow(/https/);
  });

  it("AC-4: a discovery file for another API version is refused", async () => {
    const { fetcher } = fakeNet({
      "https://event-storming.domain.com/health": PAGE,
      "https://event-storming.domain.com/.well-known/event-storming.json": discovery("https://sync.event-storming.domain.com", "v9"),
      "https://sync.event-storming.domain.com/health": MISSING,
    });
    await expect(resolveServiceUrl("https://event-storming.domain.com", { fetch: fetcher })).rejects.toThrow(/v9/);
  });

  it("AC-5: no discovery or health request carries an Authorization header or a cookie", async () => {
    const { fetcher, requests } = fakeNet(PRODUCTION);
    await resolveServiceUrl("https://event-storming.domain.com", { fetch: fetcher });
    const failing = fakeNet({});
    await resolveServiceUrl("https://event-storming.domain.com", { fetch: failing.fetcher }).catch(() => undefined);
    const all = [...requests, ...failing.requests];
    expect(all.length).toBeGreaterThanOrEqual(6);
    for (const request of all) {
      expect(request.headers.has("authorization"), request.url).toBe(false);
      expect(request.headers.has("cookie"), request.url).toBe(false);
    }
  });

  it("AC-5: the resolver takes no token, so it cannot send one", () => {
    // The options type names fetch and the timeout only.
    expect(resolveServiceUrl.length).toBe(2);
    expect(resolveServiceUrl.toString()).not.toMatch(/token/i);
  });
});
