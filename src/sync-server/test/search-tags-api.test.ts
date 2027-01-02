// 0000243 REQ-006: GET /search and GET /tags, tags on the sticky and item routes, topics, and item ids in the image area.
import { HocuspocusProvider } from "@hocuspocus/provider";
import { getItem, getSticky, listItems, type Item, type Sticky } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "search-tags-owner", email: "search-tags@example.com", emailVerified: true };
const UNKNOWN = "00000000-0000-4000-8000-000000000000";

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

describe("0000243 REQ-006: search, tag, and topic routes", () => {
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
    const canvasId = `search-tags-${counter}`;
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

  it("tags a sticky and an item, lists the tags, and searches by text and tag", async () => {
    const { base, doc, editor, viewer } = await claimed();
    const stickyResponse = await call("POST", `${base}/stickies`, editor, { text: "Payment taken", x: 0, y: 0, tags: [" risk "] });
    expect(stickyResponse.status).toBe(201);
    const sticky = (await stickyResponse.json()) as Sticky;
    expect(sticky.tags).toEqual(["risk"]);
    const itemResponse = await call("POST", `${base}/items`, editor, { type: "shape", shape: "rectangle", text: "Payment form", x: 0, y: 300 });
    const item = (await itemResponse.json()) as Item;
    const patched = await call("PATCH", `${base}/items/${item.id}`, editor, { tags: ["Risk", "idea"] });
    expect(((await patched.json()) as Item).tags).toEqual(["Risk", "idea"]);
    expect(await waitFor(() => getItem(doc, item.id)?.tags?.length === 2 && getSticky(doc, sticky.id)?.tags?.length === 1)).toBe(true);

    const tags = await call("GET", `${base}/tags`, viewer);
    expect(tags.status).toBe(200);
    expect(await tags.json()).toEqual({ tags: [{ name: "risk", count: 2 }, { name: "idea", count: 1 }] });

    const search = await call("GET", `${base}/search?q=PAYMENT`, viewer);
    expect(search.status).toBe(200);
    const found = (await search.json()) as { matches: Array<{ kind: string; id: string }>; total: number };
    expect(found.total).toBe(2);
    expect(found.matches.map((match) => match.id)).toEqual([sticky.id, item.id]);
    const byTag = (await (await call("GET", `${base}/search?tag=idea`, viewer)).json()) as { matches: Array<{ id: string }> };
    expect(byTag.matches.map((match) => match.id)).toEqual([item.id]);
  });

  it("refuses a bad query and bad tags", async () => {
    const { base, editor } = await claimed();
    expect((await call("GET", `${base}/search?q=${"x".repeat(201)}`, editor)).status).toBe(400);
    expect((await call("GET", `${base}/search?limit=0&q=a`, editor)).status).toBe(400);
    expect((await call("GET", `${base}/search?q=a&q=b`, editor)).status).toBe(400);
    const eleven = Array.from({ length: 11 }, (_, index) => `t${index}`);
    expect((await call("POST", `${base}/stickies`, editor, { text: "a", x: 0, y: 0, tags: eleven })).status).toBe(400);
    expect((await call("POST", `${base}/items`, editor, { type: "sticky", x: 0, y: 0, tags: ["a,b"] })).status).toBe(400);
  });

  it("adds topics to a mind map and returns the laid-out place", async () => {
    const { base, doc, editor } = await claimed();
    const rootResponse = await call("POST", `${base}/items`, editor, { type: "topic", text: "Launch", x: 100, y: 100 });
    expect(rootResponse.status).toBe(201);
    const root = (await rootResponse.json()) as Item;
    const childResponse = await call("POST", `${base}/items`, editor, { type: "topic", text: "Marketing", parent: root.id });
    expect(childResponse.status).toBe(201);
    const child = (await childResponse.json()) as Item;
    expect(child.side).toBe("right");
    expect(child.x).toBeGreaterThan(root.x + root.width);
    expect(await waitFor(() => listItems(doc).length === 2)).toBe(true);
    expect((await call("POST", `${base}/items`, editor, { type: "topic", parent: "nope" })).status).toBe(400);
  });

  it("draws a picture fitted to chosen items", async () => {
    const { base, editor } = await claimed();
    const response = await call("POST", `${base}/items`, editor, { type: "shape", shape: "circle", x: 4000, y: 4000 });
    const item = (await response.json()) as Item;
    const image = await call("GET", `${base}/image?format=svg&area=stickies&ids=${item.id}`, editor);
    expect(image.status).toBe(200);
    expect(await image.text()).toContain('data-item="shape"');
  });
});
