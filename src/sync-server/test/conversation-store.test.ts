// 0000214: the conversation stores of ADR-0216, in memory and in PostgreSQL (migration 013).
import pg from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  MAX_KEPT_MESSAGES,
  createMemoryConversationStore,
  createPostgresConversationStore,
  normaliseGroupName,
  type ConversationStore,
} from "../src/conversations";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN } from "./tokens";

const ana = { subject: "ana-sub", name: "Ana" };
const bo = { subject: "bo-sub", name: "Bo" };
const cy = { subject: "cy-sub", name: "Cy" };

/** The rules both stores keep. */
function contract(make: () => Promise<ConversationStore>, board: (canvasId: string) => Promise<void>) {
  it("makes one direct pair for two people, counts unread messages, and keeps the read number", async () => {
    await board("pair");
    const store = await make();
    const pair = await store.direct("pair", ana, bo);
    expect(pair && (await store.direct("pair", bo, ana))?.id).toBe(pair?.id);
    if (!pair) return;
    const first = await store.post(pair.id, { ...ana, kind: "human" }, "hello");
    await store.post(pair.id, { ...ana, kind: "human" }, "again");
    expect((await store.listFor("pair", bo.subject))[0]).toMatchObject({ unread: 2, lastSeq: first.seq + 1 });
    expect((await store.listFor("pair", ana.subject))[0]).toMatchObject({ unread: 0 });
    await store.markRead(pair.id, bo.subject, first.seq);
    await store.markRead(pair.id, bo.subject, 0);
    expect((await store.listFor("pair", bo.subject))[0]?.unread).toBe(1);
    expect((await store.messages(pair.id, first.seq, 10)).map((message) => message.text)).toEqual(["again"]);
    expect(await store.listFor("pair", cy.subject)).toEqual([]);
  });

  it("keeps group names unique in any case, and reports who left on an update", async () => {
    await board("groups");
    const store = await make();
    const made = await store.createGroup("groups", "Facilitators", [ana, bo, ana], "owner");
    expect(made.ok && made.conversation.members.map((member) => member.subject).sort()).toEqual([ana.subject, bo.subject]);
    expect(await store.createGroup("groups", "FACILITATORS", [], "owner")).toEqual({ ok: false, reason: "name-taken" });
    if (!made.ok) return;
    const changed = await store.updateGroup("groups", made.conversation.id, { members: [ana, cy] });
    expect(changed.ok && changed.removed).toEqual([bo.subject]);
    expect(await store.updateGroup("other", made.conversation.id, { name: "x" })).toEqual({ ok: false, reason: "not-found" });
    expect((await store.groups("groups")).map((group) => group.name)).toEqual(["Facilitators"]);
    expect((await store.deleteGroup("groups", made.conversation.id))?.sort()).toEqual([ana.subject, cy.subject]);
    expect(await store.get("groups", made.conversation.id)).toBeNull();
  });

  it("takes a person out of the groups of a board, and keeps direct pairs for the other side", async () => {
    await board("leave");
    const store = await make();
    const team = await store.createGroup("leave", "Team", [ana, bo], "owner");
    const pair = await store.direct("leave", ana, bo);
    if (!team.ok || !pair) throw new Error("setup failed");
    expect((await store.leaveBoard("leave", bo.subject)).sort()).toEqual([team.conversation.id, pair.id].sort());
    expect((await store.get("leave", team.conversation.id))?.members.map((member) => member.subject)).toEqual([ana.subject]);
    expect((await store.get("leave", pair.id))?.members).toHaveLength(2);
  });

  it("renames a member on every conversation of the board", async () => {
    await board("names");
    const store = await make();
    const pair = await store.direct("names", ana, bo);
    await store.rename("names", ana.subject, "Ana Lopez");
    expect((await store.get("names", pair?.id ?? ""))?.members.find((member) => member.subject === ana.subject)?.name).toBe("Ana Lopez");
  });
}

describe("conversation store: memory", () => {
  contract(async () => createMemoryConversationStore(), async () => undefined);

  it("keeps the newest MAX_KEPT_MESSAGES messages of a conversation", async () => {
    const store = createMemoryConversationStore();
    const pair = await store.direct("cap", ana, bo);
    for (let index = 0; index <= MAX_KEPT_MESSAGES; index += 1) await store.post(pair?.id ?? "", { ...ana, kind: "human" }, `m${index}`);
    const kept = await store.messages(pair?.id ?? "", 0, 1);
    expect(kept[0]?.text).toBe("m1");
  });

  it("normalises group names", () => {
    expect(normaliseGroupName("  Core   team ")).toBe("Core team");
    expect(normaliseGroupName("")).toBeNull();
    expect(normaliseGroupName("x".repeat(41))).toBeNull();
    expect(normaliseGroupName("a\u0007b")).toBeNull();
    expect(normaliseGroupName(3)).toBeNull();
  });
});

describeWithDatabase("conversation store: postgres", () => {
  const url = testDatabaseUrl ?? "";
  const pools: pg.Pool[] = [];
  let pool: pg.Pool;

  beforeEach(async () => {
    await resetDatabase(url);
    const keys = await createTestKeys();
    const server = await createSyncServer({ port: 0, databaseUrl: url, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => undefined });
    await server.stop();
    pool = new pg.Pool({ connectionString: url });
    pools.push(pool);
  });

  afterEach(async () => {
    while (pools.length > 0) await pools.pop()?.end();
  });

  contract(
    async () => createPostgresConversationStore({ pool, log: () => undefined }),
    async (canvasId) => {
      await pool.query("insert into canvases (canvas_id, owner_subject) values ($1, 'owner')", [canvasId]);
    },
  );

  it("a board delete takes its conversations and messages", async () => {
    await pool.query("insert into canvases (canvas_id, owner_subject) values ('gone', 'owner')");
    const store = createPostgresConversationStore({ pool, log: () => undefined });
    const pair = await store.direct("gone", ana, bo);
    await store.post(pair?.id ?? "", { ...ana, kind: "human" }, "bye");
    await pool.query("delete from canvases where canvas_id = 'gone'");
    const left = await pool.query("select count(*)::int as n from canvas_conversation_messages");
    expect(left.rows[0]).toEqual({ n: 0 });
  });

  it("the migration runs again safely", async () => {
    const { readFile } = await import("node:fs/promises");
    const sql = await readFile(new URL("../migrations/013_conversations.sql", import.meta.url), "utf8");
    await pool.query(sql);
    await pool.query(sql);
  });
});
