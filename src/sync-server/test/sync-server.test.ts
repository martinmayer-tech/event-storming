// REGRESSION-CANDIDATE: covers canvas convergence, canvas id refusal and health check, tagged for human review
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer, isValidCanvasId } from "../src/index";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

async function waitFor(
  condition: () => boolean,
  timeoutMs = 2000,
  intervalMs = 25,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return condition();
}

function waitForSynced(provider: HocuspocusProvider, timeoutMs = 2000): Promise<void> {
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

describe("req-002-sync-server", () => {
  let server: SyncServer;
  const logEvents: LogEvent[] = [];
  const providers: HocuspocusProvider[] = [];

  function connect(canvasId: string): HocuspocusProvider {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId });
    providers.push(provider);
    return provider;
  }

  beforeAll(async () => {
    server = await createSyncServer({
      port: 0,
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
});
