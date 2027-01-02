// 0000246 REQ-002: the PostgreSQL board file store of migration 014 (ADR-0252).
import pg from "pg";
import { afterEach, beforeEach, expect, it } from "vitest";
import { MAX_CANVAS_FILES, createMemoryBoardFileStore, createPostgresBoardFileStore, type BoardFileStore, type NewBoardFile } from "../src/boardFiles";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN } from "./tokens";

const url = testDatabaseUrl ?? "";

function upload(canvasId: string, bytes = new Uint8Array([1, 2, 3])): NewBoardFile {
  return { canvasId, kind: "file", mediaType: "application/octet-stream", name: "notes.txt", width: null, height: null, createdBy: { kind: "human", subject: "owner-sub" }, bytes };
}

async function storesAndCaps(store: BoardFileStore): Promise<void> {
  const created = await store.create(upload("files-pg"));
  expect(created.ok).toBe(true);
  if (!created.ok) return;
  expect(created.file).toMatchObject({ kind: "file", name: "notes.txt", size: 3, width: null });
  const read = await store.get("files-pg", created.file.id);
  expect(read && Array.from(read.bytes)).toEqual([1, 2, 3]);
  expect(await store.get("other-canvas", created.file.id)).toBeNull();
}

it("0000246 the memory store keeps files per canvas and refuses past the count cap", async () => {
  const store = createMemoryBoardFileStore();
  await storesAndCaps(store);
  for (let index = 1; index < MAX_CANVAS_FILES; index++) await store.create(upload("files-pg", new Uint8Array(1)));
  expect(await store.create(upload("files-pg"))).toEqual({ ok: false, reason: "full" });
});

describeWithDatabase("board file store: postgres", () => {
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

  it("stores and reads a file, and a canvas delete takes its files", async () => {
    const pool = new pg.Pool({ connectionString: url });
    pools.push(pool);
    await pool.query("insert into canvases (canvas_id, owner_subject) values ('files-pg', 'owner-sub')");
    const store = createPostgresBoardFileStore({ pool, log: () => undefined });
    await storesAndCaps(store);
    const image = await store.create({ ...upload("files-pg"), kind: "image", mediaType: "image/png", width: 2, height: 1 });
    expect(image.ok && image.file.width).toBe(2);
    await pool.query("delete from canvases where canvas_id = 'files-pg'");
    const left = await pool.query("select count(*)::int as count from canvas_files");
    expect(left.rows[0].count).toBe(0);
  });
});
