// 0000237 REQ-006: the connector routes take styles, labels, and item ends, and POST /layout lines up stickies and items.
import { HocuspocusProvider } from "@hocuspocus/provider";
import { getItem, getSticky, listConnectors, listItems, listStickies, type Connector, type Item } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "connector-layout-owner", email: "connector-layout@example.com", emailVerified: true };
const UNKNOWN = "00000000-0000-4000-8000-000000000000";

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

describe("0000237 REQ-006: connector and layout routes", () => {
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
    const canvasId = `connector-layout-${counter}`;
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(provider);
    await new Promise<void>((resolve) => (provider.isSynced ? resolve() : provider.on("synced", () => resolve())));
    const ownerToken = await keys.sign(owner);
    const issue = async (role: string) => {
      const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, ownerToken, { name: `${role} agent`, role });
      return ((await response.json()) as { token: string }).token;
    };
    return { base: `/api/v1/canvases/${canvasId}`, doc: provider.document, editor: await issue("editor"), viewer: await issue("viewer") };
  }

  async function shape(base: string, token: string, x: number, y: number): Promise<string> {
    const response = await call("POST", `${base}/items`, token, { type: "shape", shape: "rectangle", x, y });
    expect(response.status).toBe(201);
    return ((await response.json()) as Item).id;
  }

  async function sticky(base: string, token: string, x: number, y: number): Promise<string> {
    const response = await call("POST", `${base}/stickies`, token, { text: `S${x}`, x, y });
    expect(response.status).toBe(201);
    return ((await response.json()) as { id: string }).id;
  }

  it("AC-1: an agent adds a curved connector with a label between two shapes and patches it to elbow", async () => {
    const { base, doc, editor } = await claimed();
    const a = await shape(base, editor, 0, 0);
    const b = await shape(base, editor, 400, 0);
    const created = await call("POST", `${base}/connectors`, editor, { from: a, to: b, style: "curved", label: "then" });
    expect(created.status).toBe(201);
    const connector = (await created.json()) as Connector;
    expect(connector).toMatchObject({ from: a, to: b, style: "curved", label: "then" });

    const patched = await call("PATCH", `${base}/connectors/${connector.id}`, editor, { style: "elbow", arrow: "both" });
    expect(patched.status).toBe(200);
    expect(await patched.json()).toMatchObject({ id: connector.id, style: "elbow", arrow: "both", label: "then" });
    expect(await (await call("GET", `${base}/connectors`, editor)).json()).toEqual([
      expect.objectContaining({ id: connector.id, from: a, to: b, style: "elbow", label: "then" }),
    ]);
    expect(await waitFor(() => listConnectors(doc)[0]?.style === "elbow")).toBe(true);

    const cleared = await call("PATCH", `${base}/connectors/${connector.id}`, editor, { label: "" });
    expect(await cleared.json()).not.toHaveProperty("label");
    expect((await call("PATCH", `${base}/connectors/${UNKNOWN}`, editor, { style: "straight" })).status).toBe(404);
  });

  it("AC-3: a bad style or an unknown action answers 400 with the rule, and nothing changes", async () => {
    const { base, doc, editor } = await claimed();
    const a = await sticky(base, editor, 0, 0);
    const b = await sticky(base, editor, 300, 80);
    const badStyle = await call("POST", `${base}/connectors`, editor, { from: a, to: b, style: "wavy" });
    expect(badStyle.status).toBe(400);
    expect(await badStyle.json()).toEqual({ error: "invalid-connector", reason: expect.stringMatching(/style/) });
    expect(await (await call("GET", `${base}/connectors`, editor)).json()).toEqual([]);

    const connector = (await (await call("POST", `${base}/connectors`, editor, { from: a, to: b })).json()) as Connector;
    const badPatch = await call("PATCH", `${base}/connectors/${connector.id}`, editor, { style: "wavy" });
    expect(badPatch.status).toBe(400);
    expect(((await badPatch.json()) as { reason: string }).reason).toMatch(/style/);
    const empty = await call("PATCH", `${base}/connectors/${connector.id}`, editor, {});
    expect(empty.status).toBe(400);
    expect(await (await call("GET", `${base}/connectors`, editor)).json()).toEqual([connector]);

    const unknown = await call("POST", `${base}/layout`, editor, { ids: [a, b], action: "align-diagonal" });
    expect(unknown.status).toBe(400);
    expect(await unknown.json()).toEqual({ error: "invalid-layout", reason: expect.stringMatching(/action/) });
    const few = await call("POST", `${base}/layout`, editor, { ids: [a, b], action: "distribute-horizontal" });
    expect(few.status).toBe(400);
    expect(((await few.json()) as { reason: string }).reason).toMatch(/3/);
    const one = await call("POST", `${base}/layout`, editor, { ids: [a], action: "align-top" });
    expect(one.status).toBe(400);
    const notIds = await call("POST", `${base}/layout`, editor, { ids: [a, "not-a-uuid"], action: "align-top" });
    expect(notIds.status).toBe(400);
    const extra = await call("POST", `${base}/layout`, editor, { ids: [a, b], action: "align-top", gap: 4 });
    expect(extra.status).toBe(400);
    const many = Array.from({ length: 501 }, () => crypto.randomUUID());
    expect((await call("POST", `${base}/layout`, editor, { ids: many, action: "align-top" })).status).toBe(400);
    expect(listStickies(doc).map((entry) => entry.y).sort((p, q) => p - q)).toEqual([0, 80]);
  });

  it("AC-2: align-top over three stickies and two items moves all five in one call and one update", async () => {
    const { base, doc, editor } = await claimed();
    const stickies = [await sticky(base, editor, 0, 120), await sticky(base, editor, 300, 40), await sticky(base, editor, 600, 200)];
    const items = [await shape(base, editor, 900, 90), await shape(base, editor, 1200, 160)];
    expect(await waitFor(() => listStickies(doc).length === 3 && listItems(doc).length === 2)).toBe(true);
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });

    const response = await call("POST", `${base}/layout`, editor, {
      ids: [...stickies, ...items.map((id) => id.toUpperCase()), UNKNOWN],
      action: "align-top",
    });
    expect(response.status).toBe(200);
    const { moved } = (await response.json()) as { moved: { id: string; x: number; y: number }[] };
    expect(moved.map((move) => move.id).sort()).toEqual([stickies[0], stickies[2], ...items].sort());
    expect(moved.every((move) => move.y === 40)).toBe(true);

    const tops = () => [...stickies.map((id) => getSticky(doc, id)?.y), ...items.map((id) => getItem(doc, id)?.y)];
    expect(await waitFor(() => tops().every((y) => y === 40))).toBe(true);
    expect(updates).toBe(1);
  });

  it("a viewer is refused on PATCH /connectors and POST /layout", async () => {
    const { base, editor, viewer } = await claimed();
    const a = await sticky(base, editor, 0, 0);
    const b = await sticky(base, editor, 300, 50);
    const connector = (await (await call("POST", `${base}/connectors`, editor, { from: a, to: b })).json()) as Connector;
    expect((await call("PATCH", `${base}/connectors/${connector.id}`, viewer, { style: "elbow" })).status).toBe(403);
    expect((await call("POST", `${base}/layout`, viewer, { ids: [a, b], action: "align-top" })).status).toBe(403);
  });
});
