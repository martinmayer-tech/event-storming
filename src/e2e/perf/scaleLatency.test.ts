import net from "node:net";
import { addSticky } from "@event-storming/board-model";
import { createSyncServer } from "@event-storming/sync-server";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "@event-storming/sync-server/testing";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { startDelayProxy } from "./delayProxy";
import {
  assertListed,
  HOP_DELAY_MS,
  measureScaleLatency,
  renderScaleMarkdown,
  SCALE_P95_LIMIT_MS,
  scaleGate,
  whenAllSee,
  type ScaleLatencyResult,
} from "./scaleLatency";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

/** A TCP echo server on a free port. */
function startEcho(): Promise<{ port: number; close: () => Promise<void> }> {
  const sockets = new Set<net.Socket>();
  const server = net.createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    socket.on("error", () => {});
    socket.pipe(socket);
  });
  return new Promise((resolve) =>
    server.listen(0, "127.0.0.1", () =>
      resolve({
        port: (server.address() as net.AddressInfo).port,
        close: () =>
          new Promise<void>((done) => {
            for (const socket of sockets) socket.destroy();
            server.close(() => done());
          }),
      }),
    ),
  );
}

function connect(port: number): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, "127.0.0.1", () => resolve(socket));
    socket.setNoDelay(true);
    socket.once("error", reject);
  });
}

function readBytes(socket: net.Socket, count: number): Promise<Buffer> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let length = 0;
    const onData = (chunk: Buffer) => {
      chunks.push(chunk);
      length += chunk.length;
      if (length >= count) {
        socket.off("data", onData);
        resolve(Buffer.concat(chunks));
      }
    };
    socket.on("data", onData);
  });
}

const fakeResult = (turnP95: number, burstP95: number): ScaleLatencyResult => ({
  clients: 20,
  hopDelayMs: HOP_DELAY_MS,
  modes: [
    { mode: "turn", samples: 400, p50Ms: 105, p95Ms: turnP95, maxMs: turnP95 + 5 },
    { mode: "burst", samples: 400, p50Ms: 110, p95Ms: burstP95, maxMs: burstP95 + 5 },
  ],
});

describe("REQ-003 delay proxy", () => {
  let echo: Awaited<ReturnType<typeof startEcho>>;

  beforeAll(async () => {
    echo = await startEcho();
  });

  afterAll(async () => {
    await echo.close();
  });

  it("adds 50 ms on each hop in each direction", async () => {
    const proxy = await startDelayProxy({ targetPort: echo.port, delayMs: 50 });
    try {
      const socket = await connect(proxy.port);
      const reply = readBytes(socket, 4);
      const sentAt = performance.now();
      socket.write("ping");
      expect((await reply).toString()).toBe("ping");
      const roundTrip = performance.now() - sentAt;
      // Out and back crosses two hops.
      expect(roundTrip).toBeGreaterThanOrEqual(2 * 50 - 2);
      expect(roundTrip).toBeLessThan(2 * 50 + 80);
      socket.destroy();
    } finally {
      await proxy.close();
    }
  });

  it("keeps the order of chunks on each socket", async () => {
    const proxy = await startDelayProxy({ targetPort: echo.port, delayMs: 20 });
    try {
      const socket = await connect(proxy.port);
      const expected = Array.from({ length: 200 }, (_, i) => `${String(i).padStart(4, "0")};`).join("");
      const reply = readBytes(socket, expected.length);
      for (let i = 0; i < 200; i++) {
        socket.write(`${String(i).padStart(4, "0")};`);
        if (i % 20 === 0) await new Promise((r) => setTimeout(r, 1));
      }
      expect((await reply).toString()).toBe(expected);
      socket.destroy();
    } finally {
      await proxy.close();
    }
  });

  it("closes the client socket after the target closes, and close() resolves", async () => {
    const proxy = await startDelayProxy({ targetPort: echo.port, delayMs: 10 });
    const socket = await connect(proxy.port);
    const closed = new Promise<void>((resolve) => socket.on("close", () => resolve()));
    socket.on("error", () => {});
    await echo.close();
    echo = await startEcho();
    await closed;
    await expect.poll(() => proxy.openPairs(), { timeout: 500, interval: 10 }).toBe(0);
    await proxy.close();
  });
});

describe("REQ-003 sample oracle and gate", () => {
  it("a sample ends only when all other clients see the sticky", async () => {
    const sender = new Y.Doc();
    const early = new Y.Doc();
    const late = new Y.Doc();
    const sticky = addSticky(sender, { kind: "domain-event", text: "oracle", x: 0, y: 0 });
    const update = Y.encodeStateAsUpdate(sender);
    const startedAt = performance.now();
    const seen = whenAllSee([early, late], sticky.id, 2000);
    Y.applyUpdate(early, update);
    setTimeout(() => Y.applyUpdate(late, update), 80);
    const doneAt = await seen;
    expect(doneAt - startedAt).toBeGreaterThanOrEqual(78);
  });

  it("the round check confirms each sampled sticky through listStickies", () => {
    const sender = new Y.Doc();
    const sticky = addSticky(sender, { kind: "domain-event", text: "listed", x: 0, y: 0 });
    const copy = new Y.Doc();
    Y.applyUpdate(copy, Y.encodeStateAsUpdate(sender));
    expect(() => assertListed([sender, copy], [sticky.id])).not.toThrow();
    expect(() => assertListed([sender, new Y.Doc()], [sticky.id])).toThrow(/listStickies misses 1/);
  });

  it("a sample times out when one client never sees the sticky", async () => {
    const sender = new Y.Doc();
    const sticky = addSticky(sender, { kind: "domain-event", text: "lost", x: 0, y: 0 });
    const seen = new Y.Doc();
    Y.applyUpdate(seen, Y.encodeStateAsUpdate(sender));
    await expect(whenAllSee([seen, new Y.Doc()], sticky.id, 50)).rejects.toThrow(/Timed out/);
  });

  it("AC-3: the gate fails when p95 reaches 200 ms in either mode", () => {
    expect(SCALE_P95_LIMIT_MS).toBe(200);
    expect(scaleGate(fakeResult(199.9, 199.9)).pass).toBe(true);
    const turnFail = scaleGate(fakeResult(200, 150));
    expect(turnFail.pass).toBe(false);
    expect(turnFail.results.map((r) => r.pass)).toEqual([false, true]);
    expect(scaleGate(fakeResult(150, 200)).pass).toBe(false);
  });

  it("AC-3: the report names the mode, p95, and the sample count", () => {
    const markdown = renderScaleMarkdown(scaleGate(fakeResult(200, 150)));
    expect(markdown).toContain("scaleLatencyP95Ms");
    expect(markdown).toMatch(/\| turn \| 400 \| 105\.0 \| 200\.0 \| 205\.0 \| fail \|/);
    expect(markdown).toMatch(/\| burst \| 400 \| 110\.0 \| 150\.0 \| 155\.0 \| pass \|/);
    expect(markdown).toContain("Result: FAIL");
  });
});

describe("REQ-003 20-client latency through the delay proxy", () => {
  let server: SyncServer;
  let keys: TestKeys;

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

  it("AC-1, AC-2: p95 stays below 200 ms in turn and burst mode", { timeout: 180000 }, async () => {
    const result = await measureScaleLatency({
      url: server.url,
      canvasId: "scale-latency-test",
      token: () => keys.sign({ sub: "alice" }, { expiresIn: 3600 }),
    });
    const gate = scaleGate(result);
    console.log(renderScaleMarkdown(gate));
    expect(result.clients).toBe(20);
    expect(result.hopDelayMs).toBe(50);
    expect(result.modes.map((m) => m.mode)).toEqual(["turn", "burst"]);
    for (const mode of result.modes) {
      expect(mode.samples).toBeGreaterThanOrEqual(200);
      // Two 50 ms hops set the floor.
      expect(mode.p50Ms).toBeGreaterThanOrEqual(100 - 2);
      expect(mode.p95Ms, `${mode.mode} p95`).toBeLessThan(SCALE_P95_LIMIT_MS);
    }
    expect(gate.pass, gate.verdict).toBe(true);
  });
});
