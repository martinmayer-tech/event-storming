import pg from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { HISTORY_CAP, HISTORY_TRIM_EVERY, createPostgresHistoryStore, excerptOf, type HistoryEntry, type NewHistoryEntry } from "../src/history";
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

  describe("req-003 AC-2 the cap bounds the table (0000018 AC-3: one trim per 100 inserts)", () => {
    it("never holds more than 10,000 rows, trims every 100th insert, and trims on the first insert after a restart", { timeout: 180000 }, async () => {
      expect(HISTORY_TRIM_EVERY).toBe(100);
      await start();
      const pool = openPool();
      await addCanvas(pool, CANVAS);
      await addCanvas(pool, "history-other");
      const counts = async () => {
        const result = await pool.query<{ canvas_id: string; count: number }>(
          "select canvas_id, count(*)::int as count from canvas_history group by canvas_id order by canvas_id",
        );
        return Object.fromEntries(result.rows.map((row) => [row.canvas_id, row.count]));
      };
      const store = createPostgresHistoryStore({ pool, log: () => undefined });
      await store.append(newEntry(0, "history-other"));
      let index = 0;
      const insert = async (target: ReturnType<typeof createPostgresHistoryStore>, n: number) => {
        let last: HistoryEntry | undefined;
        for (let i = 0; i < n; i++) last = await target.append(newEntry(index++));
        return last as HistoryEntry;
      };

      await insert(store, HISTORY_CAP);
      expect(await counts()).toEqual({ "history-other": 1, [CANVAS]: 10000 });
      const newest = await insert(store, 1);
      expect(await counts()).toEqual({ "history-other": 1, [CANVAS]: 9901 });
      const oldest = await pool.query<{ oldest: string }>(
        "select min(entry_id)::text as oldest from canvas_history where canvas_id = $1",
        [CANVAS],
      );
      expect(BigInt(oldest.rows[0]?.oldest ?? "0")).toBe(BigInt(newest.id) - 9900n);
      await insert(store, 99);
      expect((await counts())[CANVAS]).toBe(10000);
      await insert(store, 1);
      expect((await counts())[CANVAS]).toBe(9901);
      await insert(store, 99);
      expect((await counts())[CANVAS]).toBe(10000);

      // A new store, as after a restart, trims on its first insert.
      const restarted = createPostgresHistoryStore({ pool, log: () => undefined });
      await insert(restarted, 1);
      expect(await counts()).toEqual({ "history-other": 1, [CANVAS]: 9901 });
      const page = await restarted.page(CANVAS, undefined, 1);
      expect(page.entries[0]?.excerpt).toBe(`note ${index - 1}`);
    });
  });

  describe("req-003 AC-3 history survives a restart", () => {
    it("returns the 3 entries newest first with the same ids, actors, and excerpts", async () => {
      const first = await start();
      const before = openPool();
      await addCanvas(before, CANVAS);
      const store = createPostgresHistoryStore({ pool: before, log: () => undefined });
      const written: HistoryEntry[] = [];
      for (let i = 0; i < 3; i++) written.push(await store.append(newEntry(i)));
      await first.stop();
      servers.splice(servers.indexOf(first), 1);
      await before.end();
      pools.splice(pools.indexOf(before), 1);

      await start();
      const restarted = createPostgresHistoryStore({ pool: openPool(), log: () => undefined });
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
      const store = createPostgresHistoryStore({ pool, log: () => undefined });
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
      const merged = await store.mergeLatest(CANVAS, ids[1] ?? "", {
        at: later,
        stickyKind: "policy",
        excerpt: "merged text",
      });
      // 0000089 REQ-001 AC-2: the merge sets the kind too (ADR-0105).
      expect(merged).toMatchObject({
        id: ids[1],
        action: "add",
        at: later.toISOString(),
        stickyKind: "policy",
        excerpt: "merged text",
      });
      const stored = (await store.page(CANVAS, undefined, 50)).entries.find((entry) => entry.id === ids[1]);
      expect(stored?.stickyKind).toBe("policy");
      expect(await store.mergeLatest(CANVAS, "999999999", { at: later, stickyKind: "policy", excerpt: "x" })).toBeNull();
    });
  });

  describe("0000065 REQ-001 AC-2 a NUL in the sticky text", () => {
    it("stores the entry and its merge with U+FFFD in the excerpt", async () => {
      await start();
      const pool = openPool();
      await addCanvas(pool, CANVAS);
      const store = createPostgresHistoryStore({ pool, log: () => undefined });
      const saved = await store.append({ ...newEntry(0), excerpt: excerptOf("a\u0000b") });
      expect(saved.excerpt).toBe("a\uFFFDb");
      const later = new Date(Date.UTC(2026, 11, 10, 9, 0, 3));
      const merged = await store.mergeLatest(CANVAS, saved.id, {
        at: later,
        stickyKind: saved.stickyKind,
        excerpt: excerptOf("\u0000c"),
      });
      expect(merged?.excerpt).toBe("\uFFFDc");
      expect((await store.page(CANVAS, undefined, 50)).entries.map((entry) => entry.excerpt)).toEqual(["\uFFFDc"]);
    });
  });
});
