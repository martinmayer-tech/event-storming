// 0000023 REQ-001: the token source renews an OpenID Connect access token (ADR-0034).
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { parseConfig } from "../src/config";
import type { LogEvent } from "../src/log";
import { createRefreshingTokenSource, RENEW_BEFORE_MS, staticTokenSource } from "../src/tokenSource";

const ISSUER = "http://127.0.0.1:8080/realms/test";
const TOKEN_ENDPOINT = `${ISSUER}/protocol/openid-connect/token`;

/** A JWT-shaped token with an `exp` claim. The source reads the claim and checks no signature. */
function jwt(expSeconds: number, tag = "a"): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${part({ alg: "none" })}.${part({ exp: expSeconds, tag })}.sig`;
}

interface Call {
  url: string;
  body: string;
}

/** A provider stub: the discovery document, then token replies in order. */
function provider(replies: Array<{ status: number; body: object }>) {
  const calls: Call[] = [];
  const fetchStub = (async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === `${ISSUER}/.well-known/openid-configuration`) {
      return new Response(JSON.stringify({ issuer: ISSUER, token_endpoint: TOKEN_ENDPOINT }), { status: 200 });
    }
    calls.push({ url, body: String(init?.body ?? "") });
    const reply = replies.shift() ?? { status: 500, body: {} };
    return new Response(JSON.stringify(reply.body), { status: reply.status });
  }) as typeof fetch;
  return { fetch: fetchStub, calls };
}

function source(options: { token: string; replies: Array<{ status: number; body: object }>; now: () => number }) {
  const p = provider(options.replies);
  const logs: LogEvent[] = [];
  const tokens = createRefreshingTokenSource({
    token: options.token,
    issuer: ISSUER,
    clientId: "e2e-cli",
    refreshToken: "refresh-1",
    canvas: "team-board",
    log: (event) => logs.push(event),
    fetch: p.fetch,
    now: options.now,
  });
  return { tokens, calls: p.calls, logs };
}

describe("0000023 REQ-001 token source (ADR-0034)", () => {
  it("AC-1: a token far from expiry stays as it is, with no request", async () => {
    let clock = 1_000_000;
    const first = jwt(clock / 1000 + 600);
    const { tokens, calls } = source({ token: first, replies: [], now: () => clock });
    expect(await tokens.current()).toBe(first);
    clock += 500_000;
    expect(await tokens.current()).toBe(first);
    expect(calls).toHaveLength(0);
  });

  it("AC-1: within 60 s of exp the source renews through the discovered endpoint and keeps the rotated refresh token", async () => {
    expect(RENEW_BEFORE_MS).toBe(60_000);
    let clock = 1_000_000;
    const first = jwt(clock / 1000 + 300);
    const second = jwt(clock / 1000 + 900, "b");
    const third = jwt(clock / 1000 + 1500, "c");
    const { tokens, calls, logs } = source({
      token: first,
      replies: [
        { status: 200, body: { access_token: second, refresh_token: "refresh-2", expires_in: 600 } },
        { status: 200, body: { access_token: third, expires_in: 600 } },
      ],
      now: () => clock,
    });
    clock += 241_000;
    expect(await tokens.current()).toBe(second);
    expect(calls[0]?.url).toBe(TOKEN_ENDPOINT);
    const form = new URLSearchParams(calls[0]?.body);
    expect(form.get("grant_type")).toBe("refresh_token");
    expect(form.get("client_id")).toBe("e2e-cli");
    expect(form.get("refresh_token")).toBe("refresh-1");

    clock += 600_000;
    expect(await tokens.current()).toBe(third);
    expect(new URLSearchParams(calls[1]?.body).get("refresh_token")).toBe("refresh-2");
    expect(logs.filter((event) => event.event === "token-renewed")).toHaveLength(2);
    expect(JSON.stringify(logs)).not.toMatch(/refresh-|\.sig/);
  });

  it("AC-2: renew() renews now, and parallel calls share one request", async () => {
    const clock = 1_000_000;
    const second = jwt(clock / 1000 + 900, "b");
    const { tokens, calls } = source({
      token: jwt(clock / 1000 + 600),
      replies: [{ status: 200, body: { access_token: second, expires_in: 600 } }],
      now: () => clock,
    });
    const results = await Promise.all([tokens.renew(), tokens.renew()]);
    expect(results).toEqual([true, true]);
    expect(calls).toHaveLength(1);
    expect(await tokens.current()).toBe(second);
  });

  it("AC-2: a refused renewal resolves false, keeps the old token, and logs no secret", async () => {
    const clock = 1_000_000;
    const first = jwt(clock / 1000 + 600);
    const { tokens, logs } = source({
      token: first,
      replies: [{ status: 400, body: { error: "invalid_grant" } }],
      now: () => clock,
    });
    expect(await tokens.renew()).toBe(false);
    expect(await tokens.current()).toBe(first);
    expect(logs).toContainEqual(expect.objectContaining({ event: "token-renewal-failed", canvas: "team-board", status: 400 }));
    expect(JSON.stringify(logs)).not.toMatch(/refresh-|\.sig/);
  });

  it("AC-2: a static source never renews", async () => {
    const tokens = staticTokenSource("esa_static");
    expect(tokens.renewable).toBe(false);
    expect(await tokens.renew()).toBe(false);
    expect(await tokens.current()).toBe("esa_static");
  });

  it("AC-3: the renewal variables are all-or-none and follow the URL rule", () => {
    const base = { EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: "tok" };
    expect(parseConfig(base).renewal).toBeUndefined();
    const all = {
      ...base,
      EVENT_STORMING_OIDC_ISSUER: `${ISSUER}/`,
      EVENT_STORMING_OIDC_CLIENT_ID: "e2e-cli",
      EVENT_STORMING_REFRESH_TOKEN: "refresh-1",
    };
    expect(parseConfig(all).renewal).toEqual({ issuer: ISSUER, clientId: "e2e-cli", refreshToken: "refresh-1" });
    expect(() => parseConfig({ ...base, EVENT_STORMING_REFRESH_TOKEN: "refresh-1" })).toThrow(
      "EVENT_STORMING_OIDC_ISSUER is missing",
    );
    expect(() => parseConfig({ ...all, EVENT_STORMING_OIDC_ISSUER: "http://idp.example.com/realms/test" })).toThrow(
      "EVENT_STORMING_OIDC_ISSUER is invalid",
    );
    expect(() => parseConfig({ ...all, EVENT_STORMING_REFRESH_TOKEN: "has space" })).toThrow(
      "EVENT_STORMING_REFRESH_TOKEN is invalid",
    );
  });
});

describe("0000058 REQ-001 renewal result (ADR-0074)", () => {
  type Reply = { status: number; body: object } | "throw";

  /** A source whose token replies may throw, as a fetch does when the provider is unreachable. */
  function resultSource(replies: Reply[]) {
    const logs: LogEvent[] = [];
    const fetchStub = (async (input: string | URL) => {
      const url = String(input);
      if (url === `${ISSUER}/.well-known/openid-configuration`) {
        return new Response(JSON.stringify({ issuer: ISSUER, token_endpoint: TOKEN_ENDPOINT }), { status: 200 });
      }
      const reply = replies.shift() ?? "throw";
      if (reply === "throw") throw new TypeError("fetch failed");
      return new Response(JSON.stringify(reply.body), { status: reply.status });
    }) as typeof fetch;
    const tokens = createRefreshingTokenSource({
      token: jwt(1000 + 600),
      issuer: ISSUER,
      clientId: "e2e-cli",
      refreshToken: "refresh-1",
      canvas: "team-board",
      log: (event) => logs.push(event),
      fetch: fetchStub,
      now: () => 1_000_000,
    });
    return { tokens, logs };
  }

  it("AC-1: a 400 invalid_grant reads refused and logs refused true", async () => {
    const { tokens, logs } = resultSource([{ status: 400, body: { error: "invalid_grant" } }]);
    expect(await tokens.renewResult()).toBe("refused");
    expect(logs).toContainEqual(expect.objectContaining({ event: "token-renewal-failed", status: 400, refused: true }));
  });

  it("AC-1: a 401 reads refused", async () => {
    const { tokens } = resultSource([{ status: 401, body: { error: "invalid_client" } }]);
    expect(await tokens.renewResult()).toBe("refused");
  });

  it("AC-2: a fetch that throws reads unreachable, and a later success reads renewed", async () => {
    const { tokens, logs } = resultSource([
      "throw",
      { status: 200, body: { access_token: jwt(1000 + 900, "b"), expires_in: 300 } },
    ]);
    expect(await tokens.renewResult()).toBe("unreachable");
    expect(logs).toContainEqual(expect.objectContaining({ event: "token-renewal-failed", status: 0, refused: false }));
    expect(await tokens.renewResult()).toBe("renewed");
    expect(await tokens.renew()).toBe(false);
  });

  it("AC-2: a 503 reads unreachable, and renew() still resolves false", async () => {
    const { tokens } = resultSource([{ status: 503, body: {} }, { status: 503, body: {} }]);
    expect(await tokens.renewResult()).toBe("unreachable");
    expect(await tokens.renew()).toBe(false);
  });

  it("AC-2: a static source reads refused, so the feed never waits on it", async () => {
    expect(await staticTokenSource("agent-token").renewResult()).toBe("refused");
  });
});

describe("0000127 REQ-001 short token renewal (ADR-0141)", () => {
  it("AC-1: a 30 s token renews at half its lifetime, not on every call", async () => {
    let clock = 1_000_000;
    const first = jwt(clock / 1000 + 300);
    const { tokens, calls } = source({
      token: first,
      replies: [
        { status: 200, body: { access_token: jwt(clock / 1000 + 300, "b"), expires_in: 30 } },
        { status: 200, body: { access_token: jwt(clock / 1000 + 300, "c"), expires_in: 30 } },
      ],
      now: () => clock,
    });
    expect(await tokens.renew()).toBe(true);
    expect(calls).toHaveLength(1);
    for (let i = 0; i < 5; i++) {
      clock += 2_000;
      await tokens.current();
    }
    expect(calls).toHaveLength(1);
    clock += 6_000;
    await tokens.current();
    expect(calls).toHaveLength(2);
  });

  it("AC-2: a 300 s token keeps the 60 s lead", async () => {
    let clock = 1_000_000;
    const first = jwt(clock / 1000 + 300);
    const { tokens, calls } = source({
      token: first,
      replies: [{ status: 200, body: { access_token: jwt(clock / 1000 + 900, "b"), expires_in: 600 } }],
      now: () => clock,
    });
    clock += 239_000;
    await tokens.current();
    expect(calls).toHaveLength(0);
    clock += 2_000;
    await tokens.current();
    expect(calls).toHaveLength(1);
  });
});

describe("0000140 REQ-001 token endpoint transport (ADR-0156)", () => {
  const servers: Server[] = [];
  afterEach(() => {
    for (const server of servers.splice(0)) server.close();
  });

  function renewing(issuer: string, send?: typeof fetch) {
    const logs: LogEvent[] = [];
    const tokens = createRefreshingTokenSource({
      token: jwt(1_600),
      issuer,
      clientId: "e2e-cli",
      refreshToken: "refresh-1",
      canvas: "team-board",
      log: (event) => logs.push(event),
      ...(send ? { fetch: send } : {}),
      now: () => 1_000_000,
    });
    return { tokens, logs };
  }

  /** A real local provider, so the redirect rule of `fetch` itself runs. */
  async function listen(answer: (url: string, origin: string) => { status: number; location?: string; body?: object }) {
    const seen: string[] = [];
    const server = createServer((request, response) => {
      seen.push(`${request.method} ${request.url}`);
      const reply = answer(request.url ?? "", `http://${request.headers.host}`);
      response.writeHead(reply.status, reply.location ? { Location: reply.location } : {});
      response.end(JSON.stringify(reply.body ?? {}));
    });
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    return { origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, seen };
  }

  it.each(["http://idp.example.com/token", "ftp://127.0.0.1/token", "/token", ""])(
    "AC-1: the endpoint %j gets no refresh token, and the log names the problem only",
    async (tokenEndpoint) => {
      const calls: string[] = [];
      const { tokens, logs } = renewing("https://idp.example.com", (async (input: string | URL) => {
        calls.push(String(input));
        return new Response(JSON.stringify({ token_endpoint: tokenEndpoint }), { status: 200 });
      }) as typeof fetch);
      expect(await tokens.renewResult()).toBe("unreachable");
      expect(calls).toEqual(["https://idp.example.com/.well-known/openid-configuration"]);
      expect(logs).toEqual([
        { event: "token-renewal-failed", canvas: "team-board", status: 0, refused: false, problem: "insecure-endpoint" },
      ]);
    },
  );

  it("AC-1: an https endpoint on another host still renews", async () => {
    const calls: string[] = [];
    const { tokens } = renewing("https://idp.example.com", (async (input: string | URL) => {
      calls.push(String(input));
      const body = calls.length === 1 ? { token_endpoint: "https://tokens.example.com/t?v=2" } : { access_token: jwt(1_900) };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch);
    expect(await tokens.renewResult()).toBe("renewed");
    expect(calls[1]).toBe("https://tokens.example.com/t?v=2");
  });

  it("AC-2: a redirect from the token endpoint sends the refresh token nowhere else", async () => {
    const elsewhere = await listen(() => ({ status: 200, body: { access_token: jwt(1_900) } }));
    const provider = await listen((url, origin) =>
      url === "/token"
        ? { status: 307, location: `${elsewhere.origin}/collect` }
        : { status: 200, body: { token_endpoint: `${origin}/token` } },
    );
    const { tokens } = renewing(provider.origin);
    expect(await tokens.renewResult()).toBe("unreachable");
    expect(provider.seen).toEqual(["GET /.well-known/openid-configuration", "POST /token"]);
    expect(elsewhere.seen).toEqual([]);
  });

  it("AC-2: a redirect from discovery is not followed", async () => {
    const elsewhere = await listen(() => ({ status: 200, body: { token_endpoint: "https://tokens.example.com/t" } }));
    const provider = await listen(() => ({ status: 302, location: `${elsewhere.origin}/discovery` }));
    expect(await renewing(provider.origin).tokens.renewResult()).toBe("unreachable");
    expect(elsewhere.seen).toEqual([]);
  });
});
