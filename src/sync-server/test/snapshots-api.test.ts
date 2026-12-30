// 0000198 REQ-002 and REQ-003: the snapshot store, the automatic saves, and the snapshot routes (ADR-0210).
import { HocuspocusProvider } from "@hocuspocus/provider";
import {
  MAX_SNAPSHOTS,
  addLane,
  addSticky,
  castVote,
  loadSnapshot,
  listStickies,
  setCanvasName,
  setStep,
  startVote,
  updateSticky,
  voterCount,
  type Sticky,
} from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { CANVAS_API_ROUTES, parseCompareQuery } from "../src/canvasApi";
import { createSyncServer, type LogEvent } from "../src/index";
import { boardHash, createMemorySnapshotStore, snapshotOf, type SnapshotSaver } from "../src/snapshots";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "snap-owner", email: "snap-owner@example.com", emailVerified: true, username: "Olive" };
const editor: TestUser = { sub: "snap-editor", email: "snap-editor@example.com", emailVerified: true, username: "Eddie" };
const other: TestUser = { sub: "snap-other", email: "snap-other@example.com", emailVerified: true, username: "Otto" };
const viewer: TestUser = { sub: "snap-viewer", email: "snap-viewer@example.com", emailVerified: true, username: "Vera" };
const stranger: TestUser = { sub: "snap-stranger", email: "snap-stranger@example.com", emailVerified: true };

type SnapshotView = {
  id: string;
  name: string;
  step: string | null;
  automatic: boolean;
  createdBy: { kind: string; name: string; subject?: string };
  stickies: number;
  canDelete: boolean;
};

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

describe("0000198 REQ-002 AC-2: the memory store", () => {
  const saver: SnapshotSaver = { kind: "human", subject: "s", name: "Sam" };
  function board(text: string): Y.Doc {
    const doc = new Y.Doc();
    addSticky(doc, { text, x: 0, y: 0 });
    return doc;
  }

  it("lists newest first and refuses a save past the cap", async () => {
    let clock = 0;
    const store = createMemorySnapshotStore(() => (clock += 1000));
    for (let index = 0; index < MAX_SNAPSHOTS; index += 1) {
      const result = await store.create(snapshotOf(board(`e${index}`), { canvasId: "c", name: `n${index}`, automatic: index === 3, createdBy: saver }));
      expect(result.ok).toBe(true);
    }
    const list = await store.list("c");
    expect(list).toHaveLength(MAX_SNAPSHOTS);
    expect(list[0]?.name).toBe(`n${MAX_SNAPSHOTS - 1}`);
    expect(await store.create(snapshotOf(board("x"), { canvasId: "c", name: "late", automatic: false, createdBy: saver }))).toEqual({ ok: false, reason: "full" });
    // An automatic save at the cap replaces the oldest automatic snapshot, and only that one.
    const replaced = await store.create(snapshotOf(board("y"), { canvasId: "c", name: "auto", automatic: true, createdBy: saver }), { replaceAutomatic: true });
    expect(replaced.ok).toBe(true);
    const names = (await store.list("c")).map((entry) => entry.name);
    expect(names).not.toContain("n3");
    expect(names[0]).toBe("auto");
    expect(await store.create(snapshotOf(board("z"), { canvasId: "c", name: "again", automatic: true, createdBy: saver }), { replaceAutomatic: true })).toEqual({
      ok: true,
      snapshot: expect.objectContaining({ name: "again" }),
    });
  });

  it("fingerprints the board content alone", () => {
    const one = board("Order placed");
    const two = board("Order placed");
    expect(boardHash(one)).not.toBe(boardHash(two));
    const copy = loadSnapshot(Y.encodeStateAsUpdate(one));
    expect(boardHash(copy)).toBe(boardHash(one));
  });
});

describe("0000198 REQ-003 AC-4: the compare query", () => {
  const a = "6f9619ff-8b86-4011-b42d-00c04fc964ff";
  const b = "7f9619ff-8b86-4011-b42d-00c04fc964ff";
  it("reads one from and one to", () => {
    expect(parseCompareQuery(`/compare?from=${a}&to=${b.toUpperCase()}`)).toEqual({ from: a, to: b });
  });
  it("refuses a missing, repeated, or bad id", () => {
    for (const query of [`from=${a}`, `from=${a}&from=${a}&to=${b}`, `from=x&to=${b}`]) {
      expect(() => parseCompareQuery(`/compare?${query}`), query).toThrow("invalid-query");
    }
  });
});

describe("0000198 REQ-002 and REQ-003: the snapshot routes", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logs: LogEvent[] = [];
  const providers: HocuspocusProvider[] = [];
  let counter = 0;

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: (event) => logs.push(event) });
  });
  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });
  afterAll(async () => {
    await server?.stop();
  });

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  async function call(as: TestUser | string, method: string, path: string, body?: unknown): Promise<Response> {
    const token = typeof as === "string" ? as : await keys.sign(as);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  }

  async function open(canvasId: string, user: TestUser): Promise<Y.Doc> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(user) });
    providers.push(provider);
    await waitForSynced(provider);
    return provider.document;
  }

  async function member(canvasId: string, user: TestUser, role: "editor" | "viewer"): Promise<void> {
    await server.accessStore.putInvite(canvasId, user.email ?? "", role, owner.sub);
    await open(canvasId, user);
  }

  async function agent(canvasId: string, role: "editor" | "viewer"): Promise<string> {
    const response = await call(owner, "POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { name: `${role} agent`, role });
    return ((await response.json()) as { token: string }).token;
  }

  async function stickies(canvasId: string): Promise<Sticky[]> {
    return (await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[];
  }

  /** A board with a lane and two events, open in the owner's browser. */
  async function board(canvasId: string): Promise<Y.Doc> {
    const doc = await open(canvasId, owner);
    doc.transact(() => {
      setCanvasName(doc, "Snapshot board");
      addLane(doc, { name: "Customer", y: 0, height: 300 });
      addSticky(doc, { text: "Order placed", x: 20, y: 20 });
      addSticky(doc, { text: "Payment taken", x: 300, y: 20, pivotal: true });
    });
    await expect.poll(async () => (await stickies(canvasId)).length).toBe(2);
    return doc;
  }

  const base = (canvasId: string) => `/api/v1/canvases/${canvasId}/snapshots`;

  it("lists every snapshot route", () => {
    const operations = CANVAS_API_ROUTES.filter((route) => route.path.includes("/snapshots")).map((route) => `${route.method} ${route.operation}`);
    expect(operations).toEqual([
      "GET listSnapshots",
      "POST saveSnapshot",
      "GET compareSnapshots",
      "GET getSnapshot",
      "DELETE deleteSnapshot",
      "GET getSnapshotImage",
      "GET getSnapshotReport",
      "GET exportSnapshot",
      "GET getSnapshotState",
    ]);
  });

  it("AC-1 and AC-2: an owner and an editor save, a viewer can't, and the list says who may delete", async () => {
    const canvasId = fresh("snap-save");
    await board(canvasId);
    await member(canvasId, editor, "editor");
    await member(canvasId, viewer, "viewer");

    const first = await call(owner, "POST", base(canvasId), { name: "  After the kick-off " });
    expect(first.status).toBe(201);
    const saved = (await first.json()) as SnapshotView;
    expect(saved).toMatchObject({ name: "After the kick-off", step: null, automatic: false, stickies: 2, canDelete: true, createdBy: { kind: "human" } });
    expect(saved.createdBy.subject).toBeUndefined();

    const second = await call(editor, "POST", base(canvasId), {});
    expect(second.status).toBe(201);
    expect(((await second.json()) as SnapshotView).name).toBe("Snapshot");

    const refused = await call(viewer, "POST", base(canvasId), { name: "Mine" });
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "read-only" });
    expect((await call(owner, "POST", base(canvasId), { name: "" })).status).toBe(400);
    expect((await call(owner, "POST", base(canvasId), { title: "x" })).status).toBe(400);

    const asViewer = (await (await call(viewer, "GET", base(canvasId))).json()) as { snapshots: SnapshotView[] };
    expect(asViewer.snapshots.map((entry) => entry.name)).toEqual(["Snapshot", "After the kick-off"]);
    expect(asViewer.snapshots.every((entry) => !entry.canDelete)).toBe(true);
    const asEditor = (await (await call(editor, "GET", base(canvasId))).json()) as { snapshots: SnapshotView[] };
    expect(asEditor.snapshots.map((entry) => entry.canDelete)).toEqual([true, false]);
    expect((await call(stranger, "GET", base(canvasId))).status).toBe(403);
  });

  it("AC-2 and AC-3: a snapshot keeps the board as it stood, as JSON, an image, a report, and a canvas file", async () => {
    const canvasId = fresh("snap-read");
    const doc = await board(canvasId);
    const saved = (await (await call(owner, "POST", base(canvasId), { name: "First" })).json()) as SnapshotView;
    doc.transact(() => addSticky(doc, { text: "Refund paid", x: 600, y: 20 }));
    await expect.poll(async () => (await stickies(canvasId)).length).toBe(3);

    const read = (await (await call(owner, "GET", `${base(canvasId)}/${saved.id}`)).json()) as { snapshot: SnapshotView; board: { name: string; stickies: Sticky[]; lanes: unknown[] } };
    expect(read.snapshot.id).toBe(saved.id);
    expect(read.board.name).toBe("Snapshot board");
    expect(read.board.stickies.map((sticky) => sticky.text)).toEqual(["Order placed", "Payment taken"]);
    expect(read.board.lanes).toHaveLength(1);

    const image = await call(owner, "GET", `${base(canvasId)}/${saved.id}/image?format=svg`);
    expect(image.status).toBe(200);
    expect(image.headers.get("content-type")).toContain("image/svg+xml");
    const svg = await image.text();
    expect(svg).toContain("Payment taken");
    expect(svg).not.toContain("Refund paid");

    const report = await call(owner, "GET", `${base(canvasId)}/${saved.id}/report`);
    expect(report.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    const markdown = await report.text();
    expect(markdown.startsWith("# Snapshot board\n")).toBe(true);
    expect(markdown).not.toContain("Refund paid");
    expect((await call(owner, "GET", `${base(canvasId)}/${saved.id}/report?format=csv`)).headers.get("content-type")).toBe("text/csv; charset=utf-8");

    const file = (await (await call(owner, "GET", `${base(canvasId)}/${saved.id}/export`)).json()) as { stickies: unknown[] };
    expect(file.stickies).toHaveLength(2);

    const state = await call(owner, "GET", `${base(canvasId)}/${saved.id}/state`);
    expect(state.headers.get("content-type")).toBe("application/octet-stream");
    const loaded = loadSnapshot(new Uint8Array(await state.arrayBuffer()));
    expect(listStickies(loaded)).toHaveLength(2);

    const token = await agent(canvasId, "viewer");
    expect((await call(token, "GET", `${base(canvasId)}/${saved.id}`)).status).toBe(200);
    expect((await call(token, "GET", `${base(canvasId)}/${saved.id}/state`)).status).toBe(403);
    expect((await call(owner, "GET", `${base(canvasId)}/6f9619ff-8b86-4011-b42d-00c04fc964ff`)).status).toBe(404);
    expect((await call(owner, "GET", `${base(canvasId)}/${saved.id}/pictures`)).status).toBe(404);
  });

  it("AC-4: compare lists the stickies added, removed, moved, and changed", async () => {
    const canvasId = fresh("snap-compare");
    const doc = await board(canvasId);
    const before = (await (await call(owner, "POST", base(canvasId), { name: "Before" })).json()) as SnapshotView;
    const [placed, paid] = await stickies(canvasId);
    doc.transact(() => {
      addSticky(doc, { text: "Refund paid", x: 600, y: 20 });
      updateSticky(doc, placed!.id, { x: 60 });
      doc.getMap("stickies").delete(paid!.id);
    });
    await expect.poll(async () => (await stickies(canvasId)).map((sticky) => sticky.text).join()).toBe("Order placed,Refund paid");
    const after = (await (await call(owner, "POST", base(canvasId), { name: "After" })).json()) as SnapshotView;
    const compared = await call(owner, "GET", `${base(canvasId)}/compare?from=${before.id}&to=${after.id}`);
    expect(compared.status).toBe(200);
    const body = (await compared.json()) as { from: SnapshotView; to: SnapshotView; changes: { added: { text: string }[]; removed: { text: string }[]; moved: { from: { x: number }; to: { x: number } }[]; changed: unknown[] } };
    expect(body.from.name).toBe("Before");
    expect(body.changes.added.map((entry) => entry.text)).toEqual(["Refund paid"]);
    expect(body.changes.removed.map((entry) => entry.text)).toEqual(["Payment taken"]);
    expect(body.changes.moved).toEqual([expect.objectContaining({ from: { x: 20, y: 20 }, to: { x: 60, y: 20 } })]);
    expect(body.changes.changed).toEqual([]);
    expect((await call(owner, "GET", `${base(canvasId)}/compare?from=${before.id}`)).status).toBe(400);
  });

  it("AC-5: the saver or the owner deletes, and another editor can't", async () => {
    const canvasId = fresh("snap-delete");
    await board(canvasId);
    await member(canvasId, editor, "editor");
    await member(canvasId, other, "editor");
    const mine = (await (await call(editor, "POST", base(canvasId), { name: "Eddie's" })).json()) as SnapshotView;
    const theirs = (await (await call(other, "POST", base(canvasId), { name: "Otto's" })).json()) as SnapshotView;
    const refused = await call(editor, "DELETE", `${base(canvasId)}/${theirs.id}`);
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "forbidden" });
    expect((await call(editor, "DELETE", `${base(canvasId)}/${mine.id}`)).status).toBe(204);
    expect((await call(owner, "DELETE", `${base(canvasId)}/${theirs.id}`)).status).toBe(204);
    expect((await call(owner, "DELETE", `${base(canvasId)}/${theirs.id}`)).status).toBe(404);
    expect(((await (await call(owner, "GET", base(canvasId))).json()) as { snapshots: unknown[] }).snapshots).toEqual([]);
  });

  it("AC-1: an editor token saves and deletes its own snapshot, and a viewer token can't save", async () => {
    const canvasId = fresh("snap-agent");
    await board(canvasId);
    const writer = await agent(canvasId, "editor");
    const reader = await agent(canvasId, "viewer");
    const saved = await call(writer, "POST", base(canvasId), { name: "Agent draft" });
    expect(saved.status).toBe(201);
    const view = (await saved.json()) as SnapshotView;
    expect(view.createdBy).toEqual({ kind: "agent", name: "editor agent" });
    expect((await call(reader, "POST", base(canvasId), {})).status).toBe(403);
    expect((await call(writer, "DELETE", `${base(canvasId)}/${view.id}`)).status).toBe(204);
  });

  it("REQ-002 AC-3: a step change saves the board as the old step left it, once per board", async () => {
    const canvasId = fresh("snap-auto");
    const doc = await board(canvasId);
    const list = async () => ((await (await call(owner, "GET", base(canvasId))).json()) as { snapshots: SnapshotView[] }).snapshots;
    setStep(doc, "chaotic-exploration");
    await expect.poll(async () => (await list()).length).toBe(1);
    expect((await list())[0]).toMatchObject({ name: "Before the first step", step: null, automatic: true, createdBy: { name: "Olive" } });
    doc.transact(() => addSticky(doc, { text: "Refund paid", x: 600, y: 20 }));
    await expect.poll(async () => (await stickies(canvasId)).length).toBe(3);
    setStep(doc, "enforce-timeline");
    await expect.poll(async () => (await list()).length).toBe(2);
    expect((await list())[0]).toMatchObject({ name: "End of Chaotic exploration", step: "chaotic-exploration", stickies: 3 });
    // Back and forth with no board change saves nothing new.
    setStep(doc, "chaotic-exploration");
    setStep(doc, "enforce-timeline");
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(await list()).toHaveLength(2);
    expect(logs.some((event) => event.event === "snapshot-saved" && event.canvasId === canvasId)).toBe(true);
  });

  it("REQ-002 AC-2: a saved snapshot holds no ballot of an open vote", async () => {
    const canvasId = fresh("snap-vote");
    const doc = await board(canvasId);
    const hotspot = addSticky(doc, { kind: "hotspot", text: "Late refunds", x: 320, y: 150 });
    startVote(doc, 2);
    castVote(doc, owner.sub, hotspot.id);
    await expect.poll(async () => (await stickies(canvasId)).length).toBe(3);
    const saved = (await (await call(owner, "POST", base(canvasId), {})).json()) as SnapshotView;
    const state = await call(owner, "GET", `${base(canvasId)}/${saved.id}/state`);
    expect(voterCount(loadSnapshot(new Uint8Array(await state.arrayBuffer())))).toBe(0);
  });
});
