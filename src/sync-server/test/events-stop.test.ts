// 0000130 REQ-001: an event stream admitted while the server stops is refused (ADR-0145).
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import * as Y from "yjs";
import { createEventStreams } from "../src/events.js";

type Streams = ReturnType<typeof createEventStreams>;
type Options = Parameters<typeof createEventStreams>[0];

const servers: http.Server[] = [];
afterEach(() => {
  for (const server of servers.splice(0)) server.close();
});

describe("0000130 REQ-001 events stop with a late upgrade (ADR-0145)", () => {
  it("AC-1: refuses a stream whose auth resolves after stop starts, and stop resolves", async () => {
    let releaseAuth!: () => void;
    const authGate = new Promise<void>((resolve) => (releaseAuth = resolve));
    const options = {
      accessStore: {
        canvasExists: async () => true,
        listAccess: async () => ({ members: [{ subject: "s", role: "owner" }] }),
      },
      resolveCaller: async (token: string) => {
        if (token === "late") await authGate;
        return { kind: "human", subject: "s", expiresAt: Date.now() + 1e6, verified: {} };
      },
      allowedOrigins: [],
      isAllowedOrigin: () => true,
      accessVersion: () => 0,
      onConnectionsClosed: () => () => undefined,
      openDirectConnection: async () => ({ document: new Y.Doc(), disconnect: async () => undefined }),
      log: () => undefined,
    } as unknown as Options;
    const streams: Streams = createEventStreams(options);
    const server = http.createServer();
    servers.push(server);
    server.on("upgrade", (request, socket, head) => void streams.handleUpgrade(request, socket, head));
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address() as AddressInfo;
    const open = (token: string) =>
      new WebSocket(`ws://127.0.0.1:${port}/api/v1/canvases/c1/events`, { headers: { Authorization: `Bearer ${token}` } });

    const first = open("first");
    await new Promise((resolve) => first.once("message", resolve));
    const late = open("late");
    late.on("error", () => undefined);
    let lateMessages = 0;
    late.on("message", () => (lateMessages += 1));
    const lateClosed = new Promise<void>((resolve) => late.once("close", () => resolve()));
    await new Promise((resolve) => setTimeout(resolve, 100));

    const stopping = streams.stop();
    releaseAuth();
    const outcome = await Promise.race([
      stopping.then(() => "resolved"),
      new Promise((resolve) => setTimeout(() => resolve("hung"), 2000)),
    ]);

    expect(outcome).toBe("resolved");
    await lateClosed;
    expect(lateMessages).toBe(0);
  });
});
