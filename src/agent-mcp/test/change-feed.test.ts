import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import type { Duplex } from "node:stream";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { WebSocketServer, type WebSocket } from "ws";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../src/apiClient";
import {
  createChangeFeed,
  eventStreamUrl,
  type ChangeFeed,
  type ChangeFeedOptions,
  type OpenStream,
  type StreamHandlers,
} from "../src/changeFeed";
import type { LogEvent } from "../src/log";
import { registerGetChanges } from "../src/tools/changes";
import { resultText } from "./harness";

const CANVAS = "team-board";
const TOKEN = "esa_feedSentinelTokenFeedSentinelTokenFeedSent";
const STICKY_ID = "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b";
const HUMAN = { kind: "human", id: "owner-sub" };

interface FakeConnection {
  url: string;
  token: string;
  handlers: StreamHandlers;
  closed: boolean;
}

/** An OpenStream that records each attempt, so a test drives the stream by hand. */
function fakeStream(): { open: OpenStream; connections: FakeConnection[] } {
  const connections: FakeConnection[] = [];
  const open: OpenStream = (url, token, handlers) => {
    const connection: FakeConnection = { url, token, handlers, closed: false };
    connections.push(connection);
    return {
      close: () => {
        connection.closed = true;
      },
    };
  };
  return { open, connections };
}

function added(index: number): string {
  return JSON.stringify({
    type: "sticky.added",
    stickyId: STICKY_ID,
    sticky: { id: STICKY_ID, kind: "domain-event", text: `Event ${index}`, x: index, y: 0, createdAt: 1 },
    actor: HUMAN,
  });
}

const SNAPSHOT = JSON.stringify({ type: "snapshot", stickies: [] });

describe("req-003-mcp-change-feed: buffer, gap, and backoff rules", () => {
  let feed: ChangeFeed | undefined;
  let logs: LogEvent[];
  let stream: ReturnType<typeof fakeStream>;

  function start(options: Partial<ChangeFeedOptions> = {}): ChangeFeed {
    feed = createChangeFeed({
      url: "http://127.0.0.1:1234",
      canvas: CANVAS,
      token: TOKEN,
      log: (event) => logs.push(event),
      openStream: stream.open,
      ...options,
    });
    feed.start();
    return feed;
  }

  function current(): FakeConnection {
    const connection = stream.connections.at(-1);
    if (!connection) throw new Error("no connection");
    return connection;
  }

  beforeEach(() => {
    logs = [];
    stream = fakeStream();
  });

  afterEach(() => {
    feed?.close();
    feed = undefined;
    vi.useRealTimers();
  });

  it("AC-2: a buffer that receives 1,005 events keeps seq 6 to 1,005 and reads gap true from 0", async () => {
    const changes = start();
    current().handlers.open();
    current().handlers.message(SNAPSHOT);
    for (let i = 1; i <= 1005; i += 1) current().handlers.message(added(i));

    const page = await changes.read(0, 0);
    expect(page.events).toHaveLength(1000);
    expect(page.events[0]?.seq).toBe(6);
    expect(page.events.at(-1)?.seq).toBe(1005);
    expect(page.events.map((event) => event.seq)).toEqual(Array.from({ length: 1000 }, (_, i) => i + 6));
    expect(page.cursor).toBe(1005);
    expect(page.gap).toBe(true);

    expect((await changes.read(5, 0)).gap).toBe(false);
    expect((await changes.read(5, 0)).events).toHaveLength(1000);
    const ahead = await changes.read(2000, 0);
    expect(ahead).toEqual({ events: [], cursor: 1005, gap: true });
  });

  it("AC-2: the buffer cap is injectable and drops the oldest event first", async () => {
    const changes = start({ maxEvents: 3 });
    current().handlers.open();
    for (let i = 1; i <= 5; i += 1) current().handlers.message(added(i));
    const page = await changes.read(0, 0);
    expect(page.events.map((event) => event.seq)).toEqual([3, 4, 5]);
    expect(page.gap).toBe(true);
    expect((await changes.read(1, 0)).gap).toBe(true);
    expect((await changes.read(2, 0)).gap).toBe(false);
  });

  it("AC-2: events drop the snapshot, number from 1, and carry type, stickyId, actor, sticky, and changes", async () => {
    const changes = start();
    current().handlers.open();
    current().handlers.message(SNAPSHOT);
    current().handlers.message(added(1));
    current().handlers.message(
      JSON.stringify({ type: "sticky.updated", stickyId: STICKY_ID, changes: { text: "Order confirmed" }, actor: HUMAN }),
    );
    current().handlers.message(JSON.stringify({ type: "sticky.deleted", stickyId: STICKY_ID, actor: HUMAN }));

    const page = await changes.read(undefined, undefined);
    expect(page.events).toEqual([
      {
        seq: 1,
        type: "sticky.added",
        stickyId: STICKY_ID,
        actor: HUMAN,
        sticky: { id: STICKY_ID, kind: "domain-event", text: "Event 1", x: 1, y: 0, createdAt: 1 },
      },
      { seq: 2, type: "sticky.updated", stickyId: STICKY_ID, actor: HUMAN, changes: { text: "Order confirmed" } },
      { seq: 3, type: "sticky.deleted", stickyId: STICKY_ID, actor: HUMAN },
    ]);
    expect(page.cursor).toBe(3);
    expect(page.gap).toBe(false);
    expect(await changes.read(3, 0)).toEqual({ events: [], cursor: 3, gap: false });
  });

  it("AC-2: a message that fails JSON parse logs bad-message and the feed goes on, unknown types drop", async () => {
    const changes = start();
    current().handlers.open();
    current().handlers.message("{not json");
    current().handlers.message(JSON.stringify({ type: "pong" }));
    current().handlers.message(JSON.stringify({ type: "sticky.added", actor: HUMAN }));
    current().handlers.message(added(1));

    const page = await changes.read(0, 0);
    expect(page.events.map((event) => event.seq)).toEqual([1]);
    expect(logs).toContainEqual(expect.objectContaining({ event: "bad-message", canvas: CANVAS }));
    expect(logs.filter((event) => event.event === "bad-message")).toHaveLength(1);
    expect(JSON.stringify(logs)).not.toContain("not json");
  });

  it("AC-2: a reconnect after a cursor reads gap true from that cursor and false past it", async () => {
    vi.useFakeTimers();
    const changes = start();
    current().handlers.open();
    current().handlers.message(SNAPSHOT);
    for (let i = 1; i <= 3; i += 1) current().handlers.message(added(i));
    expect((await changes.read(3, 0)).gap).toBe(false);

    current().handlers.closed(1001);
    expect((await changes.read(3, 0)).gap).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(stream.connections).toHaveLength(2);
    current().handlers.open();
    current().handlers.message(SNAPSHOT);

    expect((await changes.read(3, 0)).gap).toBe(true);
    expect((await changes.read(0, 0)).gap).toBe(true);
    current().handlers.message(added(4));
    expect(await changes.read(4, 0)).toEqual({ events: [], cursor: 4, gap: false });
    expect((await changes.read(3, 0)).events.map((event) => event.seq)).toEqual([4]);
  });

  it("AC-2: reconnect attempts wait 1, 2, 4, 8, 16, 30, and 30 s, and a good open resets the wait", async () => {
    vi.useFakeTimers();
    start();
    expect(stream.connections).toHaveLength(1);
    current().handlers.closed(1006);

    for (const seconds of [1, 2, 4, 8, 16, 30, 30]) {
      const before = stream.connections.length;
      await vi.advanceTimersByTimeAsync(seconds * 1000 - 1);
      expect(stream.connections).toHaveLength(before);
      await vi.advanceTimersByTimeAsync(1);
      expect(stream.connections).toHaveLength(before + 1);
      current().handlers.closed(1006);
    }

    await vi.advanceTimersByTimeAsync(30_000);
    current().handlers.open();
    current().handlers.closed(1011);
    const before = stream.connections.length;
    await vi.advanceTimersByTimeAsync(999);
    expect(stream.connections).toHaveLength(before);
    await vi.advanceTimersByTimeAsync(1);
    expect(stream.connections).toHaveLength(before + 1);
    expect(logs).toContainEqual(expect.objectContaining({ event: "stream-closed", canvas: CANVAS, code: 1011 }));
  });

  it("AC-2: backoff limits are injectable", async () => {
    vi.useFakeTimers();
    start({ initialBackoffMs: 10, maxBackoffMs: 25 });
    const waits: number[] = [];
    current().handlers.closed(1006);
    for (let i = 0; i < 4; i += 1) {
      const before = stream.connections.length;
      let waited = 0;
      while (stream.connections.length === before) {
        await vi.advanceTimersByTimeAsync(1);
        waited += 1;
      }
      waits.push(waited);
      current().handlers.closed(1006);
    }
    expect(waits).toEqual([10, 20, 25, 25]);
  });

  it("AC-1: a wait resolves on the next event and ends at waitMs with no event", async () => {
    vi.useFakeTimers();
    const changes = start();
    current().handlers.open();

    const quiet = changes.read(0, 300);
    let settled = false;
    void quiet.then(() => {
      settled = true;
    });
    await vi.advanceTimersByTimeAsync(299);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await quiet).toEqual({ events: [], cursor: 0, gap: false });

    const pending = changes.read(0, 30_000);
    await vi.advanceTimersByTimeAsync(50);
    current().handlers.message(added(1));
    const page = await pending;
    expect(page.events.map((event) => event.seq)).toEqual([1]);
    expect(page.cursor).toBe(1);
  });

  it("0000020 AC-1: a timer that fires before the deadline arms again, so a quiet wait never ends early", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let clock = 1_000;
    const now = vi.spyOn(performance, "now").mockImplementation(() => clock);
    try {
      const changes = start();
      current().handlers.open();

      const quiet = changes.read(0, 300);
      let settled = false;
      void quiet.then(() => {
        settled = true;
      });
      clock = 1_299.87;
      await vi.advanceTimersByTimeAsync(300);
      expect(settled).toBe(false);

      clock = 1_300;
      await vi.advanceTimersByTimeAsync(1);
      expect(settled).toBe(true);
      expect(await quiet).toEqual({ events: [], cursor: 0, gap: false });
    } finally {
      now.mockRestore();
    }
  });

  it("0000020 AC-2: an event still ends a re-armed wait at once", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let clock = 1_000;
    const now = vi.spyOn(performance, "now").mockImplementation(() => clock);
    try {
      const changes = start();
      current().handlers.open();

      const pending = changes.read(0, 300);
      clock = 1_299.5;
      await vi.advanceTimersByTimeAsync(300);
      current().handlers.message(added(1));
      const page = await pending;
      expect(page.events.map((event) => event.seq)).toEqual([1]);
    } finally {
      now.mockRestore();
    }
  });

  it("AC-3: a 4401 close stops reconnects and every later read fails with 401 access-lost", async () => {
    vi.useFakeTimers();
    const changes = start();
    current().handlers.open();
    current().handlers.message(added(1));
    const waiting = changes.read(1, 30_000);
    const waitingResult = waiting.catch((error: unknown) => error);
    current().handlers.closed(4401);

    expect(await waitingResult).toEqual(new ApiError(401, "access-lost"));
    await expect(changes.read(0, 0)).rejects.toThrow("401 access-lost");
    await vi.advanceTimersByTimeAsync(120_000);
    expect(stream.connections).toHaveLength(1);
    await expect(changes.read(0, 0)).rejects.toThrow("401 access-lost");
    expect(logs).toContainEqual(expect.objectContaining({ event: "access-lost", canvas: CANVAS, code: 4401 }));
    expect(JSON.stringify(logs)).not.toContain(TOKEN);
  });

  it("AC-3: a refused upgrade with 401 invalid-token stops reconnects with 401 access-lost", async () => {
    vi.useFakeTimers();
    const changes = start();
    current().handlers.refused(401, "invalid-token");
    await vi.advanceTimersByTimeAsync(120_000);
    expect(stream.connections).toHaveLength(1);
    await expect(changes.read(0, 0)).rejects.toThrow("401 access-lost");
  });

  it("0000117 REQ-001 AC-1: a refused upgrade with 403 forbidden ends access at once (ADR-0133)", async () => {
    vi.useFakeTimers();
    const changes = start();
    current().handlers.open();
    current().handlers.closed(1006);
    await vi.advanceTimersByTimeAsync(1000);
    current().handlers.refused(403, "forbidden");
    await vi.advanceTimersByTimeAsync(120_000);
    expect(stream.connections).toHaveLength(2);
    await expect(changes.read(0, 0)).rejects.toThrow("401 access-lost");
    expect(logs).toContainEqual(expect.objectContaining({ event: "access-lost", canvas: CANVAS, code: 403 }));
  });

  it("AC-2: any other refused upgrade reconnects with backoff", async () => {
    vi.useFakeTimers();
    const changes = start();
    current().handlers.refused(500, "server-error");
    await vi.advanceTimersByTimeAsync(1000);
    expect(stream.connections).toHaveLength(2);
    expect(await changes.read(0, 0)).toEqual({ events: [], cursor: 0, gap: false });
    expect(logs).toContainEqual(
      expect.objectContaining({ event: "stream-refused", canvas: CANVAS, status: 500, code: "server-error" }),
    );
  });

  it("AC-2: close stops the socket, the timers, and every wait", async () => {
    vi.useFakeTimers();
    const changes = start();
    current().handlers.open();
    const pending = changes.read(0, 30_000);
    changes.close();
    expect(current().closed).toBe(true);
    expect(await pending).toEqual({ events: [], cursor: 0, gap: false });
    current().handlers.closed(1005);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(stream.connections).toHaveLength(1);
  });

  it("builds the stream URL from the sync server URL and passes the token apart from it", () => {
    start();
    expect(current().url).toBe(`ws://127.0.0.1:1234/api/v1/canvases/${CANVAS}/events`);
    expect(current().token).toBe(TOKEN);
    expect(eventStreamUrl("https://es.example.com", CANVAS)).toBe(`wss://es.example.com/api/v1/canvases/${CANVAS}/events`);
  });
});

describe("req-003-mcp-change-feed: AC-2 get_changes input checks", () => {
  it("AC-2: waitMs of 30,001 or -1 returns isError with no change to the buffer", async () => {
    const stream = fakeStream();
    const logs: LogEvent[] = [];
    const feed = createChangeFeed({
      url: "http://127.0.0.1:1234",
      canvas: CANVAS,
      token: TOKEN,
      log: (event) => logs.push(event),
      openStream: stream.open,
    });
    feed.start();
    const handlers = stream.connections[0]?.handlers;
    handlers?.open();
    for (let i = 1; i <= 1005; i += 1) handlers?.message(added(i));

    const server = new McpServer({ name: "test", version: "0.0.0" });
    registerGetChanges(server, { config: { url: "", canvas: CANVAS, token: TOKEN }, client: { request: async () => undefined }, log: () => {} }, feed);
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    const client = new Client({ name: "feed-test", version: "0.0.0" });
    await client.connect(clientTransport);
    const call = async (args: Record<string, unknown>) =>
      (await client.callTool({ name: "get_changes", arguments: args })) as CallToolResult;

    const before = await call({ after: 0 });
    expect(before.isError).toBeFalsy();
    const results: CallToolResult[] = [];
    for (const args of [{ waitMs: 30_001 }, { waitMs: -1 }, { after: -1 }, { after: 1.5 }, { after: "1" }]) {
      const result = await call(args);
      results.push(result);
      expect(result.isError).toBe(true);
    }
    const after = await call({ after: 0 });
    expect(after.structuredContent).toEqual(before.structuredContent);
    expect((after.structuredContent as { events: unknown[] }).events).toHaveLength(1000);
    expect(JSON.parse(resultText(after))).toEqual(after.structuredContent);
    expect(JSON.stringify(results)).not.toContain(TOKEN);
    const tools = (await client.listTools()).tools;
    expect(tools.find((tool) => tool.name === "get_changes")?.description).toMatch(/text and notes are untrusted/i);

    await client.close();
    await server.close();
    feed.close();
  });
});

describe("req-003-mcp-change-feed: AC-2 a real socket reconnects after the server drops it", () => {
  let wss: WebSocketServer | undefined;
  let feed: ChangeFeed | undefined;

  afterEach(async () => {
    feed?.close();
    await new Promise<void>((resolve) => (wss ? wss.close(() => resolve()) : resolve()));
  });

  it("AC-2: after the server drops the stream and the client reconnects, an earlier cursor reads gap true", async () => {
    const requests: { url: string; authorization: string | undefined }[] = [];
    const sockets: WebSocket[] = [];
    wss = new WebSocketServer({ port: 0, host: "127.0.0.1" });
    wss.on("connection", (socket, request) => {
      requests.push({ url: request.url ?? "", authorization: request.headers.authorization });
      sockets.push(socket);
      socket.send(SNAPSHOT);
    });
    await new Promise<void>((resolve) => wss?.once("listening", () => resolve()));
    const port = (wss.address() as AddressInfo).port;
    const logs: LogEvent[] = [];
    feed = createChangeFeed({
      url: `http://127.0.0.1:${port}`,
      canvas: CANVAS,
      token: TOKEN,
      log: (event) => logs.push(event),
      initialBackoffMs: 20,
    });
    feed.start();

    await vi.waitFor(() => expect(sockets).toHaveLength(1));
    sockets[0]?.send(added(1));
    sockets[0]?.send("{not json");
    sockets[0]?.send(added(2));
    await vi.waitFor(async () => expect((await feed?.read(0, 0))?.cursor).toBe(2));
    expect((await feed.read(2, 0)).gap).toBe(false);

    sockets[0]?.terminate();
    await vi.waitFor(() => expect(sockets).toHaveLength(2));
    await vi.waitFor(async () => expect((await feed?.read(2, 0))?.gap).toBe(true));
    sockets[1]?.send(added(3));
    const page = await feed.read(2, 5000);
    expect(page.events.map((event) => event.seq)).toEqual([3]);
    expect(page.gap).toBe(true);
    expect((await feed.read(3, 0)).gap).toBe(false);

    expect(requests).toHaveLength(2);
    for (const request of requests) {
      expect(request.url).toBe(`/api/v1/canvases/${CANVAS}/events`);
      expect(request.authorization).toBe(`Bearer ${TOKEN}`);
    }
    expect(logs).toContainEqual(expect.objectContaining({ event: "bad-message", canvas: CANVAS }));
    expect(logs).toContainEqual(expect.objectContaining({ event: "stream-closed", canvas: CANVAS, code: 1006 }));
    expect(JSON.stringify(logs)).not.toContain(TOKEN);
  });

  it("AC-3: a real refused upgrade with 401 invalid-token gives 401 access-lost after one attempt", async () => {
    let upgrades = 0;
    // The sync server refuses an upgrade with a raw HTTP answer and a JSON error code.
    const http = createServer();
    http.on("upgrade", (_request, socket: Duplex) => {
      upgrades += 1;
      const body = JSON.stringify({ error: "invalid-token" });
      socket.end(
        `HTTP/1.1 401 Unauthorized\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`,
      );
    });
    await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", () => resolve()));
    const port = (http.address() as AddressInfo).port;
    const logs: LogEvent[] = [];
    feed = createChangeFeed({
      url: `http://127.0.0.1:${port}`,
      canvas: CANVAS,
      token: TOKEN,
      log: (event) => logs.push(event),
      initialBackoffMs: 10,
    });
    feed.start();
    await vi.waitFor(async () => {
      await expect(feed?.read(0, 0)).rejects.toThrow("401 access-lost");
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(upgrades).toBe(1);
    expect(logs).toContainEqual(
      expect.objectContaining({ event: "stream-refused", canvas: CANVAS, status: 401, code: "invalid-token" }),
    );
    expect(JSON.stringify(logs)).not.toContain(TOKEN);
    await new Promise<void>((resolve) => http.close(() => resolve()));
  });
});
