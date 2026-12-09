import { createSyncServer } from "@event-storming/sync-server";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "@event-storming/sync-server/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { measureSyncLatency } from "./syncLatency";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

describe("REQ-001 Node sync latency", () => {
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

  it("AC-1: returns one finite latency per sample between two Node clients", async () => {
    const latencies = await measureSyncLatency({ url: server.url, canvasId: "sync-latency-test", samples: 12, token });
    expect(latencies).toHaveLength(12);
    for (const value of latencies) {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThan(0);
      expect(value).toBeLessThan(1000);
    }
  });

  it("rejects a sample count that is not a whole number from 1 to 1,000", async () => {
    for (const samples of [0, 1.5, 1001, Number.NaN]) {
      await expect(measureSyncLatency({ url: server.url, canvasId: "sync-latency-bad", samples })).rejects.toThrow(
        RangeError,
      );
    }
  });

  it("rejects a canvas id outside the allowed pattern", async () => {
    await expect(measureSyncLatency({ url: server.url, canvasId: "Bad Id", samples: 1 })).rejects.toThrow(RangeError);
  });
});
