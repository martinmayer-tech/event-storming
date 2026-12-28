import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { listStickies, stickiesOf, type Sticky } from "@event-storming/board-model";
import pg from "pg";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CANVAS_API_ROUTES, createCanvasApiHandler, type RestContext } from "../src/canvasApi";
import { MAX_BODY_BYTES, MAX_STICKY_BODY_BYTES } from "../src/api";
import { createMemoryAccessStore, createSyncServer } from "../src/index";
import { createCallLimiter } from "../src/rateLimit";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true };
const viewer: TestUser = { sub: "viewer-sub", email: "viewer@example.com", emailVerified: true };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };

// The shipped spec is the contract. The plan copy moves to the archive at ship.
const SPEC_PATH = fileURLToPath(new URL("../docs/openapi.yaml", import.meta.url));
const AGENT_API_DOC_PATH = fileURLToPath(new URL("../../../docs/agent-api.md", import.meta.url));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const UNKNOWN_STICKY = "00000000-0000-4000-8000-000000000000";
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

function waitForSynced(provider: HocuspocusProvider, timeoutMs = PATIENCE_MS): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) {
      resolve();
      return;
    }
    const timer = setTimeout(() => reject(new Error("provider did not sync")), timeoutMs);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
}

/**
 * Reads the paths and their methods from the OpenAPI file with a small line parser.
 * No YAML parser sits in node_modules, and the file keeps the standard two-space layout.
 */
function specRoutes(specPath = SPEC_PATH): Map<string, Set<string>> {
  const routes = new Map<string, Set<string>>();
  let inPaths = false;
  let current: Set<string> | undefined;
  for (const line of readFileSync(specPath, "utf8").split("\n")) {
    if (/^\S/.test(line)) {
      inPaths = line.startsWith("paths:");
      current = undefined;
      continue;
    }
    if (!inPaths) continue;
    const path = /^ {2}(\/\S*):\s*$/.exec(line);
    if (path?.[1]) {
      current = new Set();
      routes.set(path[1], current);
      continue;
    }
    const method = /^ {4}(get|post|put|patch|delete|options|head):\s*$/.exec(line);
    if (method?.[1]) current?.add(method[1].toUpperCase());
  }
  return routes;
}

interface CallOptions {
  /** An OIDC user to sign a token for. Null sends no token. Defaults to the owner. */
  user?: TestUser | null;
  /** A raw bearer token, such as an agent token secret. */
  token?: string;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
}

function harness(getServer: () => SyncServer, getKeys: () => TestKeys) {
  const providers: HocuspocusProvider[] = [];

  async function call(method: string, path: string, options: CallOptions = {}): Promise<Response> {
    const headers = new Headers(options.headers);
    const user = options.user === undefined ? owner : options.user;
    const token = options.token ?? (user ? await getKeys().sign(user) : undefined);
    if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
    let body: string | undefined = options.rawBody;
    if (options.body !== undefined) body = JSON.stringify(options.body);
    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(`http://127.0.0.1:${getServer().port}${path}`, { method, headers, body });
  }

  function connect(canvasId: string, user: TestUser): HocuspocusProvider {
    const provider = new HocuspocusProvider({
      url: getServer().url,
      name: canvasId,
      token: () => getKeys().sign(user),
    });
    providers.push(provider);
    return provider;
  }

  /** The owner opens the canvas, which claims it. The provider stays connected. */
  async function claim(canvasId: string): Promise<HocuspocusProvider> {
    const provider = connect(canvasId, owner);
    await waitForSynced(provider);
    return provider;
  }

  /** Adds a human member through an invite that the member's first connection accepts. */
  async function addMember(canvasId: string, user: TestUser, role: "editor" | "viewer") {
    await getServer().accessStore.putInvite(canvasId, user.email ?? "", role, owner.sub);
    await waitForSynced(connect(canvasId, user));
  }

  /** The owner issues an agent token and returns its id and secret. */
  async function issue(
    canvasId: string,
    role: "editor" | "viewer",
  ): Promise<{ id: string; token: string }> {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, {
      body: { name: `${role} agent`, role },
    });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  function destroyProviders(): void {
    while (providers.length > 0) providers.pop()?.destroy();
  }

  return { call, connect, claim, addMember, issue, destroyProviders };
}

const stickiesPath = (canvasId: string) => `/api/v1/canvases/${canvasId}/stickies`;
const stickyPath = (canvasId: string, id: string) => `${stickiesPath(canvasId)}/${id}`;

describe("req-002-rest-canvas-actions: sticky and canvas routes (U5)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logs: LogEvent[] = [];
  let counter = 0;
  const h = harness(
    () => server,
    () => keys,
  );
  const { call, connect, claim, addMember, issue } = h;

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  async function expectError(response: Response, status: number, error: string): Promise<void> {
    expect({ status: response.status, body: await response.json() }).toEqual({
      status,
      body: { error },
    });
  }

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
    h.destroyProviders();
  });

  afterAll(async () => {
    await server?.stop();
  });

  describe("req-002-rest-canvas-actions: AC-1 an agent runs every sticky action", () => {
    it("AC-1: an editor agent token lists, creates, reads, patches, and deletes, and a Yjs client sees each write", async () => {
      const canvasId = fresh("actions");
      const client = await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const seen = () => listStickies(client.document);

      const empty = await call("GET", stickiesPath(canvasId), { token });
      expect(empty.status).toBe(200);
      expect(await empty.json()).toEqual([]);

      const before = Date.now();
      const created = await call("POST", stickiesPath(canvasId), {
        token,
        body: { text: "Order placed", x: 10, y: 20 },
      });
      expect(created.status).toBe(201);
      const sticky = (await created.json()) as Sticky;
      expect(sticky).toEqual({
        id: expect.stringMatching(UUID),
        kind: "domain-event",
        text: "Order placed",
        x: 10,
        y: 20,
        createdAt: expect.any(Number),
        // A REST create records the caller as the author (ADR-0191).
        author: expect.stringMatching(/^agent:/),
      });
      expect(sticky.createdAt).toBeGreaterThanOrEqual(before);
      expect(await waitFor(() => seen().some((s) => s.id === sticky.id))).toBe(true);

      const read = await call("GET", stickyPath(canvasId, sticky.id), { token });
      expect(read.status).toBe(200);
      expect(await read.json()).toEqual(sticky);

      const renamed = await call("PATCH", stickyPath(canvasId, sticky.id), {
        token,
        body: { text: "Order confirmed" },
      });
      expect(renamed.status).toBe(200);
      expect(await renamed.json()).toEqual({ ...sticky, text: "Order confirmed" });
      expect(await waitFor(() => seen()[0]?.text === "Order confirmed")).toBe(true);

      const moved = await call("PATCH", stickyPath(canvasId, sticky.id), {
        token,
        body: { x: -5.5, y: 300, kind: "command" },
      });
      expect(moved.status).toBe(200);
      const expected = { ...sticky, text: "Order confirmed", x: -5.5, y: 300, kind: "command" };
      expect(await moved.json()).toEqual(expected);
      expect(await waitFor(() => JSON.stringify(seen()) === JSON.stringify([expected]))).toBe(true);

      const listed = await call("GET", stickiesPath(canvasId), { token });
      expect(await listed.json()).toEqual([expected]);

      const deleted = await call("DELETE", stickyPath(canvasId, sticky.id), { token });
      expect(deleted.status).toBe(204);
      expect(await deleted.text()).toBe("");
      expect(await waitFor(() => seen().length === 0)).toBe(true);

      await expectError(
        await call("GET", stickyPath(canvasId, sticky.id), { token }),
        404,
        "sticky-not-found",
      );
    });

    it("AC-1: the list follows listStickies order", async () => {
      const canvasId = fresh("order");
      await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const ids: string[] = [];
      for (const text of ["first", "second", "third"]) {
        const response = await call("POST", stickiesPath(canvasId), {
          token,
          body: { text, kind: "policy", x: 0, y: 0 },
        });
        ids.push(((await response.json()) as Sticky).id);
      }
      const listed = (await (await call("GET", stickiesPath(canvasId), { token })).json()) as Sticky[];
      const doc = new Y.Doc();
      const map = doc.getMap<Y.Map<unknown>>("stickies");
      for (const s of listed) map.set(s.id, new Y.Map<unknown>(Object.entries(s)));
      expect(listed.map((s) => s.id)).toEqual(listStickies(doc).map((s) => s.id));
      expect(new Set(listed.map((s) => s.id))).toEqual(new Set(ids));
    });

    it("AC-1: a REST write reaches a connected Yjs client with p95 below 200 ms over 100 writes", async () => {
      const canvasId = fresh("latency");
      const client = await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const stickies = client.document.getMap("stickies");
      const samples: number[] = [];
      for (let i = 0; i < 100; i += 1) {
        const arrived = new Promise<number>((resolve) => {
          const listener = () => {
            stickies.unobserveDeep(listener);
            resolve(performance.now());
          };
          stickies.observeDeep(listener);
        });
        const start = performance.now();
        const response = await call("POST", stickiesPath(canvasId), {
          token,
          body: { text: `write ${i}`, x: i, y: i },
        });
        expect(response.status).toBe(201);
        samples.push((await arrived) - start);
      }
      const p50 = percentile(samples, 50);
      const p95 = percentile(samples, 95);
      console.info(`U5 REST write to Yjs client over 100 writes: p50 ${p50.toFixed(2)} ms, p95 ${p95.toFixed(2)} ms`);
      expect(p95).toBeLessThan(200);
      expect(stickies.size).toBe(100);
      // REST writes share one Yjs client id, so the state vector stays small. The server's people
      // entry for the connected owner holds the one other id (ADR-0191).
      expect(Y.decodeStateVector(Y.encodeStateVector(client.document)).size).toBe(2);
    });
  });

  describe("req-002-rest-canvas-actions: AC-2 bad input and viewer writes fail", () => {
    it("AC-2: a viewer token gets read-only, an editor posting 600 characters gets invalid-sticky, a bad file gets invalid-canvas-file, and the canvas holds no new sticky", async () => {
      const canvasId = fresh("refuse");
      const client = await claim(canvasId);
      const { token: viewerToken } = await issue(canvasId, "viewer");
      const { token: editorToken } = await issue(canvasId, "editor");

      await expectError(
        await call("POST", stickiesPath(canvasId), {
          token: viewerToken,
          body: { text: "valid", x: 0, y: 0 },
        }),
        403,
        "read-only",
      );
      await expectError(
        await call("POST", stickiesPath(canvasId), {
          token: editorToken,
          body: { text: "a".repeat(600), x: 0, y: 0 },
        }),
        400,
        "invalid-sticky",
      );
      await expectError(
        await call("POST", `/api/v1/canvases/${canvasId}/import`, {
          token: editorToken,
          body: { format: "eventstorming-canvas", version: 3, stickies: [] },
        }),
        400,
        "invalid-canvas-file",
      );

      // A later valid write proves the earlier refusals left the live document unchanged.
      const marker = await call("POST", stickiesPath(canvasId), {
        token: editorToken,
        body: { text: "marker", x: 1, y: 1 },
      });
      expect(marker.status).toBe(201);
      expect(await waitFor(() => listStickies(client.document).length === 1)).toBe(true);
      const listed = (await (await call("GET", stickiesPath(canvasId), { token: viewerToken })).json()) as Sticky[];
      expect(listed.map((s) => s.text)).toEqual(["marker"]);
      expect(listStickies(client.document).map((s) => s.text)).toEqual(["marker"]);
    });

    it("AC-2: a viewer token reads but cannot patch, delete, or import", async () => {
      const canvasId = fresh("viewer");
      await claim(canvasId);
      const { token: editorToken } = await issue(canvasId, "editor");
      const { token } = await issue(canvasId, "viewer");
      const sticky = (await (
        await call("POST", stickiesPath(canvasId), {
          token: editorToken,
          body: { text: "keep", x: 0, y: 0 },
        })
      ).json()) as Sticky;

      expect((await call("GET", stickiesPath(canvasId), { token })).status).toBe(200);
      expect((await call("GET", stickyPath(canvasId, sticky.id), { token })).status).toBe(200);
      expect((await call("GET", `/api/v1/canvases/${canvasId}/export`, { token })).status).toBe(200);
      await expectError(
        await call("PATCH", stickyPath(canvasId, sticky.id), { token, body: { text: "x" } }),
        403,
        "read-only",
      );
      await expectError(await call("DELETE", stickyPath(canvasId, sticky.id), { token }), 403, "read-only");
      await expectError(
        await call("POST", `/api/v1/canvases/${canvasId}/import`, { token, rawBody: "{}" }),
        403,
        "read-only",
      );
      const listed = (await (await call("GET", stickiesPath(canvasId), { token })).json()) as Sticky[];
      expect(listed).toEqual([sticky]);
    });

    it("AC-2: bad bodies get invalid-sticky or body-too-large and leave the live document unchanged", async () => {
      const canvasId = fresh("bodies");
      const client = await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const sticky = (await (
        await call("POST", stickiesPath(canvasId), { token, body: { text: "keep", x: 0, y: 0 } })
      ).json()) as Sticky;
      await waitFor(() => listStickies(client.document).length === 1);
      const snapshot = JSON.stringify(client.document.getMap("stickies").toJSON());

      const badCreates: CallOptions[] = [
        { rawBody: "{not json" },
        { body: [] },
        { body: { text: "t", x: 0 } },
        { body: { text: "t", x: 0, y: 0, id: UNKNOWN_STICKY } },
        { body: { text: "t", x: 0, y: 0, kind: "unknown-kind" } },
        { body: { text: 5, x: 0, y: 0 } },
        { body: { text: "t", x: "1", y: 0 } },
        { rawBody: '{"text":"t","x":1e999,"y":0}' },
        { body: { text: "t", x: 0, y: 0 }, headers: { "Content-Type": "text/plain" } },
      ];
      for (const options of badCreates) {
        await expectError(await call("POST", stickiesPath(canvasId), { token, ...options }), 400, "invalid-sticky");
      }

      const badPatches: CallOptions[] = [
        { body: {} },
        { body: { text: "a".repeat(501) } },
        { body: { kind: "nope" } },
        { body: { createdAt: 1 } },
        { rawBody: '{"x":-1e999}' },
      ];
      for (const options of badPatches) {
        await expectError(
          await call("PATCH", stickyPath(canvasId, sticky.id), { token, ...options }),
          400,
          "invalid-sticky",
        );
      }

      await expectError(
        await call("POST", stickiesPath(canvasId), {
          token,
          body: { text: "a".repeat(400), x: 0, y: 0, pad: "p".repeat(MAX_STICKY_BODY_BYTES) },
        }),
        400,
        "body-too-large",
      );

      // Give any stray update time to arrive before the comparison.
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(JSON.stringify(client.document.getMap("stickies").toJSON())).toBe(snapshot);
      expect(await (await call("GET", stickiesPath(canvasId), { token })).json()).toEqual([sticky]);
      expect(logs.filter((e) => e.canvasId === canvasId && JSON.stringify(e).includes("a".repeat(50)))).toEqual([]);
    });

    it("0000091 REQ-001 AC-1: a lone surrogate in text or a note gets invalid-sticky and no change (ADR-0107)", async () => {
      const canvasId = fresh("surrogate");
      const client = await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const kept = await call("POST", stickiesPath(canvasId), { token, body: { text: "kept \u{1F600}", x: 0, y: 0 } });
      expect(kept.status).toBe(201);
      const sticky = (await kept.json()) as Sticky;
      await waitFor(() => listStickies(client.document).length === 1);

      await expectError(
        await call("POST", stickiesPath(canvasId), { token, body: { text: "a\uD800b", x: 0, y: 0 } }),
        400,
        "invalid-sticky",
      );
      await expectError(
        await call("PATCH", stickyPath(canvasId, sticky.id), { token, body: { note: "\uDC00x" } }),
        400,
        "invalid-sticky",
      );
      expect(listStickies(client.document)).toEqual([sticky]);
    });

    it("0000064 REQ-001 AC-2: a coordinate past 1e8 gets invalid-sticky or invalid-canvas-file (ADR-0080)", async () => {
      const canvasId = fresh("range");
      const client = await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const edge = await call("POST", stickiesPath(canvasId), { token, body: { text: "edge", x: 1e8, y: -1e8 } });
      expect(edge.status).toBe(201);
      const sticky = (await edge.json()) as Sticky;
      await waitFor(() => listStickies(client.document).length === 1);

      await expectError(
        await call("POST", stickiesPath(canvasId), { token, body: { text: "far", x: 0, y: -1e8 - 1 } }),
        400,
        "invalid-sticky",
      );
      await expectError(
        await call("PATCH", stickyPath(canvasId, sticky.id), { token, body: { x: 1e9 } }),
        400,
        "invalid-sticky",
      );
      const exported = (await (await call("GET", `/api/v1/canvases/${canvasId}/export`, { token })).json()) as {
        stickies: Record<string, unknown>[];
      };
      const far = { ...exported, stickies: [{ ...exported.stickies[0], id: UNKNOWN_STICKY, x: 1e9 }] };
      await expectError(
        await call("POST", `/api/v1/canvases/${canvasId}/import`, { token, body: far }),
        400,
        "invalid-canvas-file",
      );
      expect(await (await call("GET", stickiesPath(canvasId), { token })).json()).toEqual([sticky]);
    });

    it("AC-1: an unknown sticky id gets sticky-not-found on read, patch, and delete, and a malformed one gets invalid-body", async () => {
      const canvasId = fresh("unknown");
      await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const path = stickyPath(canvasId, UNKNOWN_STICKY);
      await expectError(await call("GET", path, { token }), 404, "sticky-not-found");
      await expectError(await call("PATCH", path, { token, body: { x: 1 } }), 404, "sticky-not-found");
      await expectError(await call("DELETE", path, { token }), 404, "sticky-not-found");
      await expectError(await call("GET", stickyPath(canvasId, "not-a-uuid"), { token }), 400, "invalid-body");
      await expectError(await call("GET", stickiesPath("Bad_Canvas"), { token }), 400, "invalid-body");
    });

    it("0000061 REQ-002 AC-1: a stored upper-case key answers get, patch, and delete in either case (ADR-0077)", async () => {
      const canvasId = fresh("upper");
      const provider = await claim(canvasId);
      const upper = "0B0E5C1D-AAAA-4BBB-8CCC-DDDDEEEEFFFF";
      // An import before ADR-0077 stored the id as the file wrote it.
      stickiesOf(provider.document).set(
        upper,
        new Y.Map<unknown>(Object.entries({ id: upper, kind: "domain-event", text: "imported", x: 1, y: 2, createdAt: 1 })),
      );
      const { token } = await issue(canvasId, "editor");
      let listed: Sticky[] = [];
      for (let tries = 0; tries < 50 && listed.length === 0; tries += 1) {
        listed = (await (await call("GET", stickiesPath(canvasId), { token })).json()) as Sticky[];
        if (listed.length === 0) await new Promise((resolve) => setTimeout(resolve, 20));
      }
      expect(listed.map((sticky) => sticky.id)).toEqual([upper]);

      const lowerPath = stickyPath(canvasId, upper.toLowerCase());
      const read = await call("GET", lowerPath, { token });
      expect(read.status).toBe(200);
      expect(((await read.json()) as Sticky).id).toBe(upper);
      const patched = await call("PATCH", stickyPath(canvasId, upper), { token, body: { text: "edited" } });
      expect(patched.status).toBe(200);
      expect(((await patched.json()) as Sticky).text).toBe("edited");
      expect((await call("DELETE", lowerPath, { token })).status).toBe(204);
      await expectError(await call("GET", lowerPath, { token }), 404, "sticky-not-found");
    });

    it("AC-2: callers without access get invalid-token, forbidden, canvas-not-found, or origin", async () => {
      const canvasId = fresh("access");
      await claim(canvasId);
      const other = fresh("other");
      await claim(other);
      const { token: otherToken } = await issue(other, "editor");

      await expectError(await call("GET", stickiesPath(canvasId), { user: null }), 401, "invalid-token");
      await expectError(await call("GET", stickiesPath(canvasId), { token: otherToken }), 401, "invalid-token");
      await expectError(await call("GET", stickiesPath(canvasId), { user: stranger }), 403, "forbidden");
      await expectError(
        await call("POST", stickiesPath(canvasId), { user: stranger, body: { text: "t", x: 0, y: 0 } }),
        403,
        "forbidden",
      );
      await expectError(await call("GET", stickiesPath(fresh("unclaimed"))), 404, "canvas-not-found");
      await expectError(
        await call("GET", stickiesPath(canvasId), { headers: { Origin: "http://evil.example" } }),
        403,
        "origin",
      );
      // The REST API never claims a canvas: the unclaimed canvas stays without an owner.
      const unclaimed = fresh("unclaimed");
      await call("GET", `/api/v1/canvases/${unclaimed}/export`, { user: stranger });
      expect(await server.accessStore.canvasExists(unclaimed)).toBe(false);
    });

    it("AC-2: an allowed origin gets CORS headers and a preflight passes", async () => {
      const canvasId = fresh("cors");
      await claim(canvasId);
      const response = await call("GET", stickiesPath(canvasId), { headers: { Origin: TEST_ORIGIN } });
      expect(response.status).toBe(200);
      expect(response.headers.get("access-control-allow-origin")).toBe(TEST_ORIGIN);
      const preflight = await call("OPTIONS", stickyPath(canvasId, UNKNOWN_STICKY), {
        user: null,
        headers: { Origin: TEST_ORIGIN },
      });
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get("access-control-allow-methods")).toContain("PATCH");
    });
  });

  describe("req-001-sticky-body-cap (0000019): escaped JSON fits the sticky routes", () => {
    /** Escapes every UTF-16 code unit as \uXXXX, as Python json.dumps does for non-ASCII text. */
    const escapeAll = (text: string) =>
      text.split("").map((unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`).join("");
    const fullText = "é".repeat(500);
    const fullNote = "ü".repeat(500);
    const escapedBody = (extra = "") =>
      `{"text":"${escapeAll(fullText)}","note":"${escapeAll(fullNote)}","kind":"hotspot","x":12.5,"y":-40${extra}}`;

    it("AC-1: a full sticky with every character escaped posts with 201 and patches with 200", async () => {
      const canvasId = fresh("escaped");
      await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const body = escapedBody();
      const bytes = Buffer.byteLength(body);
      expect(bytes).toBeGreaterThan(MAX_BODY_BYTES);
      expect(bytes).toBeLessThanOrEqual(MAX_STICKY_BODY_BYTES);

      const created = await call("POST", stickiesPath(canvasId), { token, rawBody: body });
      expect(created.status).toBe(201);
      const sticky = (await created.json()) as Sticky;
      expect(sticky).toMatchObject({ text: fullText, note: fullNote, kind: "hotspot", x: 12.5, y: -40 });

      const patchBody = `{"text":"${escapeAll("ö".repeat(500))}","note":"${escapeAll(fullNote)}"}`;
      expect(Buffer.byteLength(patchBody)).toBeGreaterThan(MAX_BODY_BYTES);
      const patched = await call("PATCH", stickyPath(canvasId, sticky.id), { token, rawBody: patchBody });
      expect(patched.status).toBe(200);
      expect(await patched.json()).toMatchObject({ id: sticky.id, text: "ö".repeat(500), note: fullNote });
    });

    it("AC-2: a sticky body over 8,192 bytes gets body-too-large and stores nothing", async () => {
      const canvasId = fresh("over-sticky");
      await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const base = escapedBody();
      const pad = MAX_STICKY_BODY_BYTES + 1 - Buffer.byteLength(escapedBody(',"pad":""'));
      const body = escapedBody(`,"pad":"${"p".repeat(pad)}"`);
      expect(Buffer.byteLength(body)).toBe(MAX_STICKY_BODY_BYTES + 1);
      expect(Buffer.byteLength(base)).toBeLessThan(MAX_STICKY_BODY_BYTES);
      await expectError(await call("POST", stickiesPath(canvasId), { token, rawBody: body }), 400, "body-too-large");
      expect(await (await call("GET", stickiesPath(canvasId), { token })).json()).toEqual([]);
    });

    it("AC-3: the token route keeps the 4,096-byte cap", async () => {
      expect(MAX_BODY_BYTES).toBe(4096);
      expect(MAX_STICKY_BODY_BYTES).toBe(8192);
      const canvasId = fresh("token-cap");
      await claim(canvasId);
      const padding = MAX_BODY_BYTES + 1 - Buffer.byteLength(JSON.stringify({ name: "A", role: "editor", pad: "" }));
      const rawBody = JSON.stringify({ name: "A", role: "editor", pad: "x".repeat(padding) });
      expect(Buffer.byteLength(rawBody)).toBe(MAX_BODY_BYTES + 1);
      await expectError(
        await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { rawBody }),
        400,
        "body-too-large",
      );
    });
  });

  describe("req-002-rest-canvas-actions: human members through OIDC", () => {
    it("AC-1: a human editor runs every sticky action, and a human viewer gets read-only", async () => {
      const canvasId = fresh("human");
      const client = await claim(canvasId);
      await addMember(canvasId, editor, "editor");
      await addMember(canvasId, viewer, "viewer");

      const created = await call("POST", stickiesPath(canvasId), {
        user: editor,
        body: { text: "Human sticky", kind: "actor", x: 1, y: 2 },
      });
      expect(created.status).toBe(201);
      const sticky = (await created.json()) as Sticky;
      expect(sticky.kind).toBe("actor");
      expect(await waitFor(() => listStickies(client.document).length === 1)).toBe(true);

      const patched = await call("PATCH", stickyPath(canvasId, sticky.id), {
        user: editor,
        body: { y: 99 },
      });
      expect(await patched.json()).toEqual({ ...sticky, y: 99 });
      expect(await (await call("GET", stickiesPath(canvasId), { user: viewer })).json()).toEqual([
        { ...sticky, y: 99 },
      ]);
      await expectError(
        await call("DELETE", stickyPath(canvasId, sticky.id), { user: viewer }),
        403,
        "read-only",
      );
      expect((await call("DELETE", stickyPath(canvasId, sticky.id), { user: owner })).status).toBe(204);
      expect(await waitFor(() => listStickies(client.document).length === 0)).toBe(true);
    });

    it("AC-1: a REST write with no connected client still serves the next read", async () => {
      const canvasId = fresh("cold");
      const provider = await claim(canvasId);
      provider.destroy();
      const created = await call("POST", stickiesPath(canvasId), { body: { text: "cold", x: 0, y: 0 } });
      expect(created.status).toBe(201);
      const listed = (await (await call("GET", stickiesPath(canvasId))).json()) as Sticky[];
      expect(listed.map((s) => s.text)).toEqual(["cold"]);
      const late = connect(canvasId, owner);
      await waitForSynced(late);
      expect(listStickies(late.document).map((s) => s.text)).toEqual(["cold"]);
    });
  });

  describe("req-002-rest-canvas-actions: AC-3 export, import, and the OpenAPI file agree", () => {
    it("AC-3: export then import into a canvas that holds 1 of the ids gives imported 2 and skipped 1", async () => {
      const source = fresh("source");
      await claim(source);
      const { token: sourceToken } = await issue(source, "editor");
      for (const [i, text] of ["one", "two", "three"].entries()) {
        const response = await call("POST", stickiesPath(source), {
          token: sourceToken,
          body: { text, kind: "hotspot", x: i, y: i },
        });
        expect(response.status).toBe(201);
      }

      const exported = await call("GET", `/api/v1/canvases/${source}/export`, { token: sourceToken });
      expect(exported.status).toBe(200);
      expect(exported.headers.get("content-type")).toContain("application/json");
      const file = (await exported.json()) as {
        format: string;
        version: number;
        workshopFormat: string;
        canvasId: string;
        exportedAt: string;
        stickies: Sticky[];
      };
      expect(file).toEqual({
        format: "eventstorming-canvas",
        version: 2,
        workshopFormat: "big-picture",
        canvasId: source,
        exportedAt: expect.any(String),
        // Export leaves the author out, so the file holds each sticky without it (ADR-0191).
        stickies: ((await (await call("GET", stickiesPath(source), { token: sourceToken })).json()) as Sticky[]).map(
          (sticky) => {
            const rest: Partial<Sticky> = { ...sticky };
            delete rest.author;
            return rest;
          },
        ),
      });
      expect(file.stickies).toHaveLength(3);

      const target = fresh("target");
      const client = await claim(target);
      const { token } = await issue(target, "editor");
      const seed = await call("POST", `/api/v1/canvases/${target}/import`, {
        token,
        body: { ...file, stickies: [file.stickies[1]] },
      });
      expect(await seed.json()).toEqual({ imported: 1, skipped: 0 });

      const imported = await call("POST", `/api/v1/canvases/${target}/import`, { token, body: file });
      expect(imported.status).toBe(200);
      expect(await imported.json()).toEqual({ imported: 2, skipped: 1 });

      const listed = (await (await call("GET", stickiesPath(target), { token })).json()) as Sticky[];
      expect(listed).toEqual(file.stickies);
      expect(await waitFor(() => listStickies(client.document).length === 3)).toBe(true);
    });

    it("AC-3: an import body over 5 MiB gets body-too-large", async () => {
      const canvasId = fresh("large");
      await claim(canvasId);
      const { token } = await issue(canvasId, "editor");
      const rawBody = JSON.stringify({ pad: "p".repeat(5 * 1024 * 1024) });
      await expectError(
        await call("POST", `/api/v1/canvases/${canvasId}/import`, { token, rawBody }),
        400,
        "body-too-large",
      );
    });

    it("AC-3: every method and path the server routes under /api/v1 appears in openapi.yaml", async () => {
      const spec = specRoutes();
      for (const route of CANVAS_API_ROUTES) {
        expect(spec.get(route.path), `${route.method} ${route.path}`).toContain(route.method);
      }

      // Probe each known path with every method and no token. A routed pair answers with
      // something other than 404 not-found, and the spec must list it.
      const paths = new Set([...spec.keys(), ...CANVAS_API_ROUTES.map((r) => r.path)]);
      const sample: Record<string, string> = {
        canvasId: "probe-canvas",
        stickyId: UNKNOWN_STICKY,
        tokenId: UNKNOWN_STICKY,
        email: "probe@example.com",
        subject: "probe-subject",
      };
      const routed: string[] = [];
      for (const template of paths) {
        if (!template.startsWith("/api/v1/") || template.endsWith("/events")) continue;
        const path = template.replace(/\{(\w+)\}/g, (_, name: string) => sample[name] ?? name);
        for (const method of METHODS) {
          const response = await call(method, path, { user: null });
          const body = (await response.json()) as { error?: string };
          if (response.status === 404 && body.error === "not-found") continue;
          routed.push(`${method} ${template}`);
          expect(spec.get(template), `${method} ${template}`).toContain(method);
        }
      }
      for (const route of CANVAS_API_ROUTES) {
        expect(routed).toContain(`${route.method} ${route.path}`);
      }
    });

    it("AC-3: every route in the route table and the spec appears in openapi.yaml and in docs/agent-api.md", () => {
      const served = specRoutes(SPEC_PATH);
      const doc = readFileSync(AGENT_API_DOC_PATH, "utf8");
      const expected = new Set(CANVAS_API_ROUTES.map((route) => `${route.method} ${route.path}`));
      for (const [path, methods] of specRoutes()) {
        if (!path.startsWith("/api/v1/")) continue;
        for (const method of methods) expected.add(`${method} ${path}`);
      }
      expect(expected.size).toBeGreaterThan(CANVAS_API_ROUTES.length);
      for (const route of expected) {
        const [method = "", path = ""] = route.split(" ");
        expect(served.get(path), `${route} in openapi.yaml`).toContain(method);
        expect(doc, `${route} in docs/agent-api.md`).toContain(route);
      }
    });
  });
});

describe("req-002-rest-canvas-actions: the write origin carries the actor (U5)", () => {
  it("AC-1: a REST write runs in a transaction whose origin context names the agent token", async () => {
    const accessStore = createMemoryAccessStore({ log: () => {} });
    await accessStore.resolveRole("origin-canvas", {
      subject: owner.sub,
      emailVerified: false,
    });
    const live = new Y.Doc();
    const origins: unknown[] = [];
    live.on("afterTransaction", (tr: Y.Transaction) => origins.push(tr.origin));
    const contexts: RestContext[] = [];
    const checked: Uint8Array[] = [];
    const handler = createCanvasApiHandler({
      callLimiter: createCallLimiter(),
      accessStore,
      resolveCaller: async () => ({
        kind: "agent",
        subject: "agent:token-1",
        tokenId: "token-1",
        name: "Summariser",
        role: "editor",
        expiresAt: Date.now() + 60_000,
      }),
      allowedOrigins: [],
      isAllowedOrigin: () => true,
      updateCheck: {
        checkUpdate: (_name, update) => {
          checked.push(update);
          return null;
        },
      },
      openDirectConnection: async (_name, context) => {
        contexts.push(context);
        return {
          document: live,
          transact: async (change) => live.transact(() => change(live), { source: "local", context }),
          disconnect: async () => {},
        };
      },
      log: () => {},
    });
    const http = createServer((request, response) => {
      void handler(request, response);
    });
    await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
    try {
      const { port } = http.address() as AddressInfo;
      const response = await fetch(`http://127.0.0.1:${port}${stickiesPath("origin-canvas")}`, {
        method: "POST",
        headers: { Authorization: "Bearer esa_x", "Content-Type": "application/json" },
        body: JSON.stringify({ text: "From an agent", x: 0, y: 0 }),
      });
      expect(response.status).toBe(201);
    } finally {
      await new Promise((resolve) => http.close(resolve));
    }
    const actor = { kind: "agent", id: "token-1" };
    expect(contexts).toEqual([
      { source: "rest", kind: "agent", subject: "agent:token-1", name: "Summariser", role: "editor", actor },
    ]);
    expect(checked).toHaveLength(1);
    expect(origins).toEqual([{ source: "local", context: expect.objectContaining({ actor }) }]);
    expect(listStickies(live).map((s) => s.text)).toEqual(["From an agent"]);
  });
});

describeWithDatabase("req-002-rest-canvas-actions: REST writes reach storage (U5)", () => {
  const url = testDatabaseUrl as string;
  let server: SyncServer | undefined;
  let keys: TestKeys;
  const h = harness(
    () => server as SyncServer,
    () => keys,
  );

  async function start(): Promise<void> {
    server = await createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
    });
  }

  async function storedTexts(canvasId: string): Promise<string[]> {
    const pool = new pg.Pool({ connectionString: url });
    try {
      const result = await pool.query<{ state: Buffer }>(
        "select state from canvas_documents where canvas_id = $1",
        [canvasId],
      );
      const row = result.rows[0];
      if (!row) return [];
      const doc = new Y.Doc();
      doc.getMap("stickies");
      Y.applyUpdate(doc, new Uint8Array(row.state));
      return listStickies(doc).map((s) => s.text);
    } finally {
      await pool.end();
    }
  }

  beforeEach(async () => {
    await resetDatabase(url);
    keys ??= await createTestKeys();
    await start();
  });

  afterEach(async () => {
    h.destroyProviders();
    await server?.stop();
    server = undefined;
  });

  it("AC-1: a REST write with no client connected reaches canvas_documents and survives a restart", async () => {
    const canvasId = "stored-canvas";
    const provider = await h.claim(canvasId);
    const { token } = await h.issue(canvasId, "editor");
    provider.destroy();

    const created = await h.call("POST", stickiesPath(canvasId), {
      token,
      body: { text: "Stored by REST", x: 3, y: 4 },
    });
    expect(created.status).toBe(201);

    const deadline = Date.now() + 5000;
    let texts: string[] = [];
    while (Date.now() < deadline) {
      texts = await storedTexts(canvasId);
      if (texts.includes("Stored by REST")) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(texts).toEqual(["Stored by REST"]);

    await server?.stop();
    await start();
    const listed = (await (await h.call("GET", stickiesPath(canvasId), { token })).json()) as Sticky[];
    expect(listed.map((s) => s.text)).toEqual(["Stored by REST"]);
  });
});
