// 0000213 REQ-006 AC-3 (ADR-0215): the client reads the sync server's version, and an older server sends none.
import { describe, expect, it } from "vitest";
import { createApiClient } from "../src/apiClient";

function client(answer: () => Promise<Response>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetch = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    return answer();
  }) as unknown as typeof globalThis.fetch;
  return { calls, api: createApiClient({ url: "http://sync.test", canvas: "c1", token: "esa_secret", fetch }) };
}

describe("0000213 requestVersion", () => {
  it("reads the version with no token", async () => {
    const { calls, api } = client(async () => Response.json({ product: "0.59.0", commit: "a56ac99" }));
    expect(await api.requestVersion?.()).toEqual({ product: "0.59.0", commit: "a56ac99" });
    expect(calls[0]?.url).toBe("http://sync.test/api/v1/version");
    expect(JSON.stringify(calls[0]?.init ?? {})).not.toContain("esa_secret");
  });

  it("resolves to undefined for an older server, a bad body, or no answer", async () => {
    expect(await client(async () => new Response("{}", { status: 404 })).api.requestVersion?.()).toBeUndefined();
    expect(await client(async () => Response.json({ product: 7 })).api.requestVersion?.()).toBeUndefined();
    expect(
      await client(async () => {
        throw new Error("down");
      }).api.requestVersion?.(),
    ).toBeUndefined();
  });
});
