// 0000191 REQ-002: the batch route writes stickies, lanes, frames, and connectors in one change (ADR-0197).
import { randomUUID } from "node:crypto";
import { HocuspocusProvider } from "@hocuspocus/provider";
import type { Connector, Frame, Lane, Sticky } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { WRITE_RATE_LIMIT } from "../src/rateLimit";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "batch-owner", email: "batch-owner@example.com", emailVerified: true };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
interface BatchReply {
  batch: string;
  stickies: (Sticky & { key?: string })[];
  lanes: (Lane & { key?: string })[];
  frames: (Frame & { key?: string })[];
  connectors: Connector[];
}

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

describe("0000191 the batch route with lanes, frames, connectors, and pivotal labels (ADR-0197)", () => {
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

  /** Calls the server as a person, or with a raw bearer token such as an agent secret. */
  async function call(as: TestUser | string, method: string, path: string, body?: unknown, rawBody?: string): Promise<Response> {
    const token = typeof as === "string" ? as : await keys.sign(as);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN };
    const text = rawBody ?? (body === undefined ? undefined : JSON.stringify(body));
    if (text !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers, body: text });
  }

  async function errorOf(response: Response): Promise<[number, string]> {
    return [response.status, ((await response.json()) as { error: string }).error];
  }

  const batchPath = (canvasId: string) => `/api/v1/canvases/${canvasId}/sticky-batches`;

  async function claim(canvasId: string): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    await waitForSynced(provider);
    return provider;
  }

  async function issue(canvasId: string, role: "editor" | "viewer"): Promise<{ id: string; token: string }> {
    const response = await call(owner, "POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { name: `${role} agent`, role });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  async function stickies(canvasId: string): Promise<Sticky[]> {
    const response = await call(owner, "GET", `/api/v1/canvases/${canvasId}/stickies`);
    expect(response.status).toBe(200);
    return (await response.json()) as Sticky[];
  }

  it("REQ-002 AC-1: writes lanes, stickies, a frame, and connectors, and answers with each key and the batch", async () => {
    const canvasId = fresh("whole");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor");
    const earlier = await call(agent.token, "POST", `/api/v1/canvases/${canvasId}/stickies`, { text: "Earlier", x: 0, y: 0 });
    const earlierId = ((await earlier.json()) as Sticky).id;
    const response = await call(agent.token, "POST", batchPath(canvasId), {
      lanes: [{ key: "id", name: "Identity" }],
      stickies: [
        { key: "a", text: "Person signed in", lane: "id" },
        { key: "b", text: "Board created", lane: "id", pivotalLabel: "Phase 2: boards" },
      ],
      frames: [{ key: "f", name: "Sign-in", around: ["a", "b"] }],
      connectors: [
        { from: "a", to: "b" },
        { from: earlierId, to: "a" },
      ],
    });
    expect(response.status).toBe(201);
    const body = (await response.json()) as BatchReply;
    expect(body.batch).toMatch(UUID);
    expect(body.lanes).toEqual([expect.objectContaining({ key: "id", name: "Identity", batch: body.batch })]);
    expect(body.frames).toEqual([expect.objectContaining({ key: "f", name: "Sign-in", batch: body.batch })]);
    const [a, b] = body.stickies;
    expect(a).toMatchObject({ key: "a", author: `agent:${agent.id}`, batch: body.batch });
    expect(b).toMatchObject({ key: "b", pivotal: true });
    expect(b).not.toHaveProperty("pivotalLabel");
    expect(body.connectors.map((c) => [c.from, c.to])).toEqual([
      [a!.id, b!.id],
      [earlierId, a!.id],
    ]);
    const lanes = (await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/lanes`)).json()) as Lane[];
    expect(lanes[0]).toMatchObject({ name: "Identity", batch: body.batch });
    const connectors = (await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/connectors`)).json()) as Connector[];
    expect(connectors).toHaveLength(2);
  });

  it("REQ-002 AC-2: refuses an unknown lane and a connector to a missing sticky with 400 invalid-batch, and writes nothing", async () => {
    const canvasId = fresh("refuse");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor");
    expect(await errorOf(await call(agent.token, "POST", batchPath(canvasId), { stickies: [{ text: "x", lane: "Nowhere" }] }))).toEqual([
      400,
      "invalid-batch",
    ]);
    expect(
      await errorOf(
        await call(agent.token, "POST", batchPath(canvasId), {
          stickies: [{ key: "a", text: "x" }],
          connectors: [{ from: "a", to: randomUUID() }],
        }),
      ),
    ).toEqual([400, "invalid-batch"]);
    expect(await stickies(canvasId)).toEqual([]);
  });

  it("REQ-002 AC-2: counts every object of the batch against the write limit", { timeout: 60_000 }, async () => {
    const canvasId = fresh("rate");
    await claim(canvasId);
    // 100 stickies and 100 connectors take ceil(200 / 20) = 10 writes.
    const body = {
      stickies: Array.from({ length: 100 }, (_, i) => ({ key: `e${i}`, text: `Event ${i}` })),
      connectors: Array.from({ length: 100 }, (_, i) => ({ from: `e${i}`, to: `e${(i + 1) % 100}` })),
    };
    const near = await issue(canvasId, "editor");
    for (let i = 0; i < WRITE_RATE_LIMIT - 9; i += 1) {
      expect((await call(near.token, "PUT", `/api/v1/canvases/${canvasId}/phase`, { phase: "big-picture" })).status).toBe(200);
    }
    expect(await errorOf(await call(near.token, "POST", batchPath(canvasId), body))).toEqual([429, "rate-limited"]);
    expect(await stickies(canvasId)).toEqual([]);
  });

  it("REQ-002 AC-3: the old pivotalLabel marks a sticky pivotal on create and patch, and keeps no text (ADR-0198)", async () => {
    const canvasId = fresh("label");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor");
    const created = await call(agent.token, "POST", `/api/v1/canvases/${canvasId}/stickies`, {
      text: "Board created",
      x: 0,
      y: 0,
      pivotalLabel: "Phase 2",
    });
    expect(created.status).toBe(201);
    const sticky = (await created.json()) as Sticky;
    // The old label marks the event pivotal and keeps no text (ADR-0198).
    expect(sticky).toMatchObject({ pivotal: true });
    expect(sticky).not.toHaveProperty("pivotalLabel");
    const renamed = await call(agent.token, "PATCH", `/api/v1/canvases/${canvasId}/stickies/${sticky.id}`, { pivotalLabel: "Phase 3" });
    expect(renamed.status).toBe(200);
    expect(await renamed.json()).not.toHaveProperty("pivotalLabel");
    const cleared = await call(agent.token, "PATCH", `/api/v1/canvases/${canvasId}/stickies/${sticky.id}`, { pivotal: false });
    expect(cleared.status).toBe(200);
    const after = (await cleared.json()) as Sticky;
    expect(after.pivotal).toBeUndefined();
    expect(
      await errorOf(await call(agent.token, "PATCH", `/api/v1/canvases/${canvasId}/stickies/${sticky.id}`, { pivotalLabel: 3 })),
    ).toEqual([400, "invalid-sticky"]);
  });
});
