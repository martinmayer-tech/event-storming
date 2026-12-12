import { HocuspocusProvider } from "@hocuspocus/provider";
import { importCanvas, listStickies, parseCanvasJson } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import WebSocket from "ws";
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

  it("0000071 REQ-001 AC-1: an offline import of 3,000 stickies syncs on reconnect", async () => {
    const text = "\u20ac".repeat(300);
    const stickies = Array.from({ length: 3000 }, (_, i) => ({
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
        canvasId: "offline-diff",
        exportedAt: new Date(0).toISOString(),
        stickies,
      }),
    );
    const token = () => keys.sign(user);
    const offline = new HocuspocusProvider({ url: server.url, name: "offline-diff", token });
    let receiver: HocuspocusProvider | undefined;
    const closes: number[] = [];
    offline.on("close", ({ event }: { event: { code: number } }) => closes.push(event.code));
    try {
      await waitFor(() => offline.isSynced, "the first sync");
      offline.disconnect();
      // connect() does nothing until the first socket has closed.
      await waitFor(() => closes.length > 0, "the socket to close");
      expect(importCanvas(offline.document, data).added).toBe(3000);
      await offline.connect();
      await waitFor(() => offline.isSynced && offline.unsyncedChanges === 0, "the offline diff to sync");
      expect(closes).not.toContain(1009);
      receiver = new HocuspocusProvider({ url: server.url, name: "offline-diff", token });
      await waitFor(() => listStickies(receiver!.document).length === 3000, "3,000 stickies on a second client");
    } finally {
      offline.destroy();
      receiver?.destroy();
    }
  }, 30000);

  it("0000071 REQ-001 AC-2: a frame of 16 MiB plus one byte closes with 1009", async () => {
    const socket = new WebSocket(server.url);
    await new Promise<void>((resolve, reject) => {
      socket.once("open", () => resolve());
      socket.once("error", reject);
    });
    const closed = new Promise<number>((resolve) => socket.once("close", (code) => resolve(code)));
    socket.send(Buffer.alloc(16 * 1024 * 1024 + 1));
    expect(await closed).toBe(1009);
  }, 30000);
});
