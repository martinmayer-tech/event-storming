// 0000208: a page from before a restore cannot send its old board back (ADR-0214).
import pg from "pg";
import { HocuspocusProvider, HocuspocusProviderWebsocket } from "@hocuspocus/provider";
import { addSticky, listStickies } from "@event-storming/board-model";
import { afterEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { epochMatches, FIRST_EPOCH, readRestoreEpoch, RESTORED_REASON } from "../src/restoreEpoch";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const user = { sub: "epoch-user", email: "epoch@example.com", emailVerified: true };
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil(condition: () => boolean, timeoutMs = 10_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await sleep(20);
  }
  return condition();
}

interface Client {
  provider: HocuspocusProvider;
  refusals: string[];
  pushes: string[];
}

const servers: SyncServer[] = [];
const clients: Client[] = [];
let keys: TestKeys;
const logs: LogEvent[] = [];

async function start(options: { restoreEpoch?: string; databaseUrl?: string } = {}): Promise<SyncServer> {
  keys ??= await createTestKeys();
  const server = await createSyncServer({
    port: 0,
    auth: { verifier: keys.verifier },
    allowedOrigins: [TEST_ORIGIN],
    logger: (event) => {
      logs.push(event);
    },
    ...options,
  });
  servers.push(server);
  return server;
}

function open(server: SyncServer, canvasId: string, epoch: string | null): Client {
  const url = epoch === null ? server.url : `${server.url}/?epoch=${encodeURIComponent(epoch)}`;
  const client: Client = { refusals: [], pushes: [], provider: undefined as never };
  const socket = new HocuspocusProviderWebsocket({ url });
  client.provider = new HocuspocusProvider({
    websocketProvider: socket,
    name: canvasId,
    token: () => keys.sign(user),
    onAuthenticationFailed: ({ reason }) => client.refusals.push(reason),
    onStateless: ({ payload }) => client.pushes.push(payload),
  });
  client.provider.attach();
  socket.connect();
  clients.push(client);
  return client;
}

afterEach(async () => {
  while (clients.length > 0) {
    const { provider } = clients.pop()!;
    provider.destroy();
    provider.configuration.websocketProvider.destroy();
  }
  while (servers.length > 0) await servers.pop()?.stop();
  logs.length = 0;
});

describe("0000208 the restore epoch", () => {
  it("accepts a page with an empty board, or with the current epoch, and refuses any other", () => {
    expect(epochMatches(null, "E1")).toBe(true);
    expect(epochMatches("E1", "E1")).toBe(true);
    expect(epochMatches(FIRST_EPOCH, "E1")).toBe(false);
    expect(epochMatches("", "E1")).toBe(false);
  });

  it("refuses a page with an older epoch before any of its board reaches the server", async () => {
    const server = await start({ restoreEpoch: "E1" });
    const stale = open(server, "epoch-stale", "E0");
    addSticky(stale.provider.document, { text: "from before the restore", x: 0, y: 0 });
    expect(await waitUntil(() => stale.refusals.length > 0)).toBe(true);
    expect(stale.refusals).toEqual([RESTORED_REASON]);
    expect(logs).toContainEqual(expect.objectContaining({ event: "rejected", canvasId: "epoch-stale", reason: RESTORED_REASON }));

    const fresh = open(server, "epoch-stale", null);
    expect(await waitUntil(() => fresh.provider.isSynced)).toBe(true);
    // Give a late message from the refused page time to arrive. None may.
    await sleep(200);
    expect(listStickies(fresh.provider.document)).toEqual([]);
  });

  it("tells a page the epoch, and accepts it again on its next connection", async () => {
    const server = await start({ restoreEpoch: "E1" });
    const first = open(server, "epoch-told", null);
    expect(await waitUntil(() => first.pushes.includes('{"type":"epoch","epoch":"E1"}'))).toBe(true);
    const again = open(server, "epoch-told", "E1");
    expect(await waitUntil(() => again.provider.isSynced)).toBe(true);
    expect(again.refusals).toEqual([]);
  });

  it("uses the first epoch in memory mode", async () => {
    const server = await start();
    const page = open(server, "epoch-memory", FIRST_EPOCH);
    expect(await waitUntil(() => page.pushes.includes('{"type":"epoch","epoch":"0"}'))).toBe(true);
    expect(page.refusals).toEqual([]);
  });
});

describeWithDatabase("0000208 the restore epoch in PostgreSQL", () => {
  const url = testDatabaseUrl ?? "";

  it(
    "starts at the first epoch, and a restart reads the epoch that restore.sh wrote",
    { timeout: PATIENCE_MS * 2 },
    async () => {
      await resetDatabase(url);
      const server = await start({ databaseUrl: url });
      const pool = new pg.Pool({ connectionString: url });
      try {
        expect(await readRestoreEpoch(pool)).toBe(FIRST_EPOCH);
        const before = open(server, "epoch-db", null);
        expect(await waitUntil(() => before.provider.isSynced, PATIENCE_MS)).toBe(true);
        addSticky(before.provider.document, { text: "after the backup", x: 0, y: 0 });
        expect(await waitUntil(() => before.provider.unsyncedChanges === 0, PATIENCE_MS)).toBe(true);
        before.provider.destroy();
        await servers.pop()?.stop();

        // The same statement as deploy/server/restore.sh.
        await pool.query(
          "insert into restore_epoch (only_row, epoch) values (true, $1) on conflict (only_row) do update set epoch = excluded.epoch",
          ["20261230T101500Z-from-20261220T030000Z"],
        );
        await pool.query("update canvas_documents set state = $1 where canvas_id = 'epoch-db'", [Buffer.from([0, 0])]);
        const restored = await start({ databaseUrl: url });
        const stale = open(restored, "epoch-db", FIRST_EPOCH);
        addSticky(stale.provider.document, { text: "after the backup", x: 0, y: 0 });
        expect(await waitUntil(() => stale.refusals.length > 0, PATIENCE_MS)).toBe(true);
        expect(stale.refusals).toEqual([RESTORED_REASON]);
        const fresh = open(restored, "epoch-db", null);
        expect(await waitUntil(() => fresh.provider.isSynced, PATIENCE_MS)).toBe(true);
        expect(listStickies(fresh.provider.document)).toEqual([]);
        const told = '{"type":"epoch","epoch":"20261230T101500Z-from-20261220T030000Z"}';
        expect(await waitUntil(() => fresh.pushes.includes(told))).toBe(true);
      } finally {
        await pool.end();
      }
    },
  );
});
