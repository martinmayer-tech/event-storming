// 0000183: the sticky-batches route, which adds many stickies in one call (ADR-0194).
import { randomUUID } from "node:crypto";
import { HocuspocusProvider } from "@hocuspocus/provider";
import {
  BATCH_GAP,
  MAX_BATCH_STICKIES,
  MAX_CANVAS_STICKIES,
  seededOffset,
  stickiesOf,
  type Sticky,
} from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { WRITE_RATE_LIMIT } from "../src/rateLimit";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "batch-owner", email: "batch-owner@example.com", emailVerified: true };
const viewer: TestUser = { sub: "batch-viewer", email: "batch-viewer@example.com", emailVerified: true };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
/** The body cap of the route (ADR-0194). */
const MAX_BATCH_BODY_BYTES = 256 * 1024;

interface BatchReply {
  batch: string;
  stickies: Sticky[];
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

describe("0000183 POST /api/v1/canvases/{canvasId}/sticky-batches (ADR-0194)", () => {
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

  function many(count: number): { text: string; kind: string }[] {
    return Array.from({ length: count }, (_, i) => ({ text: `Event ${i}`, kind: "domain-event" }));
  }

  it("answers 201 with the batch id, and every sticky carries the caller as author and the batch", async () => {
    const canvasId = fresh("batch");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor");
    const response = await call(agent.token, "POST", batchPath(canvasId), {
      stickies: [
        { text: "Order placed", kind: "domain-event" },
        { text: "Place order", kind: "command", event: 0 },
        { text: "Order paid", kind: "domain-event", note: "Stripe" },
      ],
    });
    expect(response.status).toBe(201);
    const body = (await response.json()) as BatchReply;
    expect(body.batch).toMatch(UUID);
    expect(body.stickies.map((s) => [s.text, s.kind])).toEqual([
      ["Order placed", "domain-event"],
      ["Place order", "command"],
      ["Order paid", "domain-event"],
    ]);
    for (const sticky of body.stickies) {
      expect(sticky).toMatchObject({ id: expect.stringMatching(UUID), author: `agent:${agent.id}`, batch: body.batch });
    }
    expect(body.stickies[2]?.note).toBe("Stripe");

    const stored = await stickies(canvasId);
    expect(stored).toHaveLength(3);
    for (const sticky of stored) expect(sticky).toMatchObject({ author: `agent:${agent.id}`, batch: body.batch });

    // A person with write access may batch too, and is the author.
    const person = await call(owner, "POST", batchPath(canvasId), { stickies: [{ text: "Shipped", kind: "domain-event" }] });
    expect(person.status).toBe(201);
    const personBody = (await person.json()) as BatchReply;
    expect(personBody.batch).not.toBe(body.batch);
    expect(personBody.stickies[0]).toMatchObject({ author: owner.sub, batch: personBody.batch });
  });

  it("places a timeline batch right of the events already on the board", async () => {
    const canvasId = fresh("timeline");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor");
    const existing = await call(agent.token, "POST", `/api/v1/canvases/${canvasId}/stickies`, {
      text: "Cart filled",
      kind: "domain-event",
      x: 1000,
      y: 50,
    });
    expect(existing.status).toBe(201);
    const response = await call(agent.token, "POST", batchPath(canvasId), {
      layout: "timeline",
      stickies: [
        { text: "Order placed", kind: "domain-event" },
        { text: "Place order", kind: "command", event: 0 },
        { text: "Stock low", kind: "hotspot", event: 0 },
        { text: "Order paid", kind: "domain-event" },
        { text: "Pinned", kind: "command", x: -7, y: 9 },
      ],
    });
    expect(response.status).toBe(201);
    const { batch, stickies: added } = (await response.json()) as BatchReply & { batch: string };
    // 0000191 (ADR-0197): a hotspot now stacks below its event, after the command.
    // 0000200 (ADR-0200): each step is the sticky's own size and an 8 pixel gap, and the batch id seeds an offset.
    const column = 1000 + 160 + BATCH_GAP;
    const grid = [
      [column, 50],
      [column, 50 + 100 + BATCH_GAP],
      [column, 50 + 2 * (100 + BATCH_GAP)],
      [column + 160 + BATCH_GAP, 50],
    ];
    const expected = grid.map(([x, y], index) => {
      const { dx, dy } = seededOffset(batch, index);
      return [x! + dx, y! + dy];
    });
    expect(added.map((s) => [s.x, s.y])).toEqual([...expected, [-7, 9]]);
  });

  it("keeps the given places with layout none", async () => {
    const canvasId = fresh("none");
    await claim(canvasId);
    const response = await call(owner, "POST", batchPath(canvasId), {
      layout: "none",
      stickies: [
        { text: "A", x: 10, y: 20 },
        { text: "B", x: 30, y: 40 },
      ],
    });
    expect(response.status).toBe(201);
    expect(((await response.json()) as BatchReply).stickies.map((s) => [s.x, s.y])).toEqual([
      [10, 20],
      [30, 40],
    ]);
  });

  it("refuses a viewer with 403 read-only and writes nothing", async () => {
    const canvasId = fresh("viewer");
    await claim(canvasId);
    const agent = await issue(canvasId, "viewer");
    await server.accessStore.putInvite(canvasId, viewer.email ?? "", "viewer", owner.sub);
    const person = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(viewer) });
    providers.push(person);
    await waitForSynced(person);
    const body = { stickies: [{ text: "Nope", kind: "domain-event" }] };
    expect(await errorOf(await call(agent.token, "POST", batchPath(canvasId), body))).toEqual([403, "read-only"]);
    expect(await errorOf(await call(viewer, "POST", batchPath(canvasId), body))).toEqual([403, "read-only"]);
    expect(await stickies(canvasId)).toEqual([]);
  });

  it("refuses a bad batch with 400 invalid-batch and a large body with 400 body-too-large, and writes nothing", async () => {
    const canvasId = fresh("invalid");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor");
    const bodies: unknown[] = [
      {},
      [],
      { stickies: [] },
      { stickies: many(MAX_BATCH_STICKIES + 1) },
      { stickies: [{ text: "a", kind: "bogus" }] },
      { stickies: [{ text: "a", x: 1 }] },
      { stickies: [{ text: "a" }], layout: "none" },
      { stickies: [{ text: "a", kind: "command" }, { text: "b", event: 0 }] },
      { stickies: [{ text: "a" }], layout: "grid" },
      { stickies: [{ text: "a" }], extra: 1 },
    ];
    for (const body of bodies) {
      expect(await errorOf(await call(agent.token, "POST", batchPath(canvasId), body)), JSON.stringify(body).slice(0, 80)).toEqual([
        400,
        "invalid-batch",
      ]);
    }
    expect(await errorOf(await call(agent.token, "POST", batchPath(canvasId), undefined, "{"))).toEqual([400, "invalid-batch"]);
    const large = JSON.stringify({ stickies: [{ text: "a", note: "x".repeat(MAX_BATCH_BODY_BYTES) }] });
    expect(await errorOf(await call(agent.token, "POST", batchPath(canvasId), undefined, large))).toEqual([400, "body-too-large"]);
    expect(await stickies(canvasId)).toEqual([]);
  });

  it("takes a full batch of 200 within the body cap", async () => {
    const canvasId = fresh("full-batch");
    await claim(canvasId);
    const items = Array.from({ length: MAX_BATCH_STICKIES }, (_, i) => ({
      text: `${"t".repeat(480)}${i}`,
      kind: "domain-event",
      note: "n".repeat(500),
    }));
    expect(JSON.stringify({ stickies: items }).length).toBeLessThan(MAX_BATCH_BODY_BYTES);
    const response = await call(owner, "POST", batchPath(canvasId), { stickies: items });
    expect(response.status).toBe(201);
    expect((await stickies(canvasId)).length).toBe(MAX_BATCH_STICKIES);
  });

  it("answers 401 invalid-token for a token of another canvas and 404 canvas-not-found for an unknown canvas", async () => {
    const canvasId = fresh("auth");
    await claim(canvasId);
    const otherCanvas = fresh("auth-other");
    await claim(otherCanvas);
    const foreign = await issue(otherCanvas, "editor");
    const body = { stickies: [{ text: "a" }] };
    expect(await errorOf(await call(foreign.token, "POST", batchPath(canvasId), body))).toEqual([401, "invalid-token"]);
    expect(await errorOf(await call(owner, "POST", batchPath(fresh("nowhere")), body))).toEqual([404, "canvas-not-found"]);
  });

  it("answers 409 canvas-full when the batch would pass the cap, and writes nothing", { timeout: 60_000 }, async () => {
    const canvasId = fresh("full");
    await claim(canvasId);
    const room = 50;
    const filled = Array.from({ length: MAX_CANVAS_STICKIES - room }, () => ({
      id: randomUUID(),
      kind: "command",
      text: "a",
      x: 0,
      y: 0,
      createdAt: 1,
    }));
    const file = { format: "eventstorming-canvas", version: 2, canvasId, exportedAt: "", stickies: filled };
    expect((await call(owner, "POST", `/api/v1/canvases/${canvasId}/import`, file)).status).toBe(200);
    const response = await call(owner, "POST", batchPath(canvasId), { stickies: many(room + 1) });
    expect(await errorOf(response)).toEqual([409, "canvas-full"]);
    expect((await stickies(canvasId)).length).toBe(MAX_CANVAS_STICKIES - room);
  });

  it(`counts a batch of 200 as 10 writes against the limit of ${WRITE_RATE_LIMIT}`, { timeout: 60_000 }, async () => {
    const canvasId = fresh("rate");
    await claim(canvasId);
    const batchWrites = Math.ceil(MAX_BATCH_STICKIES / 20);
    expect(batchWrites).toBe(10);

    // A caller with exactly 10 writes left gets the batch through, and the next write is refused.
    const exact = await issue(canvasId, "editor");
    for (let i = 0; i < WRITE_RATE_LIMIT - batchWrites; i += 1) {
      expect((await call(exact.token, "PUT", `/api/v1/canvases/${canvasId}/phase`, { phase: "big-picture" })).status).toBe(200);
    }
    expect((await call(exact.token, "POST", batchPath(canvasId), { stickies: many(MAX_BATCH_STICKIES) })).status).toBe(201);
    expect(await errorOf(await call(exact.token, "PUT", `/api/v1/canvases/${canvasId}/phase`, { phase: "big-picture" }))).toEqual([
      429,
      "rate-limited",
    ]);
    expect((await stickies(canvasId)).length).toBe(MAX_BATCH_STICKIES);

    // A caller with 9 writes left gets 429, and nothing is written.
    const near = await issue(canvasId, "editor");
    for (let i = 0; i < WRITE_RATE_LIMIT - batchWrites + 1; i += 1) {
      expect((await call(near.token, "PUT", `/api/v1/canvases/${canvasId}/phase`, { phase: "big-picture" })).status).toBe(200);
    }
    expect(await errorOf(await call(near.token, "POST", batchPath(canvasId), { stickies: many(MAX_BATCH_STICKIES) }))).toEqual([
      429,
      "rate-limited",
    ]);
    expect((await stickies(canvasId)).length).toBe(MAX_BATCH_STICKIES);
  });

  it("a Yjs client sees every sticky of the batch arrive in one update", async () => {
    const canvasId = fresh("one-update");
    const browser = await claim(canvasId);
    const changes: number[] = [];
    stickiesOf(browser.document).observe((event) => changes.push(event.keysChanged.size));
    const response = await call(owner, "POST", batchPath(canvasId), { stickies: many(MAX_BATCH_STICKIES) });
    expect(response.status).toBe(201);
    await expect.poll(() => stickiesOf(browser.document).size, { timeout: 5000 }).toBe(MAX_BATCH_STICKIES);
    expect(changes).toEqual([MAX_BATCH_STICKIES]);
  });
});
