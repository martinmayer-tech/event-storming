// 0000191 REQ-005 AC-5: a board-scoped agent token on a team-only route gets 403 team-token-required,
// which names what the caller lacks. A person-only route still refuses every agent with human-only (ADR-0197).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const SPEC_PATH = fileURLToPath(new URL("../docs/openapi.yaml", import.meta.url));
const owner: TestUser = { sub: "ttr-owner", email: "ttr-owner@example.com", emailVerified: true, username: "owner" };

async function waitFor(condition: () => boolean, timeoutMs = 5000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return condition();
}

describe("0000191 REQ-005 AC-5: team-token-required (ADR-0197)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];
  let counter = 0;

  async function call(method: string, path: string, token: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${token}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function errorOf(response: Response): Promise<[number, unknown]> {
    return [response.status, ((await response.json()) as { error?: unknown }).error];
  }

  /** The owner opens a fresh board, which claims it, and issues a board token on it. */
  async function boardToken(role: "editor" | "viewer" = "editor"): Promise<{ canvasId: string; token: string }> {
    counter += 1;
    const canvasId = `ttr-${counter}`;
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    if (!(await waitFor(() => provider.isSynced))) throw new Error("provider did not sync");
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, await keys.sign(owner), {
      name: `${role} agent`,
      role,
    });
    expect(response.status).toBe(201);
    return { canvasId, token: ((await response.json()) as { token: string }).token };
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => {} });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("a board token gets 403 team-token-required on list boards", async () => {
    const { token } = await boardToken();
    expect(await errorOf(await call("GET", "/api/v1/canvases", token))).toEqual([403, "team-token-required"]);
  });

  it("a board token, editor or viewer, gets 403 team-token-required on create board", async () => {
    for (const role of ["editor", "viewer"] as const) {
      const { token } = await boardToken(role);
      expect(await errorOf(await call("POST", "/api/v1/canvases", token, {})), role).toEqual([403, "team-token-required"]);
    }
  });

  it("a person still gets 403 team-token-only on create board", async () => {
    expect(await errorOf(await call("POST", "/api/v1/canvases", await keys.sign(owner), {}))).toEqual([403, "team-token-only"]);
  });

  it("a person-only route still refuses a board token with 403 human-only", async () => {
    const { canvasId, token } = await boardToken();
    expect(await errorOf(await call("GET", `/api/v1/canvases/${canvasId}/agent-tokens`, token))).toEqual([403, "human-only"]);
  });

  it("openapi.yaml lists team-token-required for both canvas list routes", () => {
    const spec = readFileSync(SPEC_PATH, "utf8");
    const section = spec.slice(spec.indexOf("operationId: listCanvases"), spec.indexOf("operationId: listCanvases") + 4000);
    expect(section).toContain("`team-token-required`");
    expect(spec.match(/`team-token-required`/g)?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});
