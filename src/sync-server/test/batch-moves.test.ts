// 0000192 REQ-004: an agent's tidy lands as one batch that a person undoes from the History panel (ADR-0202).
import { HocuspocusProvider } from "@hocuspocus/provider";
import {
  MOVES_ROOT,
  addLane,
  addSticky,
  arrangeBoard,
  listAgentBatches,
  listMoveRecords,
  listStickies,
  undoBatch,
  type Sticky,
} from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { createSyncServer } from "../src/index";
import { INVALID_UPDATE_REASON, createUpdateCheck } from "../src/updateCheck";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "moves-owner", email: "moves-owner@example.com", emailVerified: true };
const BATCH = "2d9c1e6f-3b4a-4c5d-8e9f-0a1b2c3d4e5f";
const AGENT = "agent:5c0ffee0-0000-4000-8000-000000000001";

function capture(doc: Y.Doc, change: () => void): Uint8Array {
  let captured: Uint8Array | undefined;
  const take = (update: Uint8Array) => {
    captured = captured ? Y.mergeUpdates([captured, update]) : update;
  };
  doc.on("update", take);
  change();
  doc.off("update", take);
  if (!captured) throw new Error("change made no update");
  return captured;
}

function messy(doc: Y.Doc): void {
  addLane(doc, { name: "Customer", y: 0, height: 300 });
  addSticky(doc, { text: "Ordered", x: 300, y: 10 });
  addSticky(doc, { text: "Shipped", x: 0, y: 30 });
}

describe("0000192 REQ-004 AC-3: the update check and the moves root", () => {
  const connection = { readOnly: false };
  const context = { subject: "moves-owner", role: "editor" };

  it("refuses a live connection that adds or changes a move record, and allows one that deletes it", async () => {
    const check = createUpdateCheck({ log: () => {} });
    const live = new Y.Doc();
    messy(live);
    await check.afterLoadDocument({ documentName: "moves", document: live });
    // The server's own REST write carries no writer, so it may record moves.
    const server = new Y.Doc();
    Y.applyUpdate(server, Y.encodeStateAsUpdate(live));
    const tidy = capture(server, () => arrangeBoard(server, { author: AGENT, batch: BATCH }));
    expect(check.checkUpdate("moves", tidy)).toBeNull();
    Y.applyUpdate(live, tidy);
    expect(listMoveRecords(live).map((record) => record.batch)).toEqual([BATCH]);

    const client = new Y.Doc();
    Y.applyUpdate(client, Y.encodeStateAsUpdate(live));
    const sync = (payload: Uint8Array) => check.beforeSync({ type: 2, payload, documentName: "moves", document: live, connection, context });
    const forged = new Y.Doc();
    Y.applyUpdate(forged, Y.encodeStateAsUpdate(live));
    const change = capture(forged, () => forged.getMap<Y.Map<unknown>>(MOVES_ROOT).get(BATCH)!.set("places", []));
    await expect(sync(change)).rejects.toEqual({ reason: INVALID_UPDATE_REASON });

    const undo = capture(client, () => undoBatch(client, BATCH));
    await expect(sync(undo)).resolves.toBeUndefined();
  });

  it("refuses a live connection that adds a new move record", async () => {
    const check = createUpdateCheck({ log: () => {} });
    const live = new Y.Doc();
    messy(live);
    await check.afterLoadDocument({ documentName: "moves-new", document: live });
    const client = new Y.Doc();
    Y.applyUpdate(client, Y.encodeStateAsUpdate(live));
    const add = capture(client, () => arrangeBoard(client, { author: AGENT, batch: BATCH }));
    await expect(
      check.beforeSync({ type: 2, payload: add, documentName: "moves-new", document: live, connection, context }),
    ).rejects.toEqual({ reason: INVALID_UPDATE_REASON });
  });
});

function waitForSynced(provider: HocuspocusProvider): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) return resolve();
    const timer = setTimeout(() => reject(new Error("provider did not sync")), PATIENCE_MS);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

describe("0000192 REQ-004 AC-1 and AC-2: POST /arrange records a batch", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => {} });
  });
  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });
  afterAll(async () => {
    await server?.stop();
  });

  async function call(as: TestUser | string, method: string, path: string, body?: unknown): Promise<Response> {
    const token = typeof as === "string" ? as : await keys.sign(as);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN, "Content-Type": "application/json" };
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  }

  it("answers the batch id, lists the tidy for the History panel, and a person's undo puts the board back", async () => {
    const canvasId = "moves-route";
    const browser = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(browser);
    await waitForSynced(browser);
    browser.document.transact(() => messy(browser.document));
    await expect.poll(async () => ((await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[]).length).toBe(2);
    const before = listStickies(browser.document).map(({ id, x, y }) => ({ id, x, y }));
    const tokenResponse = await call(owner, "POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { name: "Tidy agent", role: "editor" });
    const agent = (await tokenResponse.json()) as { id: string; token: string };
    const response = await call(agent.token, "POST", `/api/v1/canvases/${canvasId}/arrange`, {});
    expect(response.status).toBe(200);
    const body = (await response.json()) as { moved: number; lanes: number; frames: number; batch: string };
    expect(body.batch).toMatch(/^[0-9a-f-]{36}$/);
    await expect.poll(() => listAgentBatches(browser.document).find((info) => info.batch === body.batch)?.moved.stickies).toBe(body.moved);
    const info = listAgentBatches(browser.document).find((entry) => entry.batch === body.batch)!;
    expect(info.author).toBe(`agent:${agent.id}`);

    browser.document.transact(() => undoBatch(browser.document, body.batch));
    await expect
      .poll(async () => {
        const stored = (await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[];
        return stored.map(({ id, x, y }) => ({ id, x, y })).sort((a, b) => a.id.localeCompare(b.id));
      })
      .toEqual([...before].sort((a, b) => a.id.localeCompare(b.id)));
  });

  it("POST /pivotal-events adds a pivotal event in a free column, and one undo takes it and its moves back", async () => {
    const canvasId = "moves-pivotal";
    const browser = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(browser);
    await waitForSynced(browser);
    const doc = browser.document;
    let first = "";
    doc.transact(() => {
      first = addSticky(doc, { text: "Ordered", x: 0, y: 0 }).id;
      addSticky(doc, { text: "Paid", x: 168, y: 300 });
    });
    await expect.poll(async () => ((await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[]).length).toBe(2);
    const path = `/api/v1/canvases/${canvasId}/pivotal-events`;
    const response = await call(owner, "POST", path, { text: "Order confirmed", after: first });
    expect(response.status).toBe(201);
    const body = (await response.json()) as { batch: string; sticky: Sticky; moved: { stickies: number; frames: number } };
    expect(body.sticky).toMatchObject({ kind: "domain-event", pivotal: true, x: 168, y: 0, batch: body.batch });
    expect(body.moved).toEqual({ stickies: 1, frames: 0 });
    await expect.poll(() => listStickies(doc).find((sticky) => sticky.text === "Paid")?.x).toBe(168 + 216);
    doc.transact(() => undoBatch(doc, body.batch));
    await expect
      .poll(async () => ((await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[]).map((s) => [s.text, s.x]))
      .toEqual([
        ["Ordered", 0],
        ["Paid", 168],
      ]);

    const refusal = async (payload: unknown) => {
      const answer = await call(owner, "POST", path, payload);
      return [answer.status, ((await answer.json()) as { error: string }).error];
    };
    expect(await refusal({ text: "x", label: "Phase 2" })).toEqual([400, "invalid-sticky"]);
    expect(await refusal({ text: "x", after: "00000000-0000-4000-8000-0000000000ff" })).toEqual([404, "sticky-not-found"]);
    const paid = listStickies(doc).find((sticky) => sticky.text === "Paid")!;
    doc.transact(() => {
      addSticky(doc, { text: "Late", kind: "hotspot", x: 900, y: 900 });
    });
    await expect.poll(async () => ((await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[]).length).toBe(3);
    const hotspot = listStickies(doc).find((sticky) => sticky.kind === "hotspot")!;
    expect(await refusal({ text: "x", after: hotspot.id })).toEqual([400, "after-not-event"]);
    void paid;
  });
});

