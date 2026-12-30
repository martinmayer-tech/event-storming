// 0000198 REQ-002 AC-1 and AC-2: the PostgreSQL snapshot store of migration 011 (ADR-0210).
import { MAX_SNAPSHOTS, addSticky, listStickies, loadSnapshot } from "@event-storming/board-model";
import pg from "pg";
import * as Y from "yjs";
import { afterEach, beforeEach, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createPostgresSnapshotStore, snapshotOf, type SnapshotSaver } from "../src/snapshots";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN } from "./tokens";

const url = testDatabaseUrl ?? "";
const saver: SnapshotSaver = { kind: "human", subject: "owner-sub", name: "Olive" };

function board(text: string): Y.Doc {
  const doc = new Y.Doc();
  addSticky(doc, { text, x: 0, y: 0 });
  return doc;
}

describeWithDatabase("snapshot store: postgres", () => {
  const pools: pg.Pool[] = [];

  beforeEach(async () => {
    await resetDatabase(url);
    // A server start applies the migrations, then stops at once.
    const keys = await createTestKeys();
    const server = await createSyncServer({ port: 0, databaseUrl: url, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => undefined });
    await server.stop();
  });

  afterEach(async () => {
    while (pools.length > 0) await pools.pop()?.end();
  });

  function openPool(): pg.Pool {
    const pool = new pg.Pool({ connectionString: url });
    pools.push(pool);
    return pool;
  }

  it("saves, lists, reads, and deletes a snapshot, and a canvas delete takes its snapshots", async () => {
    const pool = openPool();
    await pool.query("insert into canvases (canvas_id, owner_subject) values ('snap-pg', 'owner-sub')");
    const store = createPostgresSnapshotStore({ pool, log: () => undefined });
    const first = await store.create(snapshotOf(board("Order placed"), { canvasId: "snap-pg", name: "First", automatic: false, createdBy: saver }));
    const second = await store.create(snapshotOf(board("Payment taken"), { canvasId: "snap-pg", name: "Second", automatic: true, createdBy: saver, step: "vote" }));
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.snapshot).toMatchObject({ name: "Second", step: "vote", automatic: true, stickies: 1, createdBy: saver });
    expect((await store.list("snap-pg")).map((entry) => entry.name)).toEqual(["Second", "First"]);
    const read = await store.get("snap-pg", first.snapshot.id);
    expect(read && listStickies(loadSnapshot(read.state)).map((sticky) => sticky.text)).toEqual(["Order placed"]);
    expect(await store.latestHash("snap-pg")).toBe(read && (await store.get("snap-pg", second.snapshot.id))?.hash);
    expect(await store.remove("snap-pg", first.snapshot.id)).toBe(true);
    expect(await store.remove("snap-pg", first.snapshot.id)).toBe(false);
    await pool.query("delete from canvases where canvas_id = 'snap-pg'");
    expect(await store.list("snap-pg")).toEqual([]);
  });

  it("refuses a save past the cap, and an automatic save replaces the oldest automatic snapshot", async () => {
    const pool = openPool();
    await pool.query("insert into canvases (canvas_id, owner_subject) values ('snap-cap', 'owner-sub')");
    const store = createPostgresSnapshotStore({ pool, log: () => undefined });
    const doc = board("Order placed");
    for (let index = 0; index < MAX_SNAPSHOTS; index += 1) {
      const result = await store.create(snapshotOf(doc, { canvasId: "snap-cap", name: `n${index}`, automatic: index < 2, createdBy: saver }));
      expect(result.ok).toBe(true);
    }
    expect(await store.create(snapshotOf(doc, { canvasId: "snap-cap", name: "late", automatic: false, createdBy: saver }))).toEqual({ ok: false, reason: "full" });
    const replaced = await store.create(snapshotOf(doc, { canvasId: "snap-cap", name: "auto", automatic: true, createdBy: saver }), { replaceAutomatic: true });
    expect(replaced.ok).toBe(true);
    const names = (await store.list("snap-cap")).map((entry) => entry.name);
    expect(names).toHaveLength(MAX_SNAPSHOTS);
    expect(names).not.toContain("n0");
    expect(names).toContain("n1");
  });
});
