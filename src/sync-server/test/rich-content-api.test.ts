// 0000245 REQ-006: the file, link, and line routes, and the new item types on the item routes.
import { HocuspocusProvider } from "@hocuspocus/provider";
import { listItems, type Item } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { LinkFetchError } from "../src/linkFetch";
import { samplePng } from "./imageSamples";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "rich-content-owner", email: "rich-content@example.com", emailVerified: true };
const fetched: string[] = [];

describe("0000245 REQ-006: rich content routes", () => {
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
      // The guard has its own tests. The routes get a fake fetcher.
      fetchLinkPreview: async (url) => {
        fetched.push(url);
        if (url.includes("private")) throw new LinkFetchError("blocked-address");
        return { preview: { title: "Launch", description: "The plan", site: "Example" }, image: samplePng() };
      },
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  async function call(method: string, path: string, token: string, body?: unknown, raw?: Uint8Array): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${token}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    if (raw !== undefined) headers.set("Content-Type", "application/octet-stream");
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      body: raw !== undefined ? Buffer.from(raw) : body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function claimed(): Promise<{ base: string; doc: Y.Doc; editor: string; viewer: string }> {
    counter += 1;
    const canvasId = `rich-content-${counter}`;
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

  it("stores an image without metadata and serves it with safe headers", async () => {
    const { base, editor, viewer } = await claimed();
    const upload = await call("POST", `${base}/files?name=${encodeURIComponent("cat.png")}&kind=image`, editor, undefined, samplePng());
    expect(upload.status).toBe(201);
    const file = (await upload.json()) as { id: string; kind: string; mediaType: string; width: number; height: number; size: number; name: string };
    expect(file).toMatchObject({ kind: "image", mediaType: "image/png", width: 2, height: 1, name: "cat.png" });
    const served = await call("GET", `${base}/files/${file.id}`, viewer);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("x-content-type-options")).toBe("nosniff");
    expect(served.headers.get("content-security-policy")).toBe("default-src 'none'; sandbox");
    expect(served.headers.get("content-disposition")).toMatch(/^inline; /);
    const bytes = Buffer.from(await served.arrayBuffer());
    expect(bytes.toString("latin1")).not.toContain("Secret Person");
    expect(bytes.length).toBe(file.size);
    const item = await call("POST", `${base}/items`, editor, { type: "image", file: file.id, name: file.name, x: 0, y: 0, width: 200, height: 100 });
    expect(item.status).toBe(201);
  });

  it("refuses HTML as an image, a viewer upload, and a file past the cap", async () => {
    const { base, editor, viewer } = await claimed();
    const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    expect((await call("POST", `${base}/files?name=cat.png&kind=image`, editor, undefined, html)).status).toBe(415);
    expect((await call("POST", `${base}/files?name=a.png&kind=image`, viewer, undefined, samplePng())).status).toBe(403);
    const big = new Uint8Array(10 * 1024 * 1024 + 1);
    expect((await call("POST", `${base}/files?name=big.bin&kind=file`, editor, undefined, big)).status).toBe(413);
    expect((await call("POST", `${base}/files?kind=file`, editor, undefined, html)).status).toBe(400);
  });

  it("serves any other file as an attachment of octet-stream, never as HTML", async () => {
    const { base, editor } = await claimed();
    const html = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    const upload = await call("POST", `${base}/files?name=${encodeURIComponent("../page.html")}&kind=file`, editor, undefined, html);
    expect(upload.status).toBe(201);
    const file = (await upload.json()) as { id: string; name: string; mediaType: string };
    expect(file).toMatchObject({ name: "page.html", mediaType: "application/octet-stream" });
    const served = await call("GET", `${base}/files/${file.id}`, editor);
    expect(served.headers.get("content-type")).toBe("application/octet-stream");
    expect(served.headers.get("content-disposition")).toMatch(/^attachment; filename="page.html"/);
    expect((await call("GET", `${base}/files/7b1f0d64-0f7e-4d8b-9a55-2f3f5b0f5a11`, editor)).status).toBe(404);
  });

  it("adds a link card with its preview image, and a bare card when the guard refuses", async () => {
    const { base, doc, editor } = await claimed();
    const response = await call("POST", `${base}/links`, editor, { url: "https://example.com/launch", x: 10, y: 20 });
    expect(response.status).toBe(201);
    const link = (await response.json()) as Item;
    expect(link).toMatchObject({ type: "link", url: "https://example.com/launch", title: "Launch", description: "The plan", site: "Example", x: 10, y: 20 });
    expect(link.image).toMatch(/^[0-9a-f-]{36}$/);
    const image = await call("GET", `${base}/files/${link.image}`, editor);
    expect(image.status).toBe(200);
    const bare = (await (await call("POST", `${base}/links`, editor, { url: "https://private.example/", x: 0, y: 0 })).json()) as Item;
    expect(bare).toMatchObject({ type: "link", title: "private.example" });
    expect(bare.image).toBeUndefined();
    expect((await call("POST", `${base}/links`, editor, { url: "javascript:alert(1)", x: 0, y: 0 })).status).toBe(400);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(listItems(doc).filter((item) => item.type === "link")).toHaveLength(2);
  });

  it("turns lines into stickies, fills a table by cell edits, and searches them", async () => {
    const { base, editor } = await claimed();
    const lines = await call("POST", `${base}/items/lines`, editor, { text: "Alpha\n- Beta\n\nGamma", x: 0, y: 0, color: "pink" });
    expect(lines.status).toBe(201);
    const added = ((await lines.json()) as { items: Item[] }).items;
    expect(added.map((item) => item.text)).toEqual(["Alpha", "Beta", "Gamma"]);
    const table = (await (await call("POST", `${base}/items`, editor, { type: "table", x: 500, y: 0 })).json()) as Item;
    const patched = await call("PATCH", `${base}/items/${table.id}`, editor, { cellEdits: [{ row: 0, col: 0, text: "Who" }, { row: 1, col: 2, text: "Ana" }] });
    expect(((await patched.json()) as Item).cells).toEqual([["Who", "", ""], ["", "", "Ana"], ["", "", ""]]);
    const found = (await (await call("GET", `${base}/search?q=ana`, editor)).json()) as { matches: { id: string }[] };
    expect(found.matches.map((match) => match.id)).toEqual([table.id]);
    const tooMany = Array.from({ length: 201 }, (_, index) => `n${index}`).join("\n");
    expect((await call("POST", `${base}/items/lines`, editor, { text: tooMany, x: 0, y: 0 })).status).toBe(400);
  });
});
