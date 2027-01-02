// 0000233 REQ-001 and REQ-002: the update check reads items, and the REST routes list, add, change, and delete them.
import { HocuspocusProvider } from "@hocuspocus/provider";
import { ITEMS_ROOT, MAX_CANVAS_ITEMS, addItem, itemsOf, listItems, type Item } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createUpdateCheck } from "../src/updateCheck";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "items-owner", email: "items@example.com", emailVerified: true };
const UNKNOWN = "00000000-0000-4000-8000-000000000000";

function capture(doc: Y.Doc, write: () => void): Uint8Array {
  const before = Y.encodeStateVector(doc);
  write();
  return Y.encodeStateAsUpdate(doc, before);
}

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

/** Writes a raw item entry, as a forged client might. */
function forge(doc: Y.Doc, fields: Record<string, unknown>): void {
  const id = crypto.randomUUID();
  itemsOf(doc).set(id, new Y.Map<unknown>(Object.entries({ id, x: 0, y: 0, width: 10, height: 10, z: 1, color: "black", createdAt: 1, ...fields })));
}

describe("0000233 REQ-001: the update check reads items", () => {
  async function loaded() {
    const check = createUpdateCheck({ log: () => undefined });
    const live = new Y.Doc();
    await check.afterLoadDocument({ documentName: "items", document: live });
    return { check, live };
  }

  it("passes a good item", async () => {
    const { check } = await loaded();
    const writer = new Y.Doc();
    const good = capture(writer, () => {
      addItem(writer, { type: "shape", shape: "diamond", text: "Approve?", x: 0, y: 0 });
      addItem(writer, { type: "stroke", points: [0, 0, 10, 10], x: 0, y: 0 });
    });
    expect(check.checkUpdate("items", good)).toBeNull();
  });

  it("refuses an unknown type, a foreign field, and 1,001 points, and the live doc stays unchanged", async () => {
    const { check, live } = await loaded();
    const points = Array.from({ length: 2002 }, (_, index) => index % 50);
    const cases: Array<[Record<string, unknown>, RegExp]> = [
      [{ type: "blob" }, /type/],
      [{ type: "sticky", text: "", colour: "red" }, /colour/],
      [{ type: "stroke", points, tool: "pen", thickness: 3 }, /points/],
    ];
    for (const [fields, rule] of cases) {
      const forger = new Y.Doc();
      expect(check.checkUpdate("items", capture(forger, () => forge(forger, fields)))).toMatch(rule);
    }
    expect(live.share.has(ITEMS_ROOT) ? live.getMap(ITEMS_ROOT).size : 0).toBe(0);
  });

  it("refuses an update that grows the items past the cap", async () => {
    const { check } = await loaded();
    const forger = new Y.Doc();
    const flood = capture(forger, () => {
      for (let index = 0; index <= MAX_CANVAS_ITEMS; index += 1) forge(forger, { type: "sticky", text: "" });
    });
    expect(check.checkUpdate("items", flood)).toBe("canvas holds too many items");
  });
});

describe("0000233 REQ-002: item routes", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];
  let counter = 0;

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  async function call(method: string, path: string, token: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${token}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function claimed(): Promise<{ base: string; doc: Y.Doc; editor: string; viewer: string }> {
    counter += 1;
    const canvasId = `items-${counter}`;
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    await new Promise<void>((resolve) => (provider.isSynced ? resolve() : provider.on("synced", () => resolve())));
    const ownerToken = await keys.sign(owner);
    const issue = async (role: string) => {
      const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, ownerToken, { name: `${role} agent`, role });
      return ((await response.json()) as { token: string }).token;
    };
    return { base: `/api/v1/canvases/${canvasId}/items`, doc: provider.document, editor: await issue("editor"), viewer: await issue("viewer") };
  }

  it("AC-1: an editor agent adds a diamond with a colour and text, and a Yjs client sees it", async () => {
    const { base, doc, editor } = await claimed();
    expect(await (await call("GET", base, editor)).json()).toEqual([]);
    const created = await call("POST", base, editor, { type: "shape", shape: "diamond", color: "green", text: "Approve?", x: 10, y: 20 });
    expect(created.status).toBe(201);
    const item = (await created.json()) as Item;
    expect(item).toMatchObject({ type: "shape", shape: "diamond", color: "green", text: "Approve?", x: 10, y: 20, z: 1 });
    expect(item.author).toMatch(/^agent:/);
    expect(await waitFor(() => listItems(doc).length === 1)).toBe(true);
    expect(listItems(doc)[0]).toMatchObject({ id: item.id, shape: "diamond" });
  });

  it("lists in z order, patches, and deletes, with 404 for an unknown item", async () => {
    const { base, editor } = await claimed();
    const top = (await (await call("POST", base, editor, { type: "sticky", text: "Top", x: 0, y: 0, z: 5 })).json()) as Item;
    const low = (await (await call("POST", base, editor, { type: "text", text: "Low", x: 0, y: 0, z: 2 })).json()) as Item;
    const listed = (await (await call("GET", base, editor)).json()) as Item[];
    expect(listed.map((entry) => entry.id)).toEqual([low.id, top.id]);
    const patched = await call("PATCH", `${base}/${low.id}`, editor, { z: 9, text: "Now top" });
    expect(patched.status).toBe(200);
    expect(await patched.json()).toMatchObject({ id: low.id, z: 9, text: "Now top" });
    expect((await call("PATCH", `${base}/${UNKNOWN}`, editor, { z: 1 })).status).toBe(404);
    expect((await call("DELETE", `${base}/${top.id}`, editor)).status).toBe(204);
    expect((await call("DELETE", `${base}/${top.id}`, editor)).status).toBe(404);
    expect(((await (await call("GET", base, editor)).json()) as Item[]).map((entry) => entry.id)).toEqual([low.id]);
  });

  it("AC-2: a bad body answers 400 with the reason, and nothing changes", async () => {
    const { base, editor } = await claimed();
    const foreign = await call("POST", base, editor, { type: "shape", shape: "star", x: 0, y: 0, colour: "red" });
    expect(foreign.status).toBe(400);
    expect(await foreign.json()).toEqual({ error: "invalid-item", reason: "unknown field colour" });
    const sticky = (await (await call("POST", base, editor, { type: "sticky", x: 0, y: 0 })).json()) as Item;
    const wrongType = await call("PATCH", `${base}/${sticky.id}`, editor, { points: [0, 0, 1, 1] });
    expect(wrongType.status).toBe(400);
    expect(((await wrongType.json()) as { reason: string }).reason).toMatch(/points/);
    expect(await (await call("GET", base, editor)).json()).toEqual([sticky]);
  });

  it("AC-3: a viewer lists items and cannot post one", async () => {
    const { base, viewer } = await claimed();
    expect((await call("GET", base, viewer)).status).toBe(200);
    expect((await call("POST", base, viewer, { type: "sticky", x: 0, y: 0 })).status).toBe(403);
  });
});
