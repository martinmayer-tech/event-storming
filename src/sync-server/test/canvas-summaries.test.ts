import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, setCanvasName, setPhase } from "@event-storming/board-model";
import pg from "pg";
import { afterAll, beforeAll, expect, it } from "vitest";
import * as Y from "yjs";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

/** 0000165 REQ-002: PostgreSQL keeps a summary beside each stored canvas for the list (ADR-0181). */

const url = testDatabaseUrl ?? "";
const owner: TestUser = { sub: "summary-owner", email: "summary-owner@example.com", emailVerified: true };

interface ListEntry {
  canvasId: string;
  name: string;
  role: string;
  phase: string;
  changedAt: string;
  preview: string[];
}

async function waitFor(condition: () => Promise<boolean>, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return condition();
}

describeWithDatabase("0000165 canvas summaries in PostgreSQL (ADR-0181)", () => {
  let server: Awaited<ReturnType<typeof createSyncServer>>;
  let keys: TestKeys;
  let pool: pg.Pool;
  const providers: HocuspocusProvider[] = [];

  async function list(): Promise<ListEntry[]> {
    const response = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases`, {
      headers: { Authorization: `Bearer ${await keys.sign(owner)}` },
    });
    expect(response.status).toBe(200);
    return ((await response.json()) as { canvases: ListEntry[] }).canvases;
  }

  async function open(canvasId: string): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    expect(await waitFor(async () => provider.isSynced)).toBe(true);
    return provider;
  }

  beforeAll(async () => {
    await resetDatabase(url);
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
    });
    pool = new pg.Pool({ connectionString: url });
  });

  afterAll(async () => {
    for (const provider of providers) provider.destroy();
    await server?.stop();
    await pool?.end();
  });

  it("AC-1: a store writes the name, phase, and preview, and a read keeps the change time", async () => {
    const browser = await open("summary-live");
    browser.document.transact(() => {
      setCanvasName(browser.document, "Billing incidents");
      setPhase(browser.document, "software-design");
    });
    addSticky(browser.document, { text: "Refund", kind: "command", x: 10, y: 0 });
    const entry = async () => (await list()).find((candidate) => candidate.canvasId === "summary-live");
    expect(await waitFor(async () => (await entry())?.name === "Billing incidents")).toBe(true);
    expect(await entry()).toMatchObject({ role: "owner", phase: "software-design", preview: ["command"] });
    const row = await pool.query("select name, phase, preview from canvas_documents where canvas_id = 'summary-live'");
    expect(row.rows[0]).toEqual({ name: "Billing incidents", phase: "software-design", preview: ["command"] });

    const before = (await entry())?.changedAt;
    await new Promise((resolve) => setTimeout(resolve, 30));
    const read = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/summary-live/stickies`, {
      headers: { Authorization: `Bearer ${await keys.sign(owner)}` },
    });
    expect(read.status).toBe(200);
    expect((await entry())?.changedAt).toBe(before);
  });

  it("AC-2: a row stored before the summary columns gets its summary from the state once", async () => {
    const doc = new Y.Doc();
    setCanvasName(doc, "Onboarding Big Picture");
    addSticky(doc, { text: "Signed up", kind: "domain-event", x: 0, y: 0 });
    addSticky(doc, { text: "Who pays?", kind: "hotspot", x: 50, y: 0 });
    await pool.query("insert into canvases (canvas_id, owner_subject) values ('summary-old', $1)", [owner.sub]);
    await pool.query("insert into canvas_members (canvas_id, subject, role) values ('summary-old', $1, 'owner')", [owner.sub]);
    await pool.query(
      "insert into canvas_documents (canvas_id, state, updated_at) values ('summary-old', $1, '2026-11-30T10:00:00Z')",
      [Buffer.from(Y.encodeStateAsUpdate(doc))],
    );

    const entry = (await list()).find((candidate) => candidate.canvasId === "summary-old");
    expect(entry).toMatchObject({
      name: "Onboarding Big Picture",
      phase: "big-picture",
      preview: ["domain-event", "hotspot"],
      changedAt: "2026-11-30T10:00:00.000Z",
    });
    const row = await pool.query("select name, phase, preview from canvas_documents where canvas_id = 'summary-old'");
    expect(row.rows[0]).toEqual({ name: "Onboarding Big Picture", phase: "big-picture", preview: ["domain-event", "hotspot"] });
  });
});
