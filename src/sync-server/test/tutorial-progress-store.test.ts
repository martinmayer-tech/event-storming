// 0000032 REQ-002: the tutorial progress record check and its two stores (ADR-0045).
import pg from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  MAX_PROGRESS_BODY_BYTES,
  createMemoryTutorialProgressStore,
  createPostgresTutorialProgressStore,
  isProgressRecord,
  type ProgressRecord,
} from "../src/tutorialProgress";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN } from "./tokens";

/** A version 3 record as canvas-web saves it (ADR-0044). */
export const RECORD: ProgressRecord = {
  version: 3,
  stepId: "history",
  start: { phase: "chaotic-exploration", stickies: [{ id: "a", kind: "domain-event", x: 1, y: 2, note: false }] },
  events: ["history-opened"],
  heard: true,
};

describe("req-002 record check", () => {
  it("accepts a version 3 record", () => {
    expect(isProgressRecord(RECORD)).toBe(true);
    expect(isProgressRecord({ ...RECORD, events: [], heard: false })).toBe(true);
  });

  it.each([
    ["a non-object", "text"],
    ["an array", [RECORD]],
    ["version 2", { ...RECORD, version: 2 }],
    ["an empty step id", { ...RECORD, stepId: "" }],
    ["a 65-character step id", { ...RECORD, stepId: "s".repeat(65) }],
    ["no snapshot", { ...RECORD, start: null }],
    ["a snapshot without stickies", { ...RECORD, start: { phase: "big-picture" } }],
    ["a snapshot with a number phase", { ...RECORD, start: { phase: 1, stickies: [] } }],
    ["four events", { ...RECORD, events: ["a", "b", "c", "d"] }],
    ["a number event", { ...RECORD, events: [1] }],
    ["a 33-character event", { ...RECORD, events: ["e".repeat(33)] }],
    ["a string heard", { ...RECORD, heard: "true" }],
  ])("refuses %s", (_name, value) => {
    expect(isProgressRecord(value)).toBe(false);
  });

  it("caps the body at 256 KiB", () => {
    expect(MAX_PROGRESS_BODY_BYTES).toBe(256 * 1024);
  });
});

describe("req-002 memory store", () => {
  it("keeps one record per canvas and subject", async () => {
    const store = createMemoryTutorialProgressStore();
    expect(await store.get("c1", "ada")).toBeNull();
    await store.put("c1", "ada", RECORD);
    await store.put("c1", "ada", { ...RECORD, stepId: "chat" });
    await store.put("c1", "bob", { ...RECORD, stepId: "welcome" });
    expect(await store.get("c1", "ada")).toEqual({ ...RECORD, stepId: "chat" });
    expect(await store.get("c1", "bob")).toEqual({ ...RECORD, stepId: "welcome" });
    expect(await store.get("c2", "ada")).toBeNull();
  });

  it("returns a copy, so a caller can't change the stored record", async () => {
    const store = createMemoryTutorialProgressStore();
    await store.put("c1", "ada", RECORD);
    const first = (await store.get("c1", "ada")) as ProgressRecord;
    first.events.push("chat-sent");
    expect(await store.get("c1", "ada")).toEqual(RECORD);
  });
});

describeWithDatabase("req-002 AC-3 postgres store", () => {
  const url = testDatabaseUrl ?? "";
  let pool: pg.Pool;
  let server: Awaited<ReturnType<typeof createSyncServer>> | undefined;

  beforeEach(async () => {
    await resetDatabase(url);
    // A server start runs the migrations.
    const keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
    });
    pool = new pg.Pool({ connectionString: url });
    await pool.query("insert into canvases (canvas_id, owner_subject) values ('progress-pg', 'owner-sub')");
  });

  afterEach(async () => {
    await server?.stop();
    await pool.end();
  });

  it("replaces the record on a second write and drops it with the canvas", async () => {
    const store = createPostgresTutorialProgressStore({ pool, log: () => undefined });
    expect(await store.get("progress-pg", "ada")).toBeNull();
    await store.put("progress-pg", "ada", RECORD);
    await store.put("progress-pg", "ada", { ...RECORD, stepId: "chat" });
    expect(await store.get("progress-pg", "ada")).toEqual({ ...RECORD, stepId: "chat" });
    const rows = await pool.query("select subject from tutorial_progress where canvas_id = 'progress-pg'");
    expect(rows.rows).toEqual([{ subject: "ada" }]);

    await pool.query("delete from canvases where canvas_id = 'progress-pg'");
    const left = await pool.query("select count(*)::int as n from tutorial_progress");
    expect(left.rows[0]).toEqual({ n: 0 });
  });
});
