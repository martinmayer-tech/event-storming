// 0000191 REQ-007: the arrange route tidies the board in one write (ADR-0197).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { STICKY_SIZES, TIDY_GAP, addLane, addSticky, stickiesOf, type Sticky } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "arrange-owner", email: "arrange-owner@example.com", emailVerified: true };
const viewer: TestUser = { sub: "arrange-viewer", email: "arrange-viewer@example.com", emailVerified: true };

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

function overlap(a: Sticky, b: Sticky): boolean {
  const sa = STICKY_SIZES[a.kind];
  const sb = STICKY_SIZES[b.kind];
  return a.x < b.x + sb.width && b.x < a.x + sa.width && a.y < b.y + sb.height && b.y < a.y + sa.height;
}

describe("0000191 POST /api/v1/canvases/{canvasId}/arrange (ADR-0197)", () => {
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

  const arrangePath = (canvasId: string) => `/api/v1/canvases/${canvasId}/arrange`;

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

  /** Seeds a messy board through the owner's own client and waits until the server holds it. */
  async function seedMessy(provider: HocuspocusProvider, canvasId: string): Promise<void> {
    const doc = provider.document;
    doc.transact(() => {
      addLane(doc, { name: "Customer", y: 0, height: 120 });
      addSticky(doc, { text: "Ordered", x: 300, y: 10 });
      addSticky(doc, { text: "Paid", x: 310, y: 20 });
      addSticky(doc, { text: "Shipped", x: 0, y: 30 });
      addSticky(doc, { text: "Customer", kind: "actor", x: 320, y: 0 });
      addSticky(doc, { text: "Late?", kind: "hotspot", x: 5, y: 40 });
    });
    await expect.poll(async () => (await stickies(canvasId)).length, { timeout: 5000 }).toBe(5);
  }

  it("answers 200 with the counts, and leaves no two stickies on top of each other", async () => {
    const canvasId = fresh("arrange");
    const provider = await claim(canvasId);
    await seedMessy(provider, canvasId);
    const agent = await issue(canvasId, "editor");
    const response = await call(agent.token, "POST", arrangePath(canvasId), {});
    expect(response.status).toBe(200);
    const body = (await response.json()) as { moved: number; lanes: number; frames: number; batch: string };
    // 0000192 (ADR-0202): a tidy that moves anything names its batch.
    expect(Object.keys(body).sort()).toEqual(["batch", "frames", "lanes", "moved"]);
    expect(body.moved).toBeGreaterThan(0);
    expect(body.lanes).toBe(1);
    expect(body.frames).toBe(0);
    const stored = await stickies(canvasId);
    for (let i = 0; i < stored.length; i += 1) {
      for (let j = i + 1; j < stored.length; j += 1) expect(overlap(stored[i]!, stored[j]!)).toBe(false);
    }
    const events = stored.filter((s) => s.kind === "domain-event").sort((a, b) => a.x - b.x);
    expect(events.map((s) => s.text)).toEqual(["Shipped", "Ordered", "Paid"]);
    expect(events[1]!.x - events[0]!.x).toBe(STICKY_SIZES["domain-event"].width + TIDY_GAP);

    // A person with write access may tidy too, and a tidy board answers zero moves.
    const again = await call(owner, "POST", arrangePath(canvasId), {});
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ moved: 0, lanes: 0, frames: 0 });
  });

  it("refuses a viewer with 403 read-only and moves nothing", async () => {
    const canvasId = fresh("arrange-viewer");
    const provider = await claim(canvasId);
    await seedMessy(provider, canvasId);
    const before = await stickies(canvasId);
    const agent = await issue(canvasId, "viewer");
    await server.accessStore.putInvite(canvasId, viewer.email ?? "", "viewer", owner.sub);
    const person = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(viewer) });
    providers.push(person);
    await waitForSynced(person);
    expect(await errorOf(await call(agent.token, "POST", arrangePath(canvasId), {}))).toEqual([403, "read-only"]);
    expect(await errorOf(await call(viewer, "POST", arrangePath(canvasId), {}))).toEqual([403, "read-only"]);
    expect(await stickies(canvasId)).toEqual(before);
  });

  it("refuses a body with an unknown field, or one that is not an object, with 400 invalid-body", async () => {
    const canvasId = fresh("arrange-invalid");
    const provider = await claim(canvasId);
    await seedMessy(provider, canvasId);
    const before = await stickies(canvasId);
    expect(await errorOf(await call(owner, "POST", arrangePath(canvasId), { layout: "grid" }))).toEqual([400, "invalid-body"]);
    expect(await errorOf(await call(owner, "POST", arrangePath(canvasId), []))).toEqual([400, "invalid-body"]);
    expect(await errorOf(await call(owner, "POST", arrangePath(canvasId), undefined, "not json"))).toEqual([400, "invalid-body"]);
    expect(await stickies(canvasId)).toEqual(before);
  });

  it("a Yjs client sees the whole tidy arrive in one update", async () => {
    const canvasId = fresh("arrange-one-update");
    const browser = await claim(canvasId);
    await seedMessy(browser, canvasId);
    let updates = 0;
    browser.document.on("update", () => {
      updates += 1;
    });
    const moves: number[] = [];
    stickiesOf(browser.document).observeDeep((events) => moves.push(events.length));
    const response = await call(owner, "POST", arrangePath(canvasId), {});
    expect(response.status).toBe(200);
    const { moved } = (await response.json()) as { moved: number };
    await expect.poll(() => moves.length, { timeout: 5000 }).toBe(1);
    expect(moves[0]).toBe(moved);
    expect(updates).toBe(1);
  });
});
