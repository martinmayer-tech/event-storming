import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, nameOf, setCanvasName, setPhase } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

/** 0000165: canvas names and the list of a person's canvases (ADR-0181). */

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const owner: TestUser = { sub: "home-owner", email: "home-owner@example.com", emailVerified: true, username: "owner" };
const editor: TestUser = { sub: "home-editor", email: "home-editor@example.com", emailVerified: true };
const viewer: TestUser = { sub: "home-viewer", email: "home-viewer@example.com", emailVerified: true };
const invitee: TestUser = { sub: "home-invitee", email: "home-invitee@example.com", emailVerified: true };
const stranger: TestUser = { sub: "home-stranger", email: "home-stranger@example.com", emailVerified: true };

interface CallOptions {
  /** Null sends no token. Defaults to the owner. */
  user?: TestUser | null;
  token?: string;
  body?: unknown;
  rawBody?: string;
  origin?: string;
}

interface ListEntry {
  canvasId: string;
  name: string;
  role: string;
  phase: string;
  changedAt: string;
  preview: string[];
  invited: boolean;
}

async function waitFor(condition: () => boolean | Promise<boolean>, timeoutMs = 5000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return condition();
}

describe("0000165 canvas names and the canvas list (ADR-0181)", () => {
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
    if (options.origin !== undefined) headers.set("Origin", options.origin);
    let body = options.rawBody;
    if (options.body !== undefined) body = JSON.stringify(options.body);
    if (body !== undefined) headers.set("Content-Type", "application/json");
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers, body });
  }

  async function expectError(response: Response, status: number, error: string): Promise<void> {
    expect({ status: response.status, body: await response.json() }).toEqual({ status, body: { error } });
  }

  /** Opens a browser-like provider. The first opener of a canvas claims it. */
  async function open(canvasId: string, user: TestUser = owner): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(user) });
    providers.push(provider);
    if (!(await waitFor(() => provider.isSynced))) throw new Error("provider did not sync");
    return provider;
  }

  async function share(canvasId: string, user: TestUser, role: "editor" | "viewer"): Promise<void> {
    const response = await call("PUT", `/api/v1/canvases/${canvasId}/invites/${user.email}`, { body: { role } });
    expect(response.status).toBe(200);
  }

  async function issue(canvasId: string, role: "editor" | "viewer"): Promise<string> {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { body: { name: `${role} agent`, role } });
    expect(response.status).toBe(201);
    return ((await response.json()) as { token: string }).token;
  }

  async function list(user: TestUser = owner): Promise<ListEntry[]> {
    const response = await call("GET", "/api/v1/canvases", { user });
    expect(response.status).toBe(200);
    return ((await response.json()) as { canvases: ListEntry[] }).canvases;
  }

  const namePath = (canvasId: string) => `/api/v1/canvases/${canvasId}/name`;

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

  describe("REQ-001: the name routes", () => {
    it("AC-1 and AC-2: an editor agent reads Untitled canvas, renames the canvas, and the browser follows", async () => {
      const canvasId = fresh("name");
      const browser = await open(canvasId);
      const token = await issue(canvasId, "editor");

      const initial = await call("GET", namePath(canvasId), { token });
      expect({ status: initial.status, body: await initial.json() }).toEqual({ status: 200, body: { name: "Untitled canvas" } });
      // A read writes no canvas root.
      expect(browser.document.share.has("canvas")).toBe(false);

      const set = await call("PUT", namePath(canvasId), { token, body: { name: "  Checkout flow  " } });
      expect({ status: set.status, body: await set.json() }).toEqual({ status: 200, body: { name: "Checkout flow" } });
      expect(await waitFor(() => nameOf(browser.document) === "Checkout flow")).toBe(true);
    });

    it("AC-2: a person with edit access renames, and a viewer, a viewer agent, and a stranger cannot", async () => {
      const canvasId = fresh("name-roles");
      await open(canvasId);
      await share(canvasId, editor, "editor");
      await share(canvasId, viewer, "viewer");
      await open(canvasId, editor);
      await open(canvasId, viewer);
      const viewerToken = await issue(canvasId, "viewer");

      const renamed = await call("PUT", namePath(canvasId), { user: editor, body: { name: "Driver app" } });
      expect(renamed.status).toBe(200);
      await expectError(await call("PUT", namePath(canvasId), { user: viewer, body: { name: "Viewer" } }), 403, "read-only");
      await expectError(await call("PUT", namePath(canvasId), { token: viewerToken, body: { name: "Agent" } }), 403, "read-only");
      await expectError(await call("PUT", namePath(canvasId), { user: stranger, body: { name: "Mine" } }), 403, "forbidden");
      await expectError(await call("GET", namePath(canvasId), { user: stranger }), 403, "forbidden");
      await expectError(await call("GET", namePath(canvasId), { user: null }), 401, "invalid-token");
      await expectError(await call("GET", namePath("no-such-canvas")), 404, "canvas-not-found");

      const read = await call("GET", namePath(canvasId), { user: viewer });
      expect(await read.json()).toEqual({ name: "Driver app" });
    });

    it("AC-3: the server trims a name and refuses a bad body or a bad name", async () => {
      const canvasId = fresh("name-bad");
      await open(canvasId);
      const put = (body: unknown) => call("PUT", namePath(canvasId), { body });
      await expectError(await put({}), 400, "invalid-body");
      await expectError(await put({ name: 5 }), 400, "invalid-body");
      await expectError(await put({ name: "A", extra: true }), 400, "invalid-body");
      await expectError(await put(["A"]), 400, "invalid-body");
      await expectError(await call("PUT", namePath(canvasId), { rawBody: "{" }), 400, "invalid-body");
      await expectError(await put({ name: "   " }), 400, "invalid-name");
      await expectError(await put({ name: "x".repeat(81) }), 400, "invalid-name");
      await expectError(await put({ name: "Bell\u0007" }), 400, "invalid-name");
      await expectError(await put({ name: "Right\u202eto left" }), 400, "invalid-name");
      const longest = await put({ name: "x".repeat(80) });
      expect(longest.status).toBe(200);
    });

    it("AC-3: the server refuses a bad name that a browser writes into the document", async () => {
      const canvasId = fresh("name-forged");
      const browser = await open(canvasId);
      browser.document.getMap("canvas").set("name", "Tab\there");
      expect(
        await waitFor(() => logs.some((event) => event.event === "update-refused" && event.canvasId === canvasId)),
      ).toBe(true);
      const read = await call("GET", namePath(canvasId));
      expect(await read.json()).toEqual({ name: "Untitled canvas" });
    });

    it("AC-4: export carries the name, and import names a canvas that has none", async () => {
      const source = fresh("name-export");
      const browser = await open(source);
      setCanvasName(browser.document, "Loyalty points");
      expect(await waitFor(async () => ((await (await call("GET", namePath(source))).json()) as { name: string }).name === "Loyalty points")).toBe(true);
      const exported = await call("GET", `/api/v1/canvases/${source}/export`);
      const file = (await exported.json()) as Record<string, unknown>;
      expect(file.name).toBe("Loyalty points");

      const target = fresh("name-import");
      await open(target);
      const imported = await call("POST", `/api/v1/canvases/${target}/import`, { body: file });
      expect(imported.status).toBe(200);
      expect(await (await call("GET", namePath(target))).json()).toEqual({ name: "Loyalty points" });
    });
  });

  describe("REQ-002: the list route", () => {
    it("AC-1: lists the caller's canvases with name, role, phase, preview, and change time, newest change first", async () => {
      const named = fresh("list-named");
      const shared = fresh("list-shared");
      const pending = fresh("list-pending");
      const browser = await open(named);
      browser.document.transact(() => {
        setCanvasName(browser.document, "Warehouse returns");
        setPhase(browser.document, "process-modelling");
      });
      addSticky(browser.document, { text: "Returned", kind: "domain-event", x: 0, y: 0 });
      addSticky(browser.document, { text: "Clerk", kind: "actor", x: 200, y: 0 });

      // The editor owns `shared` and gives the owner a role there.
      await open(shared, editor);
      await call("PUT", `/api/v1/canvases/${shared}/invites/${owner.email}`, { user: editor, body: { role: "editor" } });
      await open(shared, owner);
      await open(pending, stranger);
      await call("PUT", `/api/v1/canvases/${pending}/invites/${owner.email}`, { user: stranger, body: { role: "viewer" } });

      expect(
        await waitFor(async () => (await list()).find((entry) => entry.canvasId === named)?.name === "Warehouse returns"),
      ).toBe(true);
      const entries = await list();
      const byId = Object.fromEntries(entries.map((entry) => [entry.canvasId, entry]));
      expect(byId[named]).toMatchObject({
        name: "Warehouse returns",
        role: "owner",
        phase: "process-modelling",
        preview: ["domain-event", "actor"],
        invited: false,
      });
      expect(byId[shared]).toMatchObject({ name: "Untitled canvas", role: "editor", phase: "big-picture", preview: [], invited: false });
      expect(byId[pending]).toMatchObject({ role: "viewer", invited: true });
      const times = entries.map((entry) => entry.changedAt);
      expect([...times].sort().reverse()).toEqual(times);
      for (const time of times) expect(new Date(time).toISOString()).toBe(time);

      // Only canvases the caller can open: the stranger sees their own canvas alone.
      expect((await list(stranger)).map((entry) => entry.canvasId)).toEqual([pending]);
      expect(await list(invitee)).toEqual([]);
    });

    it("AC-2: a read keeps the time of the last change", async () => {
      const canvasId = fresh("list-time");
      const browser = await open(canvasId);
      addSticky(browser.document, { text: "Placed", kind: "domain-event", x: 0, y: 0 });
      const stored = async () => (await list()).find((entry) => entry.canvasId === canvasId);
      expect(await waitFor(async () => (await stored())?.preview.length === 1)).toBe(true);
      const before = (await stored())?.changedAt;
      await new Promise((resolve) => setTimeout(resolve, 30));
      await call("GET", namePath(canvasId));
      await call("GET", `/api/v1/canvases/${canvasId}/stickies`);
      expect((await stored())?.changedAt).toBe(before);
    });

    it("AC-3: the route checks the token and the origin, and refuses agent tokens", async () => {
      const canvasId = fresh("list-auth");
      await open(canvasId);
      const token = await issue(canvasId, "editor");
      await expectError(await call("GET", "/api/v1/canvases", { token }), 403, "team-token-required");
      await expectError(await call("GET", "/api/v1/canvases", { user: null }), 401, "invalid-token");
      await expectError(await call("GET", "/api/v1/canvases", { token: await keys.signForged(owner) }), 401, "invalid-token");
      await expectError(await call("GET", "/api/v1/canvases", { token: await keys.sign(owner, { expiresIn: -5 }) }), 401, "invalid-token");
      await expectError(await call("GET", "/api/v1/canvases", { origin: "https://evil.example" }), 403, "origin");
      // A person may not create a board through the API. Only a team agent token may (ADR-0194).
      await expectError(await call("POST", "/api/v1/canvases", { body: {} }), 403, "team-token-only");
      await expectError(await call("PUT", "/api/v1/canvases", { body: {} }), 404, "not-found");
      const allowed = await call("GET", "/api/v1/canvases", { origin: TEST_ORIGIN });
      expect(allowed.status).toBe(200);
      expect(allowed.headers.get("access-control-allow-origin")).toBe(TEST_ORIGIN);
      // Log lines never hold the token.
      expect(JSON.stringify(logs)).not.toContain(token);
    });
  });
});

describe("0000165 REQ-002 the card preview (ADR-0181)", () => {
  it("AC-1: picks at most six kinds at even steps from left to right", async () => {
    const { summariseCanvas, MAX_PREVIEW_KINDS } = await import("../src/canvasSummary");
    const { Doc } = await import("yjs");
    const doc = new Doc();
    expect(summariseCanvas(doc)).toEqual({ name: "Untitled canvas", phase: "big-picture", preview: [] });
    const kinds = ["actor", "command", "domain-event", "policy", "read-model", "external-system", "aggregate", "hotspot", "actor", "command", "policy", "hotspot"] as const;
    // Added out of order, so only the sort puts them left to right.
    [...kinds].reverse().forEach((kind, index) => addSticky(doc, { text: kind, kind, x: (kinds.length - 1 - index) * 100, y: 0 }));
    const { preview } = summariseCanvas(doc);
    expect(MAX_PREVIEW_KINDS).toBe(6);
    expect(preview).toEqual(["actor", "domain-event", "read-model", "aggregate", "actor", "policy"]);
  });
});
