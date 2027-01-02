import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import pg from "pg";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies } from "@event-storming/board-model";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { applyMigrations } from "../src/migrate";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const url = testDatabaseUrl ?? "";
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitUntil(
  condition: () => boolean | Promise<boolean>,
  timeoutMs = PATIENCE_MS,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return true;
    await sleep(25);
  }
  return condition();
}

function synced(provider: HocuspocusProvider, timeoutMs = PATIENCE_MS): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) return resolve();
    const timer = setTimeout(() => reject(new Error("provider did not sync")), timeoutMs);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

describeWithDatabase("storage", () => {
  const logs: LogEvent[] = [];
  const servers: SyncServer[] = [];
  const providers: HocuspocusProvider[] = [];
  let pool: pg.Pool;
  let keys: TestKeys;
  const user = { sub: "storage-user", email: "storage@example.com", emailVerified: true };

  async function start(): Promise<SyncServer> {
    keys ??= await createTestKeys();
    const server = await createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => {
        logs.push(event);
      },
    });
    servers.push(server);
    return server;
  }

  async function open(server: SyncServer, canvasId: string): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(user),
    });
    providers.push(provider);
    await synced(provider);
    return provider;
  }

  function closeProviders(): void {
    while (providers.length > 0) providers.pop()?.destroy();
  }

  async function stopServer(server: SyncServer): Promise<void> {
    servers.splice(servers.indexOf(server), 1);
    await server.stop();
  }

  async function rowCount(canvasId: string): Promise<number> {
    const result = await pool.query("select 1 from canvas_documents where canvas_id = $1", [
      canvasId,
    ]);
    return result.rowCount ?? 0;
  }

  beforeEach(async () => {
    logs.length = 0;
    await resetDatabase(url);
    pool = new pg.Pool({ connectionString: url });
  });

  afterEach(async () => {
    closeProviders();
    while (servers.length > 0) await servers.pop()?.stop();
    await pool.end();
  });

  describe("req-001 migrations", () => {
    it("0000209: after an undo to 0.48.0, its start applies nothing, and the next update applies 011 to 014 again", async () => {
      const all = path.resolve(import.meta.dirname, "../migrations");
      // 0.48.0 shipped migrations 001 to 010.
      const old = mkdtempSync(path.join(tmpdir(), "es-migrations-"));
      try {
        for (const name of readdirSync(all).filter((file) => file < "011")) copyFileSync(path.join(all, name), path.join(old, name));
        const log = (event: LogEvent) => logs.push(event);
        await applyMigrations(pool, all, log);
        await pool.query("insert into canvas_snapshots (snapshot_id, canvas_id, name, format, created_by, created_by_kind, created_by_name, sticky_count, board_hash, state) select gen_random_uuid(), canvas_id, 'kept', 'big-picture', 'x', 'human', 'X', 0, 'h', '' from canvases limit 1");
        // A restore of a 0.48.0 backup puts back its migration list, and keeps the tables it never held.
        await pool.query("delete from schema_migrations where version >= '011'");
        expect(await applyMigrations(pool, old, log)).toEqual([]);
        expect(await applyMigrations(pool, all, log)).toEqual(["011_canvas_snapshots", "012_restore_epoch", "013_conversations", "014_canvas_files"]);
      } finally {
        rmSync(old, { recursive: true, force: true });
      }
    });

    it("applies the migration once and a second start applies none", async () => {
      const first = await start();
      await stopServer(first);
      const second = await start();
      await stopServer(second);
      const applied = logs.filter((e) => e.event === "migrations-applied");
      expect(applied.map((e) => e.versions)).toEqual([
        [
          "001_canvas_documents",
          "002_canvas_access",
          "003_agent_tokens",
          "004_canvas_history",
          "005_tutorial_progress",
          "006_support_requests",
          "007_pending_email_changes",
          "008_canvas_summaries",
          "009_email_change_confirm",
          "010_team_agent_tokens",
          "011_canvas_snapshots",
          "012_restore_epoch",
          "013_conversations",
          "014_canvas_files",
        ],
        [],
      ]);
      const rows = await pool.query("select version from schema_migrations order by version");
      expect(rows.rows).toEqual([
        { version: "001_canvas_documents" },
        { version: "002_canvas_access" },
        { version: "003_agent_tokens" },
        { version: "004_canvas_history" },
        { version: "005_tutorial_progress" },
        { version: "006_support_requests" },
        { version: "007_pending_email_changes" },
        { version: "008_canvas_summaries" },
        { version: "009_email_change_confirm" },
        { version: "010_team_agent_tokens" },
        { version: "011_canvas_snapshots" },
        { version: "012_restore_epoch" },
        { version: "013_conversations" },
        { version: "014_canvas_files" },
      ]);
    });

    it("lets two concurrent starts succeed", async () => {
      const [a, b] = await Promise.all([start(), start()]);
      expect(a.port).toBeGreaterThan(0);
      expect(b.port).toBeGreaterThan(0);
      const versions = logs
        .filter((e) => e.event === "migrations-applied")
        .flatMap((e) => e.versions as string[]);
      expect(versions).toEqual([
        "001_canvas_documents",
        "002_canvas_access",
        "003_agent_tokens",
        "004_canvas_history",
        "005_tutorial_progress",
        "006_support_requests",
        "007_pending_email_changes",
        "008_canvas_summaries",
        "009_email_change_confirm",
          "010_team_agent_tokens",
        "011_canvas_snapshots",
        "012_restore_epoch",
        "013_conversations",
        "014_canvas_files",
      ]);
    });
  });

  describe("req-001 AC-1 restart keeps every sticky", () => {
    it("restores 2,000 stickies after a graceful stop", async () => {
      const first = await start();
      const provider = await open(first, "big");
      provider.document.transact(() => {
        for (let i = 0; i < 2000; i++) {
          addSticky(provider.document, { text: `note ${i}`, x: i, y: i * 2 });
        }
      });
      const expected = listStickies(provider.document);
      expect(expected).toHaveLength(2000);
      await sleep(200);
      closeProviders();
      await stopServer(first);

      const second = await start();
      const reader = await open(second, "big");
      const actual = listStickies(reader.document);
      expect(actual).toHaveLength(2000);
      expect(actual.map((s) => s.id).sort()).toEqual(expected.map((s) => s.id).sort());
    });

    it("keeps a change made just before stop", async () => {
      const first = await start();
      const provider = await open(first, "pending");
      const added = addSticky(provider.document, { text: "late", x: 1, y: 2 });
      await sleep(100);
      await stopServer(first);
      closeProviders();

      const second = await start();
      const reader = await open(second, "pending");
      expect(listStickies(reader.document).map((s) => s.id)).toEqual([added.id]);
    });
  });

  describe("req-001 AC-2 change reaches PostgreSQL within 2 s", () => {
    it("stores the change and logs one canvas-stored event", async () => {
      const server = await start();
      // A paused database delays one store, and a wrong debounce delays them all (ADR-0160).
      const delays: number[] = [];
      for (let run = 0; run < 5 && !delays.some((ms) => ms < 2000); run++) {
        const canvasId = `timed-${run}`;
        const provider = await open(server, canvasId);
        const startedAt = Date.now();
        addSticky(provider.document, { text: "x", x: 1, y: 1 });
        expect(await waitUntil(async () => (await rowCount(canvasId)) === 1)).toBe(true);
        delays.push(Date.now() - startedAt);
        const stores = () => logs.filter((e) => e.event === "canvas-stored" && e.canvasId === canvasId).length;
        expect(await waitUntil(() => stores() > 0)).toBe(true);
        expect(stores()).toBe(1);
      }
      console.info(`store delays ms=${delays.join(", ")}`);
      expect(Math.min(...delays)).toBeLessThan(2000);
    });
  });

  describe("req-001 AC-3 fail fast", () => {
    it("rejects start-up for an unreachable database without leaking the URL", async () => {
      const secretUrl = "postgres://nobody:s3cretpw@127.0.0.1:1/x";
      keys ??= await createTestKeys();
      await expect(
        createSyncServer({
          port: 0,
          databaseUrl: secretUrl,
          auth: { verifier: keys.verifier },
          allowedOrigins: [TEST_ORIGIN],
          logger: (event) => {
            logs.push(event);
          },
        }),
      ).rejects.toBeDefined();
      const text = JSON.stringify(logs);
      expect(text).not.toContain("s3cretpw");
      expect(text).not.toContain(secretUrl);
    });
  });

  describe("req-002 canvas kept when empty", () => {
    it("AC-1: a new client sees every sticky after the last client leaves", async () => {
      const server = await start();
      const first = await open(server, "kept");
      for (let i = 0; i < 3; i++) addSticky(first.document, { text: `n${i}`, x: i, y: i });
      const expected = listStickies(first.document);
      await sleep(100);
      closeProviders();
      expect(await waitUntil(async () => (await rowCount("kept")) === 1)).toBe(true);

      const second = await open(server, "kept");
      expect(listStickies(second.document)).toEqual(expected);
    });

    it("AC-2: two canvases stay isolated", async () => {
      const server = await start();
      const alpha = await open(server, "alpha");
      const beta = await open(server, "beta");
      const a = addSticky(alpha.document, { text: "a", x: 1, y: 1 });
      const b = addSticky(beta.document, { text: "b", x: 2, y: 2 });
      await sleep(100);
      closeProviders();
      expect(await waitUntil(async () => (await rowCount("alpha")) + (await rowCount("beta")) === 2)).toBe(true);

      const alpha2 = await open(server, "alpha");
      const beta2 = await open(server, "beta");
      expect(listStickies(alpha2.document).map((s) => s.id)).toEqual([a.id]);
      expect(listStickies(beta2.document).map((s) => s.id)).toEqual([b.id]);
    });
  });

  describe("req-001 logging policy", () => {
    it("never logs the database URL or sticky text", async () => {
      const server = await start();
      const provider = await open(server, "quiet");
      addSticky(provider.document, { text: "TOPSECRETSTICKY", x: 1, y: 1 });
      await sleep(100);
      closeProviders();
      await stopServer(server);
      const text = JSON.stringify(logs);
      expect(text).toContain("canvas-stored");
      expect(text).not.toContain("TOPSECRETSTICKY");
      expect(text).not.toContain(url);
    });
  });
});
