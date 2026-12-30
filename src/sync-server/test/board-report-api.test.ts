// 0000196 REQ-002: the server answers the wrap-up report from the shared builder (ADR-0208).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addLane, addSticky, setCanvasName, type Sticky } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { CANVAS_API_ROUTES, parseReportQuery } from "../src/canvasApi";
import { createSyncServer } from "../src/index";
import { PATIENCE_MS } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "report-owner", email: "report-owner@example.com", emailVerified: true };
const stranger: TestUser = { sub: "report-stranger", email: "report-stranger@example.com", emailVerified: true };

describe("0000196 REQ-002 AC-1: the report query", () => {
  it("defaults to Markdown and reads CSV", () => {
    expect(parseReportQuery("/report")).toBe("markdown");
    expect(parseReportQuery("/report?format=csv")).toBe("csv");
    expect(parseReportQuery("/report?format=markdown")).toBe("markdown");
  });

  it("refuses another format or a repeated key", () => {
    for (const query of ["format=pdf", "format=", "format=csv&format=csv"]) {
      expect(() => parseReportQuery(`/report?${query}`), query).toThrow("invalid-query");
    }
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

describe("0000196 REQ-002 AC-2: GET /report", () => {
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

  async function call(as: TestUser | string, path: string): Promise<Response> {
    const token = typeof as === "string" ? as : await keys.sign(as);
    return fetch(`http://127.0.0.1:${server.port}${path}`, { headers: { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN } });
  }

  async function board(canvasId: string): Promise<void> {
    const browser = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(owner) });
    providers.push(browser);
    await waitForSynced(browser);
    const doc = browser.document;
    doc.transact(() => {
      setCanvasName(doc, "Report board");
      addLane(doc, { name: "Customer", y: 0, height: 300 });
      addSticky(doc, { text: "Order placed", x: 20, y: 20 });
      addSticky(doc, { text: "Payment taken", x: 300, y: 20, pivotal: true });
      addSticky(doc, { text: "@SUM(A1)", kind: "hotspot", x: 320, y: 150 });
    });
    await expect.poll(async () => ((await (await call(owner, `/api/v1/canvases/${canvasId}/stickies`)).json()) as Sticky[]).length).toBe(3);
  }

  it("lists the route as a read", () => {
    expect(CANVAS_API_ROUTES).toContainEqual({ method: "GET", path: "/api/v1/canvases/{canvasId}/report", operation: "getBoardReport", write: false });
  });

  it("answers the Markdown report and the CSV of every sticky", async () => {
    const canvasId = "report-route";
    await board(canvasId);
    const markdown = await call(owner, `/api/v1/canvases/${canvasId}/report`);
    expect(markdown.status).toBe(200);
    expect(markdown.headers.get("content-type")).toBe("text/markdown; charset=utf-8");
    const text = await markdown.text();
    expect(text.startsWith("# Report board\n")).toBe(true);
    expect(text).toContain("### Lane: Customer (2 events)");
    expect(text).toContain('### Before "Payment taken" (1 event)');
    expect(text).toContain('- [ ] "@SUM(A1)", at event "Payment taken"');
    expect(text).not.toContain("## Board image");

    const csv = await call(owner, `/api/v1/canvases/${canvasId}/report?format=csv`);
    expect(csv.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    const rows = (await csv.text()).split("\r\n");
    expect(rows[0]).toBe("id,kind,text,note,lane,frame,author,event,pivotal,validated,resolved,rephrase,votes,reactions,x,y");
    expect(rows).toHaveLength(5);
    expect(rows.join("\n")).toContain(",Hotspot,'@SUM(A1),,Customer,,,Payment taken,");
  });

  it("serves a viewer agent, refuses a stranger, and answers 400 for a bad format", async () => {
    const canvasId = "report-access";
    await board(canvasId);
    const tokenResponse = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/${canvasId}/agent-tokens`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await keys.sign(owner)}`, Origin: TEST_ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Reader", role: "viewer" }),
    });
    const agent = (await tokenResponse.json()) as { token: string };
    expect((await call(agent.token, `/api/v1/canvases/${canvasId}/report?format=csv`)).status).toBe(200);
    expect((await call(stranger, `/api/v1/canvases/${canvasId}/report`)).status).toBe(403);
    const bad = await call(owner, `/api/v1/canvases/${canvasId}/report?format=pdf`);
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "invalid-query" });
  });
});
