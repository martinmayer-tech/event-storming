// 0000023 REQ-001: the API client and the change feed renew the token after a 401 or a 4401 close (ADR-0034).
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, createApiClient } from "../src/apiClient";
import { createChangeFeed, type ChangeFeed, type OpenStream, type StreamHandlers } from "../src/changeFeed";
import type { LogEvent } from "../src/log";
import type { RenewResult, TokenSource } from "../src/tokenSource";

const CANVAS = "team-board";
const URL_BASE = "http://127.0.0.1:1234";

/** A renewable source whose renewals succeed or fail as the test says. `false` reads as a refused grant. */
function fakeTokens(results: Array<boolean | RenewResult>): TokenSource & { renewals: number } {
  let token = "token-1";
  const source = {
    renewable: true,
    renewals: 0,
    current: async () => token,
    renewResult: async (): Promise<RenewResult> => {
      source.renewals += 1;
      const next = results.shift() ?? false;
      const result: RenewResult = next === true ? "renewed" : next === false ? "refused" : next;
      if (result === "renewed") token = `token-${source.renewals + 1}`;
      return result;
    },
    renew: async () => (await source.renewResult()) === "renewed",
  };
  return source;
}

describe("0000023 REQ-001 API client renewal (ADR-0034)", () => {
  function client(tokens: TokenSource, statuses: number[]) {
    const auth: string[] = [];
    const fetchStub = (async (_input: string | URL, init?: RequestInit) => {
      auth.push(String((init?.headers as Record<string, string>).Authorization));
      const status = statuses.shift() ?? 200;
      const body = status === 401 ? { error: "invalid-token" } : { ok: true };
      return new Response(JSON.stringify(body), { status });
    }) as typeof fetch;
    return { api: createApiClient({ url: URL_BASE, canvas: CANVAS, token: "token-1", tokens, fetch: fetchStub }), auth };
  }

  it("AC-2: a 401 invalid-token renews once and retries with the new token", async () => {
    const tokens = fakeTokens([true]);
    const { api, auth } = client(tokens, [401, 200]);
    await expect(api.request("GET", "/stickies")).resolves.toEqual({ ok: true });
    expect(auth).toEqual(["Bearer token-1", "Bearer token-2"]);
    expect(tokens.renewals).toBe(1);
  });

  it("AC-2: a failed renewal keeps the 401, and a second 401 does not loop", async () => {
    const failed = client(fakeTokens([false]), [401]);
    await expect(failed.api.request("GET", "/stickies")).rejects.toEqual(new ApiError(401, "invalid-token"));
    expect(failed.auth).toHaveLength(1);

    const twice = client(fakeTokens([true]), [401, 401]);
    await expect(twice.api.request("GET", "/stickies")).rejects.toEqual(new ApiError(401, "invalid-token"));
    expect(twice.auth).toHaveLength(2);
  });

  it("AC-1: each request asks the source for the current token", async () => {
    const tokens = fakeTokens([]);
    const current = vi.spyOn(tokens, "current");
    const { api } = client(tokens, [200, 200]);
    await api.request("GET", "/stickies");
    await api.request("GET", "/phase");
    expect(current).toHaveBeenCalledTimes(2);
  });
});

describe("0000023 REQ-001 change feed renewal (ADR-0034)", () => {
  let feed: ChangeFeed | undefined;

  afterEach(() => {
    feed?.close();
    feed = undefined;
    vi.useRealTimers();
  });

  function start(tokens: TokenSource) {
    const attempts: Array<{ token: string; handlers: StreamHandlers }> = [];
    const open: OpenStream = (_url, token, handlers) => {
      attempts.push({ token, handlers });
      return { close: () => undefined };
    };
    const logs: LogEvent[] = [];
    feed = createChangeFeed({ url: URL_BASE, canvas: CANVAS, token: "token-1", tokens, log: (e) => logs.push(e), openStream: open });
    feed.start();
    return { feed, attempts, logs };
  }

  it("AC-2: a 4401 close renews and reconnects with the new token, and an earlier cursor reads gap true", async () => {
    vi.useFakeTimers();
    const { feed: changes, attempts, logs } = start(fakeTokens([true]));
    await vi.advanceTimersByTimeAsync(0);
    attempts[0]?.handlers.open();
    attempts[0]?.handlers.closed(4401);
    await vi.advanceTimersByTimeAsync(0);
    expect(attempts.map((attempt) => attempt.token)).toEqual(["token-1", "token-2"]);
    attempts[1]?.handlers.open();
    await expect(changes.read(0, 0)).resolves.toMatchObject({ gap: true });
    expect(logs.some((event) => event.event === "access-lost")).toBe(false);
  });

  it("AC-2: a refused upgrade with 401 invalid-token renews and reconnects", async () => {
    vi.useFakeTimers();
    const { attempts } = start(fakeTokens([true]));
    await vi.advanceTimersByTimeAsync(0);
    attempts[0]?.handlers.refused(401, "invalid-token");
    await vi.advanceTimersByTimeAsync(0);
    expect(attempts.map((attempt) => attempt.token)).toEqual(["token-1", "token-2"]);
  });

  it("AC-2: a failed renewal after a 4401 close ends access as before", async () => {
    vi.useFakeTimers();
    const { feed: changes, attempts, logs } = start(fakeTokens([false]));
    await vi.advanceTimersByTimeAsync(0);
    attempts[0]?.handlers.open();
    attempts[0]?.handlers.closed(4401);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(attempts).toHaveLength(1);
    await expect(changes.read(0, 0)).rejects.toThrow("401 access-lost");
    expect(logs).toContainEqual(expect.objectContaining({ event: "access-lost", code: 4401 }));
  });

  it("AC-2: a second 4401 before any good open ends access, so renewal never loops", async () => {
    vi.useFakeTimers();
    const tokens = fakeTokens([true, true]);
    const { attempts } = start(tokens);
    await vi.advanceTimersByTimeAsync(0);
    attempts[0]?.handlers.open();
    attempts[0]?.handlers.closed(4401);
    await vi.advanceTimersByTimeAsync(0);
    attempts[1]?.handlers.closed(4401);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(tokens.renewals).toBe(1);
    expect(attempts).toHaveLength(2);
  });
});

describe("0000058 REQ-002 change feed renewal retry (ADR-0074)", () => {
  let feed: ChangeFeed | undefined;

  afterEach(() => {
    feed?.close();
    feed = undefined;
    vi.useRealTimers();
  });

  function start(tokens: TokenSource) {
    const attempts: Array<{ token: string; handlers: StreamHandlers }> = [];
    const open: OpenStream = (_url, token, handlers) => {
      attempts.push({ token, handlers });
      return { close: () => undefined };
    };
    const logs: LogEvent[] = [];
    feed = createChangeFeed({ url: URL_BASE, canvas: CANVAS, token: "token-1", tokens, log: (e) => logs.push(e), openStream: open });
    feed.start();
    return { feed, attempts, logs };
  }

  it("AC-1: an unreachable provider keeps the feed, which reconnects on its backoff and renews again", async () => {
    vi.useFakeTimers();
    const tokens = fakeTokens(["unreachable", "unreachable", "renewed"]);
    const { feed: changes, attempts, logs } = start(tokens);
    await vi.advanceTimersByTimeAsync(0);
    attempts[0]?.handlers.open();
    attempts[0]?.handlers.closed(4401);
    await vi.advanceTimersByTimeAsync(0);
    expect(tokens.renewals).toBe(1);
    expect(attempts).toHaveLength(1);
    await expect(changes.read(0, 0)).resolves.toMatchObject({ events: [] });

    await vi.advanceTimersByTimeAsync(1000);
    expect(attempts).toHaveLength(2);
    attempts[1]?.handlers.refused(401, "invalid-token");
    await vi.advanceTimersByTimeAsync(0);
    expect(tokens.renewals).toBe(2);

    await vi.advanceTimersByTimeAsync(2000);
    expect(attempts).toHaveLength(3);
    attempts[2]?.handlers.closed(4401);
    await vi.advanceTimersByTimeAsync(0);
    expect(tokens.renewals).toBe(3);
    expect(attempts.at(-1)?.token).toBe("token-4");
    attempts.at(-1)?.handlers.open();
    await expect(changes.read(0, 0)).resolves.toMatchObject({ gap: true });
    expect(logs.some((event) => event.event === "access-lost")).toBe(false);
  });

  it("AC-2: a refused grant still ends access at once", async () => {
    vi.useFakeTimers();
    const { feed: changes, attempts } = start(fakeTokens(["refused"]));
    await vi.advanceTimersByTimeAsync(0);
    attempts[0]?.handlers.open();
    attempts[0]?.handlers.closed(4401);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(attempts).toHaveLength(1);
    await expect(changes.read(0, 0)).rejects.toThrow("401 access-lost");
  });
});
