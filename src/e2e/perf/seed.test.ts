import { HocuspocusProvider } from "@hocuspocus/provider";
import { listStickies, STICKY_KINDS } from "@event-storming/board-model";
import { createSyncServer } from "@event-storming/sync-server";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "@event-storming/sync-server/testing";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { SEED_KINDS, seedCanvas } from "./seed";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

describe("REQ-004 seed script", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const token = () => keys.sign({ sub: "alice" });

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

  it("AC-1: writes 2,000 stickies with 250 of each kind", async () => {
    // The server keeps no storage, so a second client holds the canvas open while the seeder leaves.
    const reader = new HocuspocusProvider({ url: server.url, name: "perf-seed-test", token });
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("reader did not sync")), 10000);
        const done = () => {
          clearTimeout(timer);
          resolve();
        };
        if (reader.isSynced) done();
        else reader.on("synced", done);
      });
      const started = performance.now();
      await seedCanvas({
        url: server.url,
        canvasId: "perf-seed-test",
        count: 2000,
        columns: 50,
        token,
      });
      console.log(`seed time ms: ${Math.round(performance.now() - started)}`);
      await vi.waitFor(() => expect(listStickies(reader.document)).toHaveLength(2000), 10000);
      const stickies = listStickies(reader.document);
      expect(stickies).toHaveLength(2000);
      // The seed keeps the first eight kinds, so the paired perf numbers stay comparable (ADR-0188).
      expect(SEED_KINDS).toEqual(STICKY_KINDS.slice(0, 8));
      for (const kind of SEED_KINDS) {
        expect(stickies.filter((s) => s.kind === kind)).toHaveLength(250);
      }
      const xs = new Set(stickies.map((s) => s.x));
      expect(xs.size).toBe(50);
      expect(Math.min(...stickies.map((s) => s.x))).toBe(40);
      expect(Math.min(...stickies.map((s) => s.y))).toBe(40);
    } finally {
      reader.destroy();
    }
  });

  it("AC-1: rejects invalid options with a RangeError", async () => {
    const base = { url: server.url, canvasId: "perf-seed-test", count: 10, columns: 5 };
    await expect(seedCanvas({ ...base, count: 0 })).rejects.toThrow(RangeError);
    await expect(seedCanvas({ ...base, count: 10001 })).rejects.toThrow(/count/);
    await expect(seedCanvas({ ...base, count: 1.5 })).rejects.toThrow(RangeError);
    await expect(seedCanvas({ ...base, columns: 0 })).rejects.toThrow(/columns/);
    await expect(seedCanvas({ ...base, columns: 201 })).rejects.toThrow(RangeError);
    await expect(seedCanvas({ ...base, canvasId: "Bad_Id" })).rejects.toThrow(/canvasId/);
    await expect(seedCanvas({ ...base, canvasId: "a".repeat(65) })).rejects.toThrow(RangeError);
  });
});
