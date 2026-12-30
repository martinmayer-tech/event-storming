// 0000197 REQ-003: the server renders board images through the shared renderer (ADR-0203).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addConnector, addFrame, addLane, addSticky, setCanvasName, type Sticky } from "@event-storming/board-model";
import { DEFAULT_IMAGE_INCLUDE, pngSize, readPngText } from "@event-storming/board-model/image";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { fontMetrics, measureWith, parseImageQuery, renderServerImage, serverFonts, IMAGE_RATE_LIMIT, MAX_SERVER_IMAGE_SIDE } from "../src/boardImage";
import { CANVAS_API_ROUTES } from "../src/canvasApi";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "image-owner", email: "image-owner@example.com", emailVerified: true };
const stranger: TestUser = { sub: "image-stranger", email: "image-stranger@example.com", emailVerified: true };
const counted: TestUser = { sub: "image-counted", email: "image-counted@example.com", emailVerified: true };
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

describe("0000197 REQ-003 AC-2: the image query", () => {
  it("defaults to a plain PNG of the whole board at scale 1 and the server's largest side", () => {
    expect(parseImageQuery("/image")).toEqual({
      format: "png",
      area: { kind: "board" },
      include: DEFAULT_IMAGE_INCLUDE,
      background: "plain",
      scale: 1,
      maxSide: MAX_SERVER_IMAGE_SIDE,
    });
  });

  it("reads every area, the include list, and the size options", () => {
    const id = "6a1f0c3e-1d2b-4c5d-8e9f-0a1b2c3d4e5f";
    expect(parseImageQuery(`/image?area=frame&id=${id}`).area).toEqual({ kind: "frame", id });
    expect(parseImageQuery(`/image?area=lane&id=${id}`).area).toEqual({ kind: "lane", id });
    expect(parseImageQuery(`/image?area=stickies&ids=${id},${id}`).area).toEqual({ kind: "stickies", ids: [id, id] });
    expect(parseImageQuery("/image?area=rect&x=-10&y=0.5&width=800&height=600").area).toEqual({ kind: "rect", x: -10, y: 0.5, width: 800, height: 600 });
    const query = parseImageQuery("/image?format=svg&scale=2&maxSide=1568&background=transparent&include=lanes,pivotal");
    expect(query).toMatchObject({ format: "svg", scale: 2, maxSide: 1568, background: "transparent" });
    expect(query.include).toEqual({ lanes: true, frames: false, connectors: false, pivotal: true, authors: false, reactions: false, grid: false });
    expect(parseImageQuery("/image?include=").include.lanes).toBe(false);
  });

  it("refuses a bad value, a repeated key, or an area with missing or stray parts", () => {
    for (const query of [
      "format=gif",
      "scale=3",
      "maxSide=10",
      "maxSide=5000",
      "background=red",
      "include=lanes,tape",
      "area=frame",
      "area=lane&id=a%20b",
      "area=stickies&ids=nope",
      "area=board&id=x",
      "area=rect&x=0&y=0&width=0&height=10",
      "area=rect&x=0&y=0&width=10",
      "area=frame&id=a&ids=b",
      "area=hill",
      "scale=1&scale=2",
    ]) {
      expect(() => parseImageQuery(`/image?${query}`), query).toThrow("invalid-query");
    }
  });
});

describe("0000197 REQ-003 AC-4: the server font and rasteriser", () => {
  it("measures text from the bundled Inter font", () => {
    const { measures, buffers } = serverFonts();
    expect(buffers).toHaveLength(3);
    const regular = fontMetrics(buffers[0]!);
    expect(regular.unitsPerEm).toBeGreaterThan(0);
    const width = measures.plain("Order placed", 14);
    expect(width).toBeGreaterThan(60);
    expect(width).toBeLessThan(110);
    expect(measures.bold("Order placed", 14)).toBeGreaterThan(width);
    expect(measureWith(regular)("", 14)).toBe(0);
  });

  it("renders a PNG with the board name and export time, and shrinks a large board to the largest side", async () => {
    const stickies: Sticky[] = Array.from({ length: 30 }, (_, index) => ({
      id: `s${index}`,
      kind: "domain-event",
      text: `Event ${index}`,
      x: index * 180,
      y: 0,
      createdAt: 1,
      ...(index === 10 ? { pivotal: true as const } : {}),
    }));
    const now = new Date("2026-12-30T10:00:00.000Z");
    const image = await renderServerImage(
      { name: "Long timeline", stickies },
      { format: "png", area: { kind: "board" }, include: DEFAULT_IMAGE_INCLUDE, background: "plain", scale: 4, maxSide: 1000 },
      now,
    );
    const png = image.body as Uint8Array;
    expect([...png.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    expect(pngSize(png).width).toBe(1000);
    expect(image.width).toBe(1000);
    expect(readPngText(png)).toMatchObject({ Title: "Long timeline", "Creation Time": now.toISOString() });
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

describe("0000197 REQ-003 AC-1 and AC-3: GET /image", () => {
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

  async function board(canvasId: string, user: TestUser): Promise<{ frame: string; lane: string; event: string }> {
    const browser = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(user) });
    providers.push(browser);
    await waitForSynced(browser);
    const doc = browser.document;
    const ids = { frame: "", lane: "", event: "" };
    doc.transact(() => {
      setCanvasName(doc, "Image board");
      ids.lane = addLane(doc, { name: "Customer", y: 0, height: 240 }).id;
      ids.frame = addFrame(doc, { name: "Refunds", x: 0, y: 400, width: 400, height: 300 }).id;
      ids.event = addSticky(doc, { text: "Order placed", x: 20, y: 20 }).id;
      const pivotal = addSticky(doc, { text: "Payment taken", x: 300, y: 20, pivotal: true });
      addSticky(doc, { text: "Why so slow?", kind: "hotspot", x: 40, y: 450 });
      addConnector(doc, { from: ids.event, to: pivotal.id });
    });
    await expect.poll(async () => ((await (await call(user, "GET", `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[]).length).toBe(3);
    return ids;
  }

  it("lists the route as a read", () => {
    expect(CANVAS_API_ROUTES).toContainEqual({ method: "GET", path: "/api/v1/canvases/{canvasId}/image", operation: "getBoardImage", write: false });
  });

  it("answers a PNG of the whole board, and an SVG with the dashed pivotal line", async () => {
    const canvasId = "image-route";
    await board(canvasId, owner);
    const png = await call(owner, "GET", `/api/v1/canvases/${canvasId}/image`);
    expect(png.status).toBe(200);
    expect(png.headers.get("content-type")).toBe("image/png");
    expect(png.headers.get("cache-control")).toBe("no-store");
    const bytes = new Uint8Array(await png.arrayBuffer());
    expect([...bytes.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    expect(readPngText(bytes).Title).toBe("Image board");

    const svg = await call(owner, "GET", `/api/v1/canvases/${canvasId}/image?format=svg`);
    expect(svg.headers.get("content-type")).toBe("image/svg+xml; charset=utf-8");
    const text = await svg.text();
    expect(text).toContain('class="pivotal-line"');
    expect(text).toContain('stroke-dasharray="10 6"');
    expect(text).toContain(">Order placed</tspan>");
    expect(text).toContain('class="connector"');
    expect(text).toContain(">Customer</tspan>");
  });

  it("shows one frame, one lane, or chosen stickies, and answers 404 for one the board lacks", async () => {
    const canvasId = "image-areas";
    const ids = await board(canvasId, owner);
    const frame = await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/image?format=svg&area=frame&id=${ids.frame}`)).text();
    expect(frame).toContain(">Why so slow?</tspan>");
    expect(frame).not.toContain(">Payment taken</tspan>");
    const lane = await call(owner, "GET", `/api/v1/canvases/${canvasId}/image?format=svg&area=lane&id=${ids.lane}`);
    expect(lane.status).toBe(200);
    const chosen = await (await call(owner, "GET", `/api/v1/canvases/${canvasId}/image?format=svg&area=stickies&ids=${ids.event}`)).text();
    expect(chosen.match(/class="sticky"/g)).toHaveLength(1);
    const missing = await call(owner, "GET", `/api/v1/canvases/${canvasId}/image?area=frame&id=${ids.lane}`);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toEqual({ error: "frame-not-found" });
    const bad = await call(owner, "GET", `/api/v1/canvases/${canvasId}/image?scale=9`);
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "invalid-query" });
  });

  it("serves a viewer agent, refuses a stranger, and limits renders per caller", async () => {
    const canvasId = "image-access";
    await board(canvasId, counted);
    const tokenResponse = await call(counted, "POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { name: "Looker", role: "viewer" });
    const agent = (await tokenResponse.json()) as { token: string };
    expect((await call(agent.token, "GET", `/api/v1/canvases/${canvasId}/image?format=svg`)).status).toBe(200);
    expect((await call(stranger, "GET", `/api/v1/canvases/${canvasId}/image`)).status).toBe(403);
    const statuses: number[] = [];
    for (let index = 0; index < IMAGE_RATE_LIMIT; index += 1) {
      statuses.push((await call(counted, "GET", `/api/v1/canvases/${canvasId}/image?format=svg&maxSide=64`)).status);
    }
    expect(statuses.every((status) => status === 200)).toBe(true);
    const limited = await call(counted, "GET", `/api/v1/canvases/${canvasId}/image?format=svg`);
    expect(limited.status).toBe(429);
    expect(await limited.json()).toEqual({ error: "rate-limited" });
  });
});
