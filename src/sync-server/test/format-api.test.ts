import { HocuspocusProvider } from "@hocuspocus/provider";
import { formatOf, listStickies } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

/** 0000193 REQ-003: the format routes, the deprecated phase routes, and the format in the canvas list (ADR-0198). */

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const owner: TestUser = { sub: "format-owner", email: "format-owner@example.com", emailVerified: true };

async function waitFor(condition: () => boolean, timeoutMs = 3000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  return condition();
}

interface CallOptions {
  /** An OIDC user to sign a token for. Null sends no token. Defaults to the owner. */
  user?: TestUser | null;
  token?: string;
  body?: unknown;
  rawBody?: string;
}

describe("0000193 REQ-003: the format routes (ADR-0198)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logs: LogEvent[] = [];
  const providers: HocuspocusProvider[] = [];
  let counter = 0;

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  async function call(method: string, path: string, options: CallOptions = {}): Promise<Response> {
    const headers = new Headers();
    const user = options.user === undefined ? owner : options.user;
    const token = options.token ?? (user ? await keys.sign(user) : undefined);
    if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
    let body = options.rawBody;
    if (options.body !== undefined) body = JSON.stringify(options.body);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers, body });
  }

  async function synced(provider: HocuspocusProvider): Promise<void> {
    if (!(await waitFor(() => provider.isSynced, 5000))) throw new Error("provider did not sync");
  }

  /** Opens a browser-like provider as the owner. The first one claims the canvas. */
  async function open(canvasId: string): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(owner),
    });
    providers.push(provider);
    await synced(provider);
    return provider;
  }

  async function issue(canvasId: string, role: "editor" | "viewer"): Promise<string> {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, {
      body: { name: `${role} agent`, role },
    });
    expect(response.status).toBe(201);
    return ((await response.json()) as { token: string }).token;
  }

  async function expectError(response: Response, status: number, error: string): Promise<void> {
    expect({ status: response.status, body: await response.json() }).toEqual({ status, body: { error } });
  }

  const formatPath = (canvasId: string) => `/api/v1/canvases/${canvasId}/format`;
  const phasePath = (canvasId: string) => `/api/v1/canvases/${canvasId}/phase`;

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => {
        logs.push(event);
      },
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: an editor agent reads and sets the format, a browser sees it, and a viewer gets read-only", async () => {
    const canvasId = fresh("format");
    const browser = await open(canvasId);
    const editorToken = await issue(canvasId, "editor");
    const viewerToken = await issue(canvasId, "viewer");

    const initial = await call("GET", formatPath(canvasId), { token: editorToken });
    expect(initial.status).toBe(200);
    expect(await initial.json()).toEqual({ format: "big-picture" });
    expect(browser.document.share.has("canvas")).toBe(false);

    const set = await call("PUT", formatPath(canvasId), { token: editorToken, body: { format: "process-modelling" } });
    expect(set.status).toBe(200);
    expect(await set.json()).toEqual({ format: "process-modelling" });
    expect(await waitFor(() => formatOf(browser.document) === "process-modelling")).toBe(true);

    await expectError(
      await call("PUT", formatPath(canvasId), { token: viewerToken, body: { format: "software-design" } }),
      403,
      "read-only",
    );
    expect(await (await call("GET", formatPath(canvasId), { token: viewerToken })).json()).toEqual({ format: "process-modelling" });
  });

  it("AC-1: a bad format body gets 400 invalid-body and changes nothing", async () => {
    const canvasId = fresh("format-bad");
    await open(canvasId);
    for (const body of [{ format: "phase-2" }, { phase: "software-design" }, { format: "software-design", extra: 1 }, []]) {
      await expectError(await call("PUT", formatPath(canvasId), { body }), 400, "invalid-body");
    }
    expect(await (await call("GET", formatPath(canvasId))).json()).toEqual({ format: "big-picture" });
  });

  it("AC-2: the deprecated phase routes still read and set the same setting", async () => {
    const canvasId = fresh("format-alias");
    await open(canvasId);
    const set = await call("PUT", phasePath(canvasId), { body: { phase: "software-design" } });
    expect(await set.json()).toEqual({ phase: "software-design" });
    expect(await (await call("GET", formatPath(canvasId))).json()).toEqual({ format: "software-design" });
    await call("PUT", formatPath(canvasId), { body: { format: "process-modelling" } });
    expect(await (await call("GET", phasePath(canvasId))).json()).toEqual({ phase: "process-modelling" });
  });

  it("AC-3: the canvas list holds format, and phase as a deprecated copy", async () => {
    const canvasId = fresh("format-list");
    await open(canvasId);
    await call("PUT", formatPath(canvasId), { body: { format: "software-design" } });
    const deadline = Date.now() + 5000;
    let entry: Record<string, unknown> | undefined;
    while (Date.now() < deadline) {
      const list = (await (await call("GET", "/api/v1/canvases")).json()) as { canvases: Record<string, unknown>[] };
      entry = list.canvases.find((item) => item.canvasId === canvasId);
      if (entry?.format === "software-design") break;
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    expect(entry).toMatchObject({ format: "software-design", phase: "software-design" });
  });

  it("REQ-002 AC-2: a sticky body with the old pivotalLabel lands pivotal with no label", async () => {
    const canvasId = fresh("format-pivotal");
    const browser = await open(canvasId);
    const response = await call("POST", `/api/v1/canvases/${canvasId}/stickies`, {
      body: { text: "Order paid", x: 0, y: 0, pivotalLabel: "Phase 2" },
    });
    expect(response.status).toBe(201);
    const sticky = (await response.json()) as Record<string, unknown>;
    expect(sticky).toMatchObject({ pivotal: true, text: "Order paid" });
    expect(sticky).not.toHaveProperty("pivotalLabel");
    expect(await waitFor(() => listStickies(browser.document).length === 1)).toBe(true);
  });
});
