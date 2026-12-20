import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, updateSticky } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };

interface Entry {
  id: string;
  action: string;
  stickyId: string;
  excerpt: string;
  actor: { kind: string; id: string; name: string };
}

async function waitFor(condition: () => boolean | Promise<boolean>, timeoutMs = WAIT_LIMIT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return condition();
}

function waitForSynced(provider: HocuspocusProvider, timeoutMs = WAIT_LIMIT_MS): Promise<void> {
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

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
}

function harness(getServer: () => SyncServer, getKeys: () => TestKeys) {
  const providers: HocuspocusProvider[] = [];

  /** Connects a provider and collects each history push it receives. */
  function connect(canvasId: string, user: TestUser) {
    const pushes: { entry: Entry; at: number }[] = [];
    const provider = new HocuspocusProvider({
      url: getServer().url,
      name: canvasId,
      token: () => getKeys().sign(user),
      onStateless: ({ payload }) => {
        const message = JSON.parse(payload) as { type: string; entry?: Entry };
        if (message.type === "history" && message.entry) {
          // canvas-web skips a closed panel's pushes by this prefix, so `type` must come first.
          expect(payload.startsWith('{"type":"history"')).toBe(true);
          pushes.push({ entry: message.entry, at: performance.now() });
        }
      },
    });
    providers.push(provider);
    return { provider, pushes };
  }

  async function history(canvasId: string): Promise<Entry[]> {
    const response = await fetch(`http://127.0.0.1:${getServer().port}/api/v1/canvases/${canvasId}/history`, {
      headers: { Authorization: `Bearer ${await getKeys().sign(owner)}` },
    });
    expect(response.status).toBe(200);
    return ((await response.json()) as { entries: Entry[] }).entries;
  }

  function destroy(): void {
    while (providers.length > 0) providers.pop()?.destroy();
  }

  return { connect, history, destroy };
}

describe("req-003-history-recorder: the server records and pushes history (U3)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const h = harness(
    () => server,
    () => keys,
  );

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
    });
  });

  afterEach(() => h.destroy());

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: a Yjs edit with no event stream open records a history entry with the verified name", async () => {
    const canvasId = "wiring-record";
    const { provider } = h.connect(canvasId, owner);
    await waitForSynced(provider);
    const sticky = addSticky(provider.document, { text: "Order placed", x: 0, y: 0 });

    expect(await waitFor(async () => (await h.history(canvasId)).length === 1)).toBe(true);
    const [entry] = await h.history(canvasId);
    expect(entry).toMatchObject({
      action: "add",
      stickyId: sticky.id,
      excerpt: "Order placed",
      actor: { kind: "human", id: owner.sub, name: "olive" },
    });
  });

  it("AC-1: a reloaded canvas records again, once per edit", async () => {
    const canvasId = "wiring-reload";
    const first = h.connect(canvasId, owner);
    await waitForSynced(first.provider);
    addSticky(first.provider.document, { text: "First", x: 0, y: 0 });
    expect(await waitFor(async () => (await h.history(canvasId)).length === 1)).toBe(true);
    h.destroy();
    // Memory storage drops the document once the last connection leaves.
    await new Promise((resolve) => setTimeout(resolve, 300));

    const second = h.connect(canvasId, owner);
    await waitForSynced(second.provider);
    addSticky(second.provider.document, { text: "Second", x: 0, y: 0 });
    expect(await waitFor(async () => (await h.history(canvasId)).length === 2)).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect((await h.history(canvasId)).map((entry) => entry.excerpt)).toEqual(["Second", "First"]);
  });

  it("AC-2: the history push reaches another provider within 2 s at p95", async () => {
    const canvasId = "wiring-push";
    const writer = h.connect(canvasId, owner);
    const reader = h.connect(canvasId, owner);
    await Promise.all([waitForSynced(writer.provider), waitForSynced(reader.provider)]);

    const samples: number[] = [];
    for (let index = 0; index < 20; index += 1) {
      const started = performance.now();
      const sticky = addSticky(writer.provider.document, { text: `note ${index}`, x: index, y: 0 });
      expect(await waitFor(() => reader.pushes.some((push) => push.entry.stickyId === sticky.id), 3000)).toBe(true);
      const push = reader.pushes.find((candidate) => candidate.entry.stickyId === sticky.id);
      samples.push((push?.at ?? Infinity) - started);
    }
    expect(percentile(samples, 95)).toBeLessThan(2000);

    // An update also reaches the provider as a push, merged or new.
    const [first] = reader.pushes;
    const count = reader.pushes.length;
    updateSticky(writer.provider.document, first?.entry.stickyId ?? "", { text: "edited" });
    expect(await waitFor(() => reader.pushes.length > count)).toBe(true);
    expect(reader.pushes.at(-1)?.entry).toMatchObject({ stickyId: first?.entry.stickyId, excerpt: "edited" });
  });
});

describeWithDatabase("req-003-history-recorder: a PostgreSQL server keeps history (U3)", () => {
  const url = testDatabaseUrl ?? "";
  let server: SyncServer | undefined;
  let keys: TestKeys;
  const h = harness(
    () => server as SyncServer,
    () => keys,
  );

  async function start(): Promise<SyncServer> {
    return createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
    });
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    await resetDatabase(url);
  });

  afterAll(async () => {
    h.destroy();
    await server?.stop();
  });

  it("AC-1: history written through a PostgreSQL server survives a restart", async () => {
    server = await start();
    const canvasId = "wiring-pg";
    const { provider } = h.connect(canvasId, owner);
    await waitForSynced(provider);
    const sticky = addSticky(provider.document, { text: "Kept", x: 0, y: 0 });
    expect(await waitFor(async () => (await h.history(canvasId)).length === 1)).toBe(true);
    h.destroy();
    await server.stop();

    server = await start();
    const entries = await h.history(canvasId);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ stickyId: sticky.id, excerpt: "Kept", actor: { name: "olive" } });
  });
});
