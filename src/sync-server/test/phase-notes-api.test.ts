import { performance } from "node:perf_hooks";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { MAX_STICKY_NOTE_LENGTH, listStickies, phaseOf, setPhase, type Sticky } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

/**
 * 0000010 REQ-004: the phase routes, the kind filter, and notes in the sticky routes.
 * Also REQ-001 AC-2 (phase latency) and REQ-003 AC-3 (canvas file version 2) on the server side.
 */

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

/** Sorts stickies by text, so a check never depends on the order within one millisecond (ADR-0160). */
function byText(stickies: unknown): Sticky[] {
  return [...(stickies as Sticky[])].sort((a, b) => a.text.localeCompare(b.text));
}
type LogEvent = Record<string, unknown>;

const owner: TestUser = { sub: "phase-owner", email: "phase-owner@example.com", emailVerified: true };
const stranger: TestUser = { sub: "phase-stranger", email: "phase-stranger@example.com", emailVerified: true };
const KAFKA = "Runs on Kafka";

async function waitFor(condition: () => boolean, timeoutMs = WAIT_LIMIT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  return condition();
}

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
}

interface CallOptions {
  /** An OIDC user to sign a token for. Null sends no token. Defaults to the owner. */
  user?: TestUser | null;
  token?: string;
  body?: unknown;
  rawBody?: string;
}

describe("0000010 req-004-phase-notes-api: phase routes, kind filter, and notes (U2)", () => {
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

  const phasePath = (canvasId: string) => `/api/v1/canvases/${canvasId}/phase`;
  const stickiesPath = (canvasId: string) => `/api/v1/canvases/${canvasId}/stickies`;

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
    vi.restoreAllMocks();
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  describe("AC-1: an agent reads and sets the phase", () => {
    it("AC-1: an editor agent reads big-picture, sets process-modelling, a browser sees it, and a viewer gets read-only", async () => {
      const canvasId = fresh("phase");
      const browser = await open(canvasId);
      const editorToken = await issue(canvasId, "editor");
      const viewerToken = await issue(canvasId, "viewer");

      const initial = await call("GET", phasePath(canvasId), { token: editorToken });
      expect(initial.status).toBe(200);
      expect(await initial.json()).toEqual({ phase: "big-picture" });
      // A read writes no canvas root (NFR-002).
      expect(browser.document.share.has("canvas")).toBe(false);

      const set = await call("PUT", phasePath(canvasId), {
        token: editorToken,
        body: { phase: "process-modelling" },
      });
      expect(set.status).toBe(200);
      expect(set.headers.get("content-type")).toContain("application/json");
      expect(await set.json()).toEqual({ phase: "process-modelling" });
      expect(await waitFor(() => phaseOf(browser.document) === "process-modelling")).toBe(true);

      await expectError(
        await call("PUT", phasePath(canvasId), { token: viewerToken, body: { phase: "software-design" } }),
        403,
        "read-only",
      );
      const afterViewer = await call("GET", phasePath(canvasId), { token: viewerToken });
      expect(await afterViewer.json()).toEqual({ phase: "process-modelling" });
      expect(phaseOf(browser.document)).toBe("process-modelling");

      // A human OIDC token works on both routes.
      const human = await call("PUT", phasePath(canvasId), { body: { phase: "software-design" } });
      expect(await human.json()).toEqual({ phase: "software-design" });
      expect(await (await call("GET", phasePath(canvasId))).json()).toEqual({ phase: "software-design" });
      expect(await waitFor(() => phaseOf(browser.document) === "software-design")).toBe(true);
    });

    it("AC-1: the phase routes give the same 401, 403, and 404 answers as GET /stickies", async () => {
      const canvasId = fresh("phase-access");
      await open(canvasId);
      for (const method of ["GET", "PUT"]) {
        const body = method === "PUT" ? { phase: "software-design" } : undefined;
        await expectError(await call(method, phasePath(canvasId), { user: null, body }), 401, "invalid-token");
        await expectError(await call(method, phasePath(canvasId), { user: stranger, body }), 403, "forbidden");
        await expectError(await call(method, phasePath("no-such-canvas"), { body }), 404, "canvas-not-found");
        await expectError(await call(method, "/api/v1/canvases/BAD_ID/phase", { body }), 400, "invalid-body");
      }
    });

    it("AC-3: PUT bodies with an unknown phase, no phase, an extra field, or bad JSON get invalid-body", async () => {
      const canvasId = fresh("phase-body");
      const browser = await open(canvasId);
      const token = await issue(canvasId, "editor");
      const bad: CallOptions[] = [
        { body: { phase: "storming" } },
        { body: {} },
        { body: { phase: "big-picture", x: 1 } },
        { body: [] },
        { body: "big-picture" },
        { rawBody: "{" },
      ];
      for (const options of bad) {
        await expectError(await call("PUT", phasePath(canvasId), { token, ...options }), 400, "invalid-body");
      }
      expect(await (await call("GET", phasePath(canvasId), { token })).json()).toEqual({ phase: "big-picture" });
      expect(browser.document.share.has("canvas")).toBe(false);
      // The log names the route and the code, never the body.
      const rejected = logs.filter((e) => e.event === "rejected" && e.canvasId === canvasId);
      expect(rejected).toHaveLength(bad.length);
      expect(rejected.every((e) => e.route === "setPhase" && e.reason === "invalid-body")).toBe(true);
      expect(JSON.stringify(rejected)).not.toContain("storming");
    });

    it("REQ-001 AC-2: a phase change reaches another browser with p95 below 200 ms over 50 changes", async () => {
      const canvasId = fresh("phase-latency");
      const writer = await open(canvasId);
      const reader = await open(canvasId);
      const phases = ["process-modelling", "software-design"] as const;
      const samples: number[] = [];
      for (let i = 0; i < 50; i++) {
        const phase = phases[i % 2] ?? "big-picture";
        const start = performance.now();
        setPhase(writer.document, phase);
        expect(await waitFor(() => phaseOf(reader.document) === phase)).toBe(true);
        samples.push(performance.now() - start);
      }
      const p95 = percentile(samples, 95);
      console.info(`0000010 REQ-001 AC-2 phase latency: p95 ${p95.toFixed(1)} ms, n ${samples.length}`);
      expect(p95).toBeLessThan(200);
    });
  });

  describe("AC-2: the kind filter lists hotspots", () => {
    it("AC-2: kind=hotspot lists only hotspots, and a bad or repeated kind gets invalid-query", async () => {
      // Every sticky shares one createdAt, so the order within it is the random id order (0000143, ADR-0160).
      vi.spyOn(Date, "now").mockReturnValue(Date.now());
      const canvasId = fresh("kind");
      await open(canvasId);
      const token = await issue(canvasId, "editor");
      for (const [i, text] of ["Order placed", "Order shipped"].entries()) {
        const response = await call("POST", stickiesPath(canvasId), {
          token,
          body: { text, kind: "domain-event", x: i, y: 0 },
        });
        expect(response.status).toBe(201);
      }
      const empty = await call("GET", `${stickiesPath(canvasId)}?kind=hotspot`, { token });
      expect(empty.status).toBe(200);
      expect(await empty.json()).toEqual([]);

      const hotspots: Sticky[] = [];
      for (const [i, text] of ["Slow refunds", "Who owns stock?"].entries()) {
        const response = await call("POST", stickiesPath(canvasId), {
          token,
          body: { text, kind: "hotspot", x: i, y: 100 },
        });
        hotspots.push((await response.json()) as Sticky);
      }
      const listed = await call("GET", `${stickiesPath(canvasId)}?kind=hotspot`, { token });
      expect(byText(await listed.json())).toEqual(byText(hotspots));
      const all = (await (await call("GET", stickiesPath(canvasId), { token })).json()) as Sticky[];
      expect(all).toHaveLength(4);
      const events = (await (await call("GET", `${stickiesPath(canvasId)}?kind=domain-event`, { token })).json()) as Sticky[];
      expect(byText(events).map((s) => s.text)).toEqual(["Order placed", "Order shipped"]);

      for (const query of ["kind=storm", "kind=", "kind=hotspot&kind=actor"]) {
        await expectError(await call("GET", `${stickiesPath(canvasId)}?${query}`, { token }), 400, "invalid-query");
      }
    });
  });

  describe("AC-3: notes travel through the sticky routes", () => {
    it("AC-3: a POST note shows in the answer, a PATCH of an empty note clears it, and bad notes get invalid-sticky", async () => {
      const canvasId = fresh("note");
      const browser = await open(canvasId);
      const token = await issue(canvasId, "editor");

      const created = await call("POST", stickiesPath(canvasId), {
        token,
        body: { text: "Order placed", note: KAFKA, x: 0, y: 0 },
      });
      expect(created.status).toBe(201);
      const sticky = (await created.json()) as Sticky;
      expect(sticky.note).toBe(KAFKA);
      expect(await waitFor(() => listStickies(browser.document)[0]?.note === KAFKA)).toBe(true);
      const read = (await (await call("GET", `${stickiesPath(canvasId)}/${sticky.id}`, { token })).json()) as Sticky;
      expect(read.note).toBe(KAFKA);

      const patched = await call("PATCH", `${stickiesPath(canvasId)}/${sticky.id}`, { token, body: { note: "" } });
      expect(patched.status).toBe(200);
      expect(await patched.json()).not.toHaveProperty("note");
      const later = (await (await call("GET", stickiesPath(canvasId), { token })).json()) as Sticky[];
      expect(later).toHaveLength(1);
      expect(later[0]).not.toHaveProperty("note");
      expect(await waitFor(() => listStickies(browser.document)[0]?.note === undefined)).toBe(true);

      const tooLong = "n".repeat(MAX_STICKY_NOTE_LENGTH + 1);
      await expectError(
        await call("POST", stickiesPath(canvasId), { token, body: { text: "x", note: tooLong, x: 0, y: 0 } }),
        400,
        "invalid-sticky",
      );
      await expectError(
        await call("PATCH", `${stickiesPath(canvasId)}/${sticky.id}`, { token, body: { note: tooLong } }),
        400,
        "invalid-sticky",
      );
      await expectError(
        await call("PATCH", `${stickiesPath(canvasId)}/${sticky.id}`, { token, body: { note: 7 } }),
        400,
        "invalid-sticky",
      );
      // A sticky without a note answers with no note field at all.
      const plain = (await (
        await call("POST", stickiesPath(canvasId), { token, body: { text: "plain", x: 1, y: 1 } })
      ).json()) as Sticky;
      expect(plain).not.toHaveProperty("note");
      expect(JSON.stringify(logs)).not.toContain("nnnnnnnnnn");
    });

    it("REQ-003 AC-3: export writes version 2 with the phase and notes, and import restores both", async () => {
      // Both stickies share one createdAt (0000143, ADR-0160).
      vi.spyOn(Date, "now").mockReturnValue(Date.now());
      const source = fresh("file-source");
      await open(source);
      const sourceToken = await issue(source, "editor");
      await call("PUT", phasePath(source), { token: sourceToken, body: { phase: "process-modelling" } });
      await call("POST", stickiesPath(source), {
        token: sourceToken,
        body: { text: "Order placed", note: KAFKA, x: 0, y: 0 },
      });
      await call("POST", stickiesPath(source), { token: sourceToken, body: { text: "Pay", kind: "command", x: 1, y: 0 } });

      const file = (await (await call("GET", `/api/v1/canvases/${source}/export`, { token: sourceToken })).json()) as {
        version: number;
        phase?: string;
        stickies: Sticky[];
      };
      expect(file.version).toBe(2);
      expect(file.phase).toBe("process-modelling");
      expect(byText(file.stickies).map((s) => s.note)).toEqual([KAFKA, undefined]);

      const target = fresh("file-target");
      const browser = await open(target);
      const token = await issue(target, "editor");
      const imported = await call("POST", `/api/v1/canvases/${target}/import`, { token, body: file });
      expect(await imported.json()).toEqual({ imported: 2, skipped: 0 });
      expect(await (await call("GET", phasePath(target), { token })).json()).toEqual({ phase: "process-modelling" });
      expect(await (await call("GET", stickiesPath(target), { token })).json()).toEqual(file.stickies);
      expect(await waitFor(() => phaseOf(browser.document) === "process-modelling")).toBe(true);

      // A version 1 file holds no phase and no notes, and leaves the phase at big-picture.
      const old = fresh("file-v1");
      await open(old);
      const oldToken = await issue(old, "editor");
      const v1 = {
        ...file,
        version: 1,
        phase: undefined,
        stickies: file.stickies.map((s) => ({ id: s.id, kind: s.kind, text: s.text, x: s.x, y: s.y, createdAt: s.createdAt })),
      };
      expect(await (await call("POST", `/api/v1/canvases/${old}/import`, { token: oldToken, body: v1 })).json()).toEqual({
        imported: 2,
        skipped: 0,
      });
      expect(await (await call("GET", phasePath(old), { token: oldToken })).json()).toEqual({ phase: "big-picture" });

      await expectError(
        await call("POST", `/api/v1/canvases/${old}/import`, { token: oldToken, body: { ...file, version: 3 } }),
        400,
        "invalid-canvas-file",
      );
    });
  });
});
