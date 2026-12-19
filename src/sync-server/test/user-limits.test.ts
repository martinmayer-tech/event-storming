import { randomUUID } from "node:crypto";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { MAX_CANVAS_STICKIES, stickiesOf, updateSticky, deleteSticky } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  CanvasLimitError,
  MAX_OWNED_CANVASES,
  createMemoryAccessStore,
  createPostgresAccessStore,
  type AccessStore,
} from "../src/access";
import { CALL_RATE_LIMIT, WRITE_RATE_LIMIT, createCallLimiter } from "../src/rateLimit";
import { createSyncServer } from "../src/index";
import { createPostgresStorage, type PostgresStorage } from "../src/storage";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const other: TestUser = { sub: "other-sub", email: "other@example.com", emailVerified: true };
const asUser = (subject: string) => ({ subject, emailVerified: false });

/** One person owns at most a set number of canvases (ADR-0151). */
function ownerCapContract(open: () => AccessStore): void {
  it("AC-2: refuses a claim past the cap and claims nothing", async () => {
    const store = open();
    expect(await store.resolveRole("one", asUser("ada"))).toBe("owner");
    expect(await store.resolveRole("two", asUser("ada"))).toBe("owner");
    await expect(store.resolveRole("three", asUser("ada"))).rejects.toBeInstanceOf(CanvasLimitError);
    expect(await store.canvasExists("three")).toBe(false);
    expect(await store.resolveRole("one", asUser("ada"))).toBe("owner");
    expect(await store.resolveRole("three", asUser("bob"))).toBe("owner");
    // A canvas of another owner answers as before, with no word of the cap.
    expect(await store.resolveRole("three", asUser("ada"))).toBeNull();
  });

  it("AC-2: claims that run together stay within the cap", async () => {
    const store = open();
    const ids = ["a", "b", "c", "d", "e"];
    const results = await Promise.allSettled(ids.map((id) => store.resolveRole(id, asUser("ada"))));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(2);
    const held = await Promise.all(ids.map((id) => store.canvasExists(id)));
    expect(held.filter(Boolean)).toHaveLength(2);
  });
}

describe("req-001-signed-in-user-limits (0000135): owner cap, memory", () => {
  ownerCapContract(() => createMemoryAccessStore({ log: () => {}, maxOwnedCanvases: 2 }));
});

describeWithDatabase("req-001-signed-in-user-limits (0000135): owner cap, postgres", () => {
  let storage: PostgresStorage;
  const events: string[] = [];
  beforeEach(async () => {
    events.length = 0;
    await resetDatabase(testDatabaseUrl ?? "");
    storage = createPostgresStorage({ databaseUrl: testDatabaseUrl ?? "", log: () => {} });
    await storage.start();
  });
  afterEach(async () => {
    // A refusal is no storage fault.
    expect(events).not.toContain("storage-error");
    await storage.stop();
  });
  ownerCapContract(() =>
    createPostgresAccessStore({ pool: storage.pool, log: (event) => events.push(String(event.event)), maxOwnedCanvases: 2 }),
  );
});

describe("req-001-signed-in-user-limits (0000135): call limiter", () => {
  it("AC-3: counts writes within all calls, and frees both after the window", () => {
    let at = 0;
    const limiter = createCallLimiter({ now: () => at });
    for (let i = 0; i < WRITE_RATE_LIMIT; i += 1) expect(limiter.take("ada", true)).toBe(true);
    expect(limiter.take("ada", true)).toBe(false);
    // The refused write still counts as a call, so a flood of writes also ends the reads.
    for (let i = 0; i < CALL_RATE_LIMIT - WRITE_RATE_LIMIT - 1; i += 1) expect(limiter.take("ada", false)).toBe(true);
    expect(limiter.take("ada", false)).toBe(false);
    expect(limiter.take("bob", true)).toBe(true);
    at = 10_000;
    expect(limiter.take("ada", true)).toBe(true);
  });
});

describe("req-001-signed-in-user-limits (0000135): a running server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let clock = Date.now();
  const providers: HocuspocusProvider[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      now: () => clock,
      logger: () => {},
      accessStore: createMemoryAccessStore({ log: () => {}, maxOwnedCanvases: 3 }),
    });
  });
  beforeEach(() => {
    clock += 10_000;
  });
  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });
  afterAll(async () => {
    await server?.stop();
  });

  /** Opens a canvas and answers "synced" or the reason of a refusal. */
  async function open(canvasId: string, user = owner): Promise<{ provider: HocuspocusProvider; result: string }> {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      document: new Y.Doc(),
      token: () => keys.sign(user),
    });
    providers.push(provider);
    const result = await new Promise<string>((resolve) => {
      provider.on("synced", () => resolve("synced"));
      provider.on("authenticationFailed", ({ reason }: { reason: string }) => resolve(reason));
    });
    return { provider, result };
  }

  async function call(method: string, path: string, user = owner, body?: unknown): Promise<Response> {
    return fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/${path}`, {
      method,
      headers: { Authorization: `Bearer ${await keys.sign(user)}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  it("AC-1: a full canvas refuses each new sticky and takes edits and deletes", { timeout: 60_000 }, async () => {
    const { provider } = await open("full");
    const stickies = Array.from({ length: MAX_CANVAS_STICKIES }, () => ({
      id: randomUUID(),
      kind: "command",
      text: "a",
      x: 0,
      y: 0,
      createdAt: 1,
    }));
    const file = { format: "eventstorming-canvas", version: 2, canvasId: "full", exportedAt: "", stickies };
    expect((await call("POST", "full/import", owner, file)).status).toBe(200);

    const add = await call("POST", "full/stickies", owner, { text: "late", x: 0, y: 0 });
    expect([add.status, await add.json()]).toEqual([409, { error: "canvas-full" }]);
    const more = { ...file, stickies: [{ ...stickies[0], id: randomUUID() }] };
    const again = await call("POST", "full/import", owner, more);
    expect([again.status, await again.json()]).toEqual([409, { error: "canvas-full" }]);

    await expect.poll(() => stickiesOf(provider.document).size, { timeout: 20_000 }).toBe(MAX_CANVAS_STICKIES);
    const [first, second] = stickies.map((sticky) => sticky.id) as [string, string];
    updateSticky(provider.document, first, { x: 7 });
    deleteSticky(provider.document, second);
    await expect.poll(async () => (await call("GET", `full/stickies/${second}`)).status).toBe(404);
    expect(await (await call("GET", `full/stickies/${first}`)).json()).toMatchObject({ x: 7 });

    // A client that skips the model writes two stickies in one update, one more than fits.
    const closed = new Promise<string>((resolve) => {
      provider.on("close", ({ event }: { event: { reason: string } }) => resolve(event.reason));
    });
    const map = stickiesOf(provider.document);
    provider.document.transact(() => {
      for (const id of [randomUUID(), randomUUID()]) {
        map.set(id, new Y.Map<unknown>(Object.entries({ ...stickies[0], id })));
      }
    });
    expect(await closed).toBe("invalid-update");
    expect(((await (await call("GET", "full/stickies")).json()) as unknown[]).length).toBe(MAX_CANVAS_STICKIES - 1);
  });

  it("AC-2: the server names the owner cap when it refuses a new canvas", async () => {
    expect((await open("mine-1", other)).result).toBe("synced");
    expect((await open("mine-2", other)).result).toBe("synced");
    expect((await open("mine-3", other)).result).toBe("synced");
    expect((await open("mine-4", other)).result).toBe("canvas-limit");
    expect((await open("mine-1", other)).result).toBe("synced");
    expect(MAX_OWNED_CANVASES).toBe(500);
  });

  it("AC-3: one caller meets the limit on both APIs, and another caller does not", async () => {
    await open("calls");
    await server.accessStore.putInvite("calls", other.email ?? "", "editor", owner.sub);
    await open("calls", other);
    const statuses: number[] = [];
    for (let i = 0; i < CALL_RATE_LIMIT; i += 1) {
      statuses.push((await call("GET", i % 2 === 0 ? "calls/phase" : "calls/members")).status);
    }
    expect(new Set(statuses)).toEqual(new Set([200]));
    for (const path of ["calls/phase", "calls/members"]) {
      const refused = await call("GET", path);
      expect([refused.status, await refused.json()]).toEqual([429, { error: "rate-limited" }]);
    }
    expect((await call("GET", "calls/phase", other)).status).toBe(200);
    clock += 10_000;
    expect((await call("GET", "calls/phase")).status).toBe(200);
  });

  it("AC-3: writes have a lower limit, and a refused write changes nothing", async () => {
    await open("writes");
    for (let i = 0; i < WRITE_RATE_LIMIT; i += 1) {
      expect((await call("PUT", "writes/phase", owner, { phase: "process-modelling" })).status).toBe(200);
    }
    expect((await call("PUT", "writes/phase", owner, { phase: "software-design" })).status).toBe(429);
    expect(await (await call("GET", "writes/phase")).json()).toEqual({ phase: "process-modelling" });
  });
});
