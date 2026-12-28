// 0000191 REQ-003 (ADR-0197) U8: an agent's REST write records its token name in the people root,
// so every page can name the agent's stickies after the agent leaves.
import { HocuspocusProvider } from "@hocuspocus/provider";
import { peopleOf } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "names-owner", email: "names-owner@example.com", emailVerified: true, username: "Olive" };

function waitForSynced(provider: HocuspocusProvider, timeoutMs = PATIENCE_MS): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) {
      resolve();
      return;
    }
    const timer = setTimeout(() => reject(new Error("provider did not sync")), timeoutMs);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

describe("0000191 REQ-003: the people root names an agent after its REST writes (ADR-0197)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];
  let counter = 0;

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  async function call(as: TestUser | string, method: string, path: string, body?: unknown): Promise<Response> {
    const token = typeof as === "string" ? as : await keys.sign(as);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function claim(canvasId: string): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    await waitForSynced(provider);
    return provider;
  }

  async function issue(canvasId: string, name: string, role: "editor" | "viewer"): Promise<{ id: string; token: string }> {
    const response = await call(owner, "POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { name, role });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  it("records the token name under agent:{tokenId} when an agent adds a sticky", async () => {
    const canvasId = fresh("one");
    const provider = await claim(canvasId);
    const agent = await issue(canvasId, "Planner Bot", "editor");
    const response = await call(agent.token, "POST", `/api/v1/canvases/${canvasId}/stickies`, { text: "Order placed", x: 0, y: 0 });
    expect(response.status).toBe(201);
    // The agent never opened a socket, so no presence names it. The people root does.
    expect(await waitFor(() => peopleOf(provider.document).get(`agent:${agent.id}`) === "Planner Bot")).toBe(true);
  });

  it("records the token name when an agent writes a batch", async () => {
    const canvasId = fresh("batch");
    const provider = await claim(canvasId);
    const agent = await issue(canvasId, "Batch Bot", "editor");
    const response = await call(agent.token, "POST", `/api/v1/canvases/${canvasId}/sticky-batches`, {
      stickies: [{ key: "a", text: "Order placed" }],
    });
    expect(response.status).toBe(201);
    expect(await waitFor(() => peopleOf(provider.document).get(`agent:${agent.id}`) === "Batch Bot")).toBe(true);
  });

  it("records nothing for an agent that only reads", async () => {
    const canvasId = fresh("read");
    const provider = await claim(canvasId);
    const agent = await issue(canvasId, "Reader Bot", "viewer");
    expect((await call(agent.token, "GET", `/api/v1/canvases/${canvasId}/stickies`)).status).toBe(200);
    // A write after the read proves the sync caught up before the check.
    const writer = await issue(canvasId, "Writer Bot", "editor");
    await call(writer.token, "POST", `/api/v1/canvases/${canvasId}/stickies`, { text: "x", x: 0, y: 0 });
    expect(await waitFor(() => peopleOf(provider.document).has(`agent:${writer.id}`))).toBe(true);
    expect(peopleOf(provider.document).has(`agent:${agent.id}`)).toBe(false);
  });

  it("leaves the author and the people out of the export", async () => {
    const canvasId = fresh("export");
    const provider = await claim(canvasId);
    const agent = await issue(canvasId, "Export Bot", "editor");
    await call(agent.token, "POST", `/api/v1/canvases/${canvasId}/stickies`, { text: "Order placed", x: 0, y: 0 });
    expect(await waitFor(() => peopleOf(provider.document).has(`agent:${agent.id}`))).toBe(true);
    const exported = await call(owner, "GET", `/api/v1/canvases/${canvasId}/export`);
    expect(exported.status).toBe(200);
    const text = await exported.text();
    expect(text).toContain("Order placed");
    expect(text).not.toContain("Export Bot");
    expect(text).not.toContain(agent.id);
    expect(text).not.toContain('"author"');
    expect(text).not.toContain('"people"');
  });
});
