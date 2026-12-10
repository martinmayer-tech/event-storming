import pg from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { HISTORY_CAP, createPostgresHistoryStore, type HistoryEntry, type NewHistoryEntry } from "../src/history";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const url = testDatabaseUrl ?? "";
const CANVAS = "history-pg";

function newEntry(index: number, canvasId = CANVAS): NewHistoryEntry {
  return {
    canvasId,
    at: new Date(Date.UTC(2026, 11, 10, 9, 0, 0, index)),
    actor: index % 2 === 0 ? { kind: "agent", id: "token-1", name: "Summariser" } : { kind: "human", id: "ada-sub", name: "ada" },
    action: "add",
    stickyId: `sticky-${index}`,
    stickyKind: "command",
    excerpt: `note ${index}`,
  };
}

describeWithDatabase("history store: postgres", () => {
  const servers: SyncServer[] = [];
  const pools: pg.Pool[] = [];
  let keys: TestKeys;

  async function start(): Promise<SyncServer> {
    keys ??= await createTestKeys();
    const server = await createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
    });
    servers.push(server);
    return server;
  }

  function openPool(): pg.Pool {
    const pool = new pg.Pool({ connectionString: url });
    pools.push(pool);
    return pool;
  }

  async function addCanvas(pool: pg.Pool, canvasId: string): Promise<void> {
    await pool.query("insert into canvases (canvas_id, owner_subject) values ($1, 'owner-sub')", [canvasId]);
  }

  beforeEach(async () => {
    await resetDatabase(url);
  });

  afterEach(async () => {
    while (servers.length > 0) await servers.pop()?.stop();
    while (pools.length > 0) await pools.pop()?.end();
  });

  describe("req-003 migration 004", () => {
    it("adds canvas_history with its checks and index", async () => {
      await start();
      const pool = openPool();
      await addCanvas(pool, CANVAS);
      const index = await pool.query(
        "select indexdef from pg_indexes where tablename = 'canvas_history' and indexname = 'canvas_history_canvas_entry_idx'",
      );
      expect(index.rows[0]?.indexdef).toMatch(/\(canvas_id, entry_id DESC\)/);

      const insert = (overrides: Record<string, unknown>) => {
        const row = {
          actor_kind: "human",
          actor_name: "ada",
          action: "add",
          excerpt: "x",
          ...overrides,
        };
        return pool.query(
          `insert into canvas_history (canvas_id, actor_kind, actor_id, actor_name, action, sticky_id, sticky_kind, excerpt)
           values ($1, $2, 'id', $3, $4, 's', 'command', $5)`,
          [CANVAS, row.actor_kind, row.actor_name, row.action, row.excerpt],
        );
      };
      await expect(insert({})).resolves.toBeDefined();
      await expect(insert({ actor_kind: "robot" })).rejects.toMatchObject({ code: "23514" });
      await expect(insert({ actor_name: "" })).rejects.toMatchObject({ code: "23514" });
      await expect(insert({ actor_name: "n".repeat(65) })).rejects.toMatchObject({ code: "23514" });
      await expect(insert({ action: "move" })).rejects.toMatchObject({ code: "23514" });
      await expect(insert({ excerpt: "e".repeat(81) })).rejects.toMatchObject({ code: "23514" });

      await pool.query("delete from canvases where canvas_id = $1", [CANVAS]);
      const left = await pool.query("select count(*)::int as count from canvas_history");
      expect(left.rows[0]?.count).toBe(0);
    });
  });

  describe("req-003 AC-2 the cap bounds the table", () => {
    it("keeps exactly the newest 10,000 rows after 10,005 inserts", { timeout: 180000 }, async () => {
      await start();
      const pool = openPool();
      await addCanvas(pool, CANVAS);
      await addCanvas(pool, "history-other");
      const store = createPostgresHistoryStore({ pool });
      await store.append(newEntry(0, "history-other"));
      const first = await store.append(newEntry(0));
      for (let i = 1; i < HISTORY_CAP + 5; i++) await store.append(newEntry(i));

      const counts = await pool.query<{ canvas_id: string; count: number; oldest: string }>(
        "select canvas_id, count(*)::int as count, min(entry_id)::text as oldest from canvas_history group by canvas_id order by canvas_id",
      );
      expect(counts.rows.map((row) => [row.canvas_id, row.count])).toEqual([
        ["history-other", 1],
        [CANVAS, 10000],
      ]);
      expect(BigInt(counts.rows[1]?.oldest ?? "0")).toBe(BigInt(first.id) + 5n);
      const page = await store.page(CANVAS, undefined, 1);
      expect(page.entries[0]?.excerpt).toBe(`note ${HISTORY_CAP + 4}`);
    });
  });

  describe("req-003 AC-3 history survives a restart", () => {
    it("returns the 3 entries newest first with the same ids, actors, and excerpts", async () => {
      const first = await start();
      const before = openPool();
      await addCanvas(before, CANVAS);
      const store = createPostgresHistoryStore({ pool: before });
      const written: HistoryEntry[] = [];
      for (let i = 0; i < 3; i++) written.push(await store.append(newEntry(i)));
      await first.stop();
      servers.splice(servers.indexOf(first), 1);
      await before.end();
      pools.splice(pools.indexOf(before), 1);

      await start();
      const restarted = createPostgresHistoryStore({ pool: openPool() });
      const page = await restarted.page(CANVAS, undefined, 50);
      expect(page).toEqual({ entries: [...written].reverse(), next: null });
      expect(page.entries.map((entry) => entry.actor.name)).toEqual(["Summariser", "ada", "Summariser"]);
    });
  });

  describe("req-003 page read and merge", () => {
    it("pages by before and limit with next, and merges an entry in place", async () => {
      await start();
      const pool = openPool();
      await addCanvas(pool, CANVAS);
      const store = createPostgresHistoryStore({ pool });
      const ids: string[] = [];
      for (let i = 0; i < 5; i++) ids.push((await store.append(newEntry(i))).id);

      const one = await store.page(CANVAS, undefined, 2);
      expect(one.entries.map((entry) => entry.id)).toEqual([ids[4], ids[3]]);
      expect(one.next).toBe(ids[3]);
      const two = await store.page(CANVAS, one.next ?? undefined, 2);
      expect(two.entries.map((entry) => entry.id)).toEqual([ids[2], ids[1]]);
      const three = await store.page(CANVAS, two.next ?? undefined, 2);
      expect(three).toEqual({ entries: [expect.objectContaining({ id: ids[0] })], next: null });
      expect(await store.page("no-such-canvas", undefined, 50)).toEqual({ entries: [], next: null });

      const later = new Date(Date.UTC(2026, 11, 10, 9, 0, 3));
      const merged = await store.mergeLatest(CANVAS, ids[1] ?? "", later, "merged text");
      expect(merged).toMatchObject({ id: ids[1], action: "add", at: later.toISOString(), excerpt: "merged text" });
      expect(await store.mergeLatest(CANVAS, "999999999", later, "x")).toBeNull();
    });
  });
});
