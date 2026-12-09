import { HocuspocusProvider } from "@hocuspocus/provider";
import { importCanvas, listStickies, parseCanvasJson } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer, type SyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

function waitFor(check: () => boolean, what: string, timeoutMs = 20000): Promise<void> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
      if (check()) resolve();
      else if (Date.now() > deadline) reject(new Error(`Timed out waiting for ${what}`));
      else setTimeout(tick, 25);
    };
    tick();
  });
}

describe("req-004 import of a large file through the sync server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const user = { sub: "import-user" };

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      logger: () => {},
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
    });
  });

  afterAll(async () => {
    await server.stop();
  });

  it("delivers 10,000 imported stickies to a second client", async () => {
    const text = "€".repeat(300);
    const stickies = Array.from({ length: 10000 }, (_, i) => ({
      id: `00000000-0000-4000-8000-${i.toString(16).padStart(12, "0")}`,
      kind: "domain-event",
      text,
      x: i,
      y: i,
      createdAt: i,
    }));
    const data = parseCanvasJson(
      JSON.stringify({
        format: "eventstorming-canvas",
        version: 1,
        canvasId: "import-sync-test",
        exportedAt: new Date(0).toISOString(),
        stickies,
      }),
    );
    const token = () => keys.sign(user);
    const sender = new HocuspocusProvider({ url: server.url, name: "import-sync-test", token });
    const receiver = new HocuspocusProvider({ url: server.url, name: "import-sync-test", token });
    try {
      await waitFor(() => sender.isSynced && receiver.isSynced, "the initial sync");
      expect(importCanvas(sender.document, data).added).toBe(10000);
      await waitFor(() => listStickies(receiver.document).length === 10000, "10,000 stickies");
      // The receiver can hold every sticky before the server acknowledges the last batches.
      await waitFor(() => sender.unsyncedChanges === 0, "the server to acknowledge every batch");
      expect(sender.unsyncedChanges).toBe(0);
    } finally {
      sender.destroy();
      receiver.destroy();
    }
  }, 30000);
});
