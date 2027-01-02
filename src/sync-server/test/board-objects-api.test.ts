import { HocuspocusProvider } from "@hocuspocus/provider";
import {
  LANES_ROOT,
  MAX_CANVAS_LANES,
  addConnector,
  addFrame,
  addLane,
  addSticky,
  connectorsOf,
  framesOf,
  lanesOf,
  listConnectors,
  listLanes,
} from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createUpdateCheck } from "../src/updateCheck";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "objects-owner", email: "objects@example.com", emailVerified: true };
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

describe("REQ-002 AC-1: the update check reads lanes, frames, and connectors", () => {
  async function loaded() {
    const check = createUpdateCheck({ log: () => undefined });
    const live = new Y.Doc();
    await check.afterLoadDocument({ documentName: "objects", document: live });
    return { check, live };
  }

  it("passes good entries and refuses a bad field, size, or self connector", async () => {
    const { check, live } = await loaded();
    const writer = new Y.Doc();
    let stickyA = "";
    let stickyB = "";
    const good = capture(writer, () => {
      stickyA = addSticky(writer, { text: "A", x: 0, y: 0 }).id;
      stickyB = addSticky(writer, { text: "B", x: 0, y: 0 }).id;
      addLane(writer, { name: "Customer", y: 0 });
      addFrame(writer, { name: "Checkout", x: 0, y: 0 });
      addConnector(writer, { from: stickyA, to: stickyB });
    });
    expect(check.checkUpdate("objects", good)).toBeNull();
    Y.applyUpdate(live, good);

    const forger = new Y.Doc();
    Y.applyUpdate(forger, Y.encodeStateAsUpdate(live));
    const lane = listLanes(forger)[0]!;
    const extra = capture(forger, () => lanesOf(forger).get(lane.id)!.set("colour", "red"));
    expect(check.checkUpdate("objects", extra)).toMatch(/colour/);

    const tiny = new Y.Doc();
    const tinyFrame = capture(tiny, () => {
      const id = crypto.randomUUID();
      framesOf(tiny).set(id, new Y.Map<unknown>(Object.entries({ id, name: "F", x: 0, y: 0, width: 2, height: 100, createdAt: 1 })));
    });
    expect(check.checkUpdate("objects", tinyFrame)).toMatch(/width/);

    const loop = new Y.Doc();
    const selfConnector = capture(loop, () => {
      const id = crypto.randomUUID();
      connectorsOf(loop).set(id, new Y.Map<unknown>(Object.entries({ id, from: stickyA, to: stickyA, createdAt: 1 })));
    });
    expect(check.checkUpdate("objects", selfConnector)).toMatch(/itself/);
  });

  it("refuses an update that grows the lanes past the cap", async () => {
    const { check } = await loaded();
    const forger = new Y.Doc();
    const flood = capture(forger, () => {
      const root = forger.getMap<Y.Map<unknown>>(LANES_ROOT);
      for (let index = 0; index <= MAX_CANVAS_LANES; index += 1) {
        const id = crypto.randomUUID();
        root.set(id, new Y.Map<unknown>(Object.entries({ id, name: `L${index}`, y: index, height: 100, createdAt: 1 })));
      }
    });
    expect(check.checkUpdate("objects", flood)).toBe("canvas holds too many lanes");
  });
});

describe("REQ-002 AC-2 to AC-4: board object routes", () => {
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

  async function claimed(): Promise<{ canvasId: string; doc: Y.Doc; editor: string; viewer: string }> {
    counter += 1;
    const canvasId = `objects-${counter}`;
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    await new Promise<void>((resolve) => (provider.isSynced ? resolve() : provider.on("synced", () => resolve())));
    const ownerToken = await keys.sign(owner);
    const issue = async (role: string) => {
      const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, ownerToken, { name: `${role} agent`, role });
      return ((await response.json()) as { token: string }).token;
    };
    return { canvasId, doc: provider.document, editor: await issue("editor"), viewer: await issue("viewer") };
  }

  it("lists, adds, updates, and deletes lanes and frames, and a Yjs client sees each write", async () => {
    const { canvasId, doc, editor } = await claimed();
    const base = `/api/v1/canvases/${canvasId}`;
    expect(await (await call("GET", `${base}/lanes`, editor)).json()).toEqual([]);
    const created = await call("POST", `${base}/lanes`, editor, { name: " Customer ", y: 10 });
    expect(created.status).toBe(201);
    const lane = (await created.json()) as { id: string; name: string; height: number };
    expect(lane.name).toBe("Customer");
    expect(await waitFor(() => listLanes(doc).length === 1)).toBe(true);
    const patched = await call("PATCH", `${base}/lanes/${lane.id}`, editor, { height: 320 });
    expect(await patched.json()).toMatchObject({ id: lane.id, height: 320 });
    expect((await call("PATCH", `${base}/lanes/${UNKNOWN}`, editor, { height: 320 })).status).toBe(404);
    expect((await call("POST", `${base}/lanes`, editor, { name: "", y: 0 })).status).toBe(400);
    expect((await call("DELETE", `${base}/lanes/${lane.id}`, editor)).status).toBe(204);
    expect(await waitFor(() => listLanes(doc).length === 0)).toBe(true);

    const frame = (await (await call("POST", `${base}/frames`, editor, { name: "Checkout", x: 0, y: 0, width: 500, height: 300 })).json()) as {
      id: string;
    };
    expect(await (await call("GET", `${base}/frames`, editor)).json()).toEqual([expect.objectContaining({ id: frame.id, width: 500 })]);
    expect(await (await call("PATCH", `${base}/frames/${frame.id}`, editor, { x: 40 })).json()).toMatchObject({ x: 40 });
    expect((await call("DELETE", `${base}/frames/${frame.id}`, editor)).status).toBe(204);
    expect((await call("DELETE", `${base}/frames/${frame.id}`, editor)).status).toBe(404);
  });

  it("adds and deletes connectors, refuses an unknown sticky, and a sticky delete removes them", async () => {
    const { canvasId, doc, editor } = await claimed();
    const base = `/api/v1/canvases/${canvasId}`;
    const add = async (text: string) =>
      ((await (await call("POST", `${base}/stickies`, editor, { text, x: 0, y: 0 })).json()) as { id: string }).id;
    const a = await add("A");
    const b = await add("B");
    const created = await call("POST", `${base}/connectors`, editor, { from: a, to: b });
    expect(created.status).toBe(201);
    const connector = (await created.json()) as { id: string };
    expect(await (await call("GET", `${base}/connectors`, editor)).json()).toEqual([expect.objectContaining({ from: a, to: b })]);
    const bad = await call("POST", `${base}/connectors`, editor, { from: a, to: UNKNOWN });
    expect({ status: bad.status, body: await bad.json() }).toEqual({
      status: 400,
      body: { error: "invalid-connector", reason: "A connector needs two stickies or items of the canvas" },
    });
    expect((await call("DELETE", `${base}/connectors/${connector.id}`, editor)).status).toBe(204);
    await call("POST", `${base}/connectors`, editor, { from: a, to: b });
    expect(await waitFor(() => listConnectors(doc).length === 1)).toBe(true);
    expect((await call("DELETE", `${base}/stickies/${a}`, editor)).status).toBe(204);
    expect(await (await call("GET", `${base}/connectors`, editor)).json()).toEqual([]);
  });

  it("a viewer reads board objects and cannot write them", async () => {
    const { canvasId, viewer } = await claimed();
    const base = `/api/v1/canvases/${canvasId}`;
    expect((await call("GET", `${base}/lanes`, viewer)).status).toBe(200);
    const refused = await call("POST", `${base}/frames`, viewer, { name: "F", x: 0, y: 0 });
    expect(refused.status).toBe(403);
  });

  it("the sticky routes take pivotal and the label kind", async () => {
    const { canvasId, editor } = await claimed();
    const base = `/api/v1/canvases/${canvasId}`;
    const pivotal = (await (await call("POST", `${base}/stickies`, editor, { text: "Paid", x: 0, y: 0, pivotal: true })).json()) as {
      id: string;
      pivotal?: boolean;
    };
    expect(pivotal.pivotal).toBe(true);
    const cleared = await call("PATCH", `${base}/stickies/${pivotal.id}`, editor, { pivotal: false });
    expect(await cleared.json()).not.toHaveProperty("pivotal");
    const label = await call("POST", `${base}/stickies`, editor, { text: "Checkout", kind: "label", x: 0, y: 0 });
    expect(label.status).toBe(201);
  });
});
