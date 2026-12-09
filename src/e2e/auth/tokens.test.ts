import { describe, expect, it, vi } from "vitest";
import { createTokenSource, TEST_PASSWORD_SUFFIX, tokenEndpoint } from "./tokens";

function fakeTokenResponse(token: string, expiresIn: number): Response {
  return new Response(JSON.stringify({ access_token: token, expires_in: expiresIn }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("req-002 test token source for Node clients", () => {
  it("asks the e2e-cli client for a password grant token", async () => {
    const fetchMock = vi.fn(async () => fakeTokenResponse("token-1", 300));
    const source = createTokenSource("alice", { fetch: fetchMock, now: () => 0 });
    expect(await source()).toBe("token-1");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(tokenEndpoint("http://127.0.0.1:8080"));
    const body = new URLSearchParams(String(init.body));
    expect(body.get("grant_type")).toBe("password");
    expect(body.get("client_id")).toBe("e2e-cli");
    expect(body.get("username")).toBe("alice");
    expect(body.get("password")).toBe(`alice${TEST_PASSWORD_SUFFIX}`);
  });

  it("reuses a token until 30 s before it expires", async () => {
    let clock = 0;
    let issued = 0;
    const fetchMock = vi.fn(async () => fakeTokenResponse(`token-${++issued}`, 300));
    const source = createTokenSource("bob", { fetch: fetchMock, now: () => clock });
    expect(await source()).toBe("token-1");
    clock = 269_000;
    expect(await source()).toBe("token-1");
    clock = 271_000;
    expect(await source()).toBe("token-2");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fails with the status when Keycloak refuses the grant", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 401 }));
    const source = createTokenSource("mallory", { fetch: fetchMock, now: () => 0 });
    await expect(source()).rejects.toThrow("401");
  });
});
