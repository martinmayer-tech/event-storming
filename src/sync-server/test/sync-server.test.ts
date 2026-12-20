// REGRESSION-CANDIDATE: covers canvas convergence, canvas id refusal and health check, tagged for human review
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies, phaseOf, setPhase } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer, isAllowedOrigin, isValidCanvasId } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

async function waitFor(
  condition: () => boolean,
  timeoutMs = WAIT_LIMIT_MS,
  intervalMs = 25,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return condition();
}

function waitForSynced(provider: HocuspocusProvider, timeoutMs = WAIT_LIMIT_MS): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) {
      resolve();
      return;
    }
    const timer = setTimeout(
      () => reject(new Error(`provider "${provider.configuration.name}" did not sync`)),
      timeoutMs,
    );
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** A WebSocket class that sends the given Origin header, as a browser would. */
function webSocketWithOrigin(origin: string): typeof WebSocket {
  return class extends WebSocket {
    constructor(url: string | URL, init?: string | string[] | WebSocketInit) {
      const protocols = typeof init === "string" || Array.isArray(init) ? init : init?.protocols;
      super(url, { protocols, headers: { Origin: origin } });
    }
  };
}

interface ConnectOptions {
  token?: string | (() => Promise<string>) | null;
  origin?: string;
}

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true };
const viewer: TestUser = { sub: "viewer-sub", email: "viewer@example.com", emailVerified: true };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };

describe("req-002-sync-server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logEvents: LogEvent[] = [];
  const providers: HocuspocusProvider[] = [];
  let canvasCounter = 0;

  /** A fresh canvas id per test keeps claims from leaking between tests. */
  function freshCanvas(prefix: string): string {
    canvasCounter += 1;
    return `${prefix}-${canvasCounter}`;
  }

  function connect(canvasId: string, options: ConnectOptions = {}): HocuspocusProvider {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: options.token === undefined ? () => keys.sign(owner) : options.token,
      ...(options.origin ? { WebSocketPolyfill: webSocketWithOrigin(options.origin) } : {}),
    });
    providers.push(provider);
    return provider;
  }

  function refusalReason(provider: HocuspocusProvider, timeoutMs = WAIT_LIMIT_MS): Promise<string> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("no refusal")), timeoutMs);
      provider.on("authenticationFailed", ({ reason }: { reason: string }) => {
        clearTimeout(timer);
        resolve(reason);
      });
    });
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => {
        logEvents.push(event);
      },
    });
  });

  afterEach(() => {
    while (providers.length > 0) {
      providers.pop()?.destroy();
    }
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("listens on the requested free port and reports its ws url", () => {
    expect(server.port).toBeGreaterThan(0);
    expect(server.url).toBe(`ws://127.0.0.1:${server.port}`);
  });

  it("AC-1: provider B on canvas 'demo' lists the sticky provider A adds", async () => {
    const providerA = connect("demo");
    const providerB = connect("demo");
    await Promise.all([waitForSynced(providerA), waitForSynced(providerB)]);

    const added = addSticky(providerA.document, { text: "Order placed", x: 10, y: 20 });

    const converged = await waitFor(() =>
      listStickies(providerB.document).some((sticky) => sticky.id === added.id),
    );
    expect(converged).toBe(true);
    expect(listStickies(providerB.document)).toEqual([added]);
  });

  it("AC-2: the server refuses canvas 'Bad Id!' and the provider gets no document", async () => {
    let synced = false;
    const provider = connect("Bad Id!");
    provider.on("synced", () => {
      synced = true;
    });

    const rejected = await waitFor(() =>
      logEvents.some((event) => event.event === "rejected"),
    );
    expect(rejected).toBe(true);

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(synced).toBe(false);
    expect(provider.isSynced).toBe(false);
    expect(listStickies(provider.document)).toEqual([]);
  });

  it("AC-2: isValidCanvasId accepts ids matching ^[a-z0-9-]{1,64}$ only", () => {
    expect(isValidCanvasId("demo")).toBe(true);
    expect(isValidCanvasId("a".repeat(64))).toBe(true);
    expect(isValidCanvasId("")).toBe(false);
    expect(isValidCanvasId("a".repeat(65))).toBe(false);
    expect(isValidCanvasId("Bad Id!")).toBe(false);
    expect(isValidCanvasId("UPPER")).toBe(false);
  });

  it("AC-3: GET /health answers 200 with {\"status\":\"ok\"}", async () => {
    const response = await fetch(`http://127.0.0.1:${server.port}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("0000112 REQ-001 AC-1: another method on /health answers 404 not-found (ADR-0128)", async () => {
    for (const method of ["POST", "PUT", "DELETE", "OPTIONS"]) {
      const response = await fetch(`http://127.0.0.1:${server.port}/health`, {
        method,
        headers: { Origin: TEST_ORIGIN },
      });
      expect(response.status, method).toBe(404);
      expect(response.headers.get("content-type"), method).toBe("application/json");
      expect(await response.json(), method).toEqual({ error: "not-found" });
    }
    const head = await fetch(`http://127.0.0.1:${server.port}/health`, { method: "HEAD" });
    expect(head.status).toBe(404);
    expect(head.headers.get("content-type")).toBe("application/json");
    const query = await fetch(`http://127.0.0.1:${server.port}/health?probe=1`);
    expect(query.status).toBe(200);
  });

  describe("req-002-token-check", () => {
    it("AC-1: a valid token opens the canvas", async () => {
      const provider = connect(freshCanvas("valid"));
      await waitForSynced(provider);
      expect(provider.isSynced).toBe(true);
    });

    it("AC-2: refuses no, malformed, forged, wrong-audience and expired tokens", async () => {
      const before = logEvents.filter((e) => e.reason === "invalid-token").length;
      const canvasId = freshCanvas("bad-token");
      const tokens = [
        "",
        "not.a.jwt",
        await keys.signForged(owner),
        await keys.sign(owner, { audience: "account" }),
        await keys.sign(owner, { expiresIn: -120 }),
      ];
      const reasons = await Promise.all(
        tokens.map((token) => refusalReason(connect(canvasId, { token }))),
      );
      expect(reasons).toEqual(tokens.map(() => "invalid-token"));
      const lines = logEvents.filter((e) => e.event === "rejected" && e.reason === "invalid-token");
      expect(lines.length - before).toBe(tokens.length);
      expect(lines.every((e) => e.canvasId === canvasId)).toBe(true);
      const text = JSON.stringify(logEvents);
      for (const token of tokens.filter(Boolean)) expect(text).not.toContain(token);
    });

    it("AC-2: refuses a token expired by less than 30 s at once, with no token-expired close loop", async () => {
      const canvasId = freshCanvas("stale-token");
      const token = await keys.sign(owner, { expiresIn: -10 });
      const reason = await refusalReason(connect(canvasId, { token }));
      expect(reason).toBe("invalid-token");
      await new Promise((resolve) => setTimeout(resolve, 500));
      const forCanvas = logEvents.filter((e) => e.canvasId === canvasId);
      expect(forCanvas.some((e) => e.event === "rejected" && e.reason === "invalid-token")).toBe(true);
      expect(forCanvas.filter((e) => e.event === "token-expired")).toHaveLength(0);
      expect(forCanvas.some((e) => e.event === "connected")).toBe(false);
    });

    it("AC-3: closes the connection at token expiry and the provider reconnects", { timeout: 10000 }, async () => {
      const canvasId = freshCanvas("expiry");
      let issued = 0;
      const provider = connect(canvasId, {
        token: () => {
          issued += 1;
          return keys.sign(owner, { expiresIn: issued === 1 ? 2 : 300 });
        },
      });
      await waitForSynced(provider);
      const openedAt = Date.now();
      let closedAt = 0;
      provider.on("close", () => {
        if (!closedAt) closedAt = Date.now();
      });

      expect(await waitFor(() => closedAt > 0, 5000)).toBe(true);
      expect(closedAt - openedAt).toBeLessThan(3500);
      expect(logEvents.some((e) => e.event === "token-expired" && e.canvasId === canvasId)).toBe(true);

      expect(await waitFor(() => issued >= 2 && provider.isSynced, 5000)).toBe(true);
    });
  });

  describe("req-003-canvas-owner", () => {
    it("AC-1: of two first openers exactly one owns the canvas, the other gets forbidden", async () => {
      const canvasId = freshCanvas("race");
      const first = connect(canvasId, { token: () => keys.sign(owner) });
      const second = connect(canvasId, { token: () => keys.sign(stranger) });
      const outcomes = await Promise.all(
        [first, second].map(
          (provider) =>
            new Promise<string>((resolve) => {
              provider.on("synced", () => resolve("synced"));
              provider.on("authenticationFailed", ({ reason }: { reason: string }) => resolve(reason));
            }),
        ),
      );
      expect(outcomes.sort()).toEqual(["forbidden", "synced"]);
    });

    it("AC-2: refuses a signed-in non-member with reason forbidden", async () => {
      const canvasId = freshCanvas("owned");
      await waitForSynced(connect(canvasId));
      const reason = await refusalReason(connect(canvasId, { token: () => keys.sign(stranger) }));
      expect(reason).toBe("forbidden");
      expect(
        logEvents.some(
          (e) => e.event === "rejected" && e.reason === "forbidden" && e.canvasId === canvasId,
        ),
      ).toBe(true);
      expect(JSON.stringify(logEvents)).not.toContain("stranger@example.com");
    });
  });

  describe("req-005-viewer-read-only", () => {
    it("AC-1: the server drops a viewer's update and the owner never receives it", async () => {
      const canvasId = freshCanvas("viewer");
      const ownerProvider = connect(canvasId);
      await waitForSynced(ownerProvider);
      await server.accessStore.putInvite(canvasId, viewer.email ?? "", "viewer", owner.sub);
      const viewerProvider = connect(canvasId, { token: () => keys.sign(viewer) });
      await waitForSynced(viewerProvider);
      expect(viewerProvider.authorizedScope).toBe("readonly");
      expect(ownerProvider.authorizedScope).toBe("read-write");

      addSticky(viewerProvider.document, { text: "viewer note", x: 1, y: 1 });
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(listStickies(ownerProvider.document)).toEqual([]);

      const fresh = connect(canvasId);
      await waitForSynced(fresh);
      expect(listStickies(fresh.document)).toEqual([]);
    });

    it("AC-3: a viewer still follows the owner's changes live", async () => {
      const canvasId = freshCanvas("follow");
      const ownerProvider = connect(canvasId);
      await waitForSynced(ownerProvider);
      await server.accessStore.putInvite(canvasId, viewer.email ?? "", "viewer", owner.sub);
      const viewerProvider = connect(canvasId, { token: () => keys.sign(viewer) });
      await waitForSynced(viewerProvider);
      const added = addSticky(ownerProvider.document, { text: "owner note", x: 2, y: 2 });
      expect(
        await waitFor(() => listStickies(viewerProvider.document).some((s) => s.id === added.id)),
      ).toBe(true);
    });
  });

  describe("req-006-origin-allowlist", () => {
    it("AC-1: a listed origin with a valid token connects", async () => {
      const provider = connect(freshCanvas("listed"), { origin: TEST_ORIGIN });
      await waitForSynced(provider);
      expect(provider.isSynced).toBe(true);
    });

    it("AC-2: refuses a foreign origin with reason origin before the token check", async () => {
      const canvasId = freshCanvas("foreign");
      const before = logEvents.length;
      const reason = await refusalReason(connect(canvasId, { origin: "http://evil.example" }));
      expect(reason).toBe("origin");
      const lines = logEvents.slice(before).filter((e) => e.event === "rejected");
      expect(lines).toEqual([expect.objectContaining({ reason: "origin", canvasId })]);
      expect(JSON.stringify(lines)).not.toContain("evil.example");
    });

    it("AC-2: refuses an origin that only matches as a pattern or prefix", async () => {
      for (const origin of [`${TEST_ORIGIN}.evil.example`, "http://localhost:51730", "HTTP://LOCALHOST:5173"]) {
        expect(await refusalReason(connect(freshCanvas("near"), { origin }))).toBe("origin");
      }
    });

    it("refuses an Origin header longer than 2,048 characters", async () => {
      const origin = `http://${"a".repeat(2050)}.example`;
      expect(await refusalReason(connect(freshCanvas("long"), { origin }))).toBe("origin");
    });

    it("AC-3: a client with no Origin header and no token gets invalid-token", async () => {
      expect(await refusalReason(connect(freshCanvas("no-origin"), { token: "" }))).toBe(
        "invalid-token",
      );
    });

    it("isAllowedOrigin passes a missing header and compares exact strings only", () => {
      const allowed = ["http://localhost:5173", "http://127.0.0.1:5173"];
      expect(isAllowedOrigin(null, allowed)).toBe(true);
      expect(isAllowedOrigin("http://127.0.0.1:5173", allowed)).toBe(true);
      expect(isAllowedOrigin("http://localhost:5173/", allowed)).toBe(false);
      expect(isAllowedOrigin("null", allowed)).toBe(false);
      expect(isAllowedOrigin("", allowed)).toBe(false);
    });
  });

  describe("req-004-sharing", () => {
    it("AC-2: closeConnections closes a removed member within 1 s and the reconnect gets forbidden", async () => {
      const canvasId = freshCanvas("removal");
      await waitForSynced(connect(canvasId));
      await server.accessStore.putInvite(canvasId, editor.email ?? "", "editor", owner.sub);
      const member = connect(canvasId, { token: () => keys.sign(editor) });
      await waitForSynced(member);
      const refused = refusalReason(member, 4000);
      let closedAt = 0;
      member.on("close", () => {
        if (!closedAt) closedAt = Date.now();
      });

      expect(await server.accessStore.removeMember(canvasId, editor.sub)).toBe("removed");
      const startedAt = Date.now();
      server.closeConnections(canvasId, editor.sub);

      expect(await waitFor(() => closedAt > 0, 1000)).toBe(true);
      expect(closedAt - startedAt).toBeLessThan(1000);
      expect(await refused).toBe("forbidden");
    });

    it("closeConnections leaves other members and other canvases open", async () => {
      const canvasId = freshCanvas("keep");
      const ownerProvider = connect(canvasId);
      await waitForSynced(ownerProvider);
      let closed = false;
      ownerProvider.on("close", () => {
        closed = true;
      });
      server.closeConnections(canvasId, "someone-else");
      server.closeConnections("other-canvas", owner.sub);
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(closed).toBe(false);
      expect(ownerProvider.isSynced).toBe(true);
    });
  });

  describe("0000087 REQ-001 memory canvas unload (ADR-0103)", () => {
    const canvasLogs = (event: string, canvasId: string) =>
      logEvents.filter((entry) => entry.event === event && entry.canvasId === canvasId);

    it("AC-1: a canvas keeps its stickies and phase after it unloads", async () => {
      const canvasId = freshCanvas("unload");
      const first = connect(canvasId);
      await waitForSynced(first);
      const sticky = addSticky(first.document, { text: "kept", x: 1, y: 2 });
      setPhase(first.document, "software-design");
      first.destroy();
      // The server stores the canvas when the last client leaves, then unloads it.
      expect(await waitFor(() => canvasLogs("canvas-stored", canvasId).length > 0, 5000)).toBe(true);
      await new Promise((resolve) => setTimeout(resolve, 200));

      const second = connect(canvasId);
      await waitForSynced(second);
      expect(canvasLogs("canvas-loaded", canvasId)).toHaveLength(2);
      expect(listStickies(second.document)).toEqual([sticky]);
      expect(phaseOf(second.document)).toBe("software-design");
    });

    it("AC-2: a new canvas loads empty with a 0-byte canvas-loaded log", async () => {
      const canvasId = freshCanvas("fresh");
      const provider = connect(canvasId);
      await waitForSynced(provider);
      expect(listStickies(provider.document)).toEqual([]);
      expect(canvasLogs("canvas-loaded", canvasId)).toEqual([
        { event: "canvas-loaded", canvasId, bytes: 0 },
      ]);
    });
  });
});
