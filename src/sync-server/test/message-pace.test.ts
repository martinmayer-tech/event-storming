import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies, updateSticky } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createSyncServer } from "../src/index";
import {
  createMessagePace,
  PACE_BURST_BYTES,
  PACE_BURST_MESSAGES,
  PACE_MESSAGES_PER_S,
  PACE_RESUME_MS,
} from "../src/messagePace";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

/** 0000144 REQ-001: the server slows a fast sender and keeps each edit (ADR-0161). */

function fakeConnection() {
  const closers: (() => void)[] = [];
  const socket = { paused: false, pause: () => void (socket.paused = true), resume: () => void (socket.paused = false) };
  return { webSocket: socket, onClose: (callback: () => void) => closers.push(callback), close: () => closers.forEach((c) => c()) };
}

describe("req-001-live-edit-rate-limit (0000144): message pace", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function harness() {
    const slowed: string[] = [];
    const pace = createMessagePace({ onSlow: (canvasId, subject) => slowed.push(`${canvasId} ${subject}`) });
    const connection = fakeConnection();
    /** Sends messages in turn, as Hocuspocus does, and counts those that ran. */
    const send = (count: number, options: { bytes?: number; subject?: string; from?: typeof connection } = {}) => {
      const run = { done: 0 };
      void (async () => {
        for (let i = 0; i < count; i++) {
          await pace.take({
            canvasId: "c1",
            connection: options.from ?? connection,
            subject: options.subject ?? "ada",
            messages: 1,
            bytes: options.bytes ?? 10,
          });
          run.done += 1;
        }
      })();
      return run;
    };
    return { slowed, pace, connection, send };
  }

  it("AC-1: a burst runs at once, and the rest at the set rate", async () => {
    const { send, connection, slowed } = harness();
    const run = send(PACE_BURST_MESSAGES + PACE_MESSAGES_PER_S * 2);
    await vi.advanceTimersByTimeAsync(0);
    expect(run.done).toBeGreaterThanOrEqual(PACE_BURST_MESSAGES);
    expect(run.done).toBeLessThanOrEqual(PACE_BURST_MESSAGES + 1);
    expect(connection.webSocket.paused).toBe(true);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(run.done).toBeLessThanOrEqual(PACE_BURST_MESSAGES + PACE_MESSAGES_PER_S + 1);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(run.done).toBe(PACE_BURST_MESSAGES + PACE_MESSAGES_PER_S * 2);
    await vi.advanceTimersByTimeAsync(PACE_RESUME_MS);
    expect(connection.webSocket.paused).toBe(false);
    expect(slowed).toEqual(["c1 ada"]);
  });

  it("AC-1: the largest message runs at once, and a third one waits", async () => {
    const { send } = harness();
    const run = send(3, { bytes: PACE_BURST_BYTES });
    await vi.advanceTimersByTimeAsync(0);
    expect(run.done).toBe(2);
    await vi.advanceTimersByTimeAsync(4_100);
    expect(run.done).toBe(3);
  });

  it("AC-2: one sender shares its pace across connections, and another sender has its own", async () => {
    const { send, pace } = harness();
    send(PACE_BURST_MESSAGES + 100);
    await vi.advanceTimersByTimeAsync(0);
    const sameSender = send(1, { from: fakeConnection() });
    const other = send(1, { from: fakeConnection(), subject: "ben" });
    await vi.advanceTimersByTimeAsync(0);
    expect(sameSender.done).toBe(0);
    expect(other.done).toBe(1);
    expect(pace.size()).toBe(2);
    // A quiet sender leaves memory with the next sweep.
    await vi.advanceTimersByTimeAsync(60_000);
    send(1, { from: fakeConnection(), subject: "cleo" });
    expect(pace.size()).toBe(1);
  });

  it("AC-3: a close ends every wait and reads the socket again", async () => {
    const { send, connection } = harness();
    const run = send(PACE_BURST_MESSAGES + 5_000);
    await vi.advanceTimersByTimeAsync(0);
    connection.close();
    await vi.advanceTimersByTimeAsync(0);
    expect(run.done).toBe(PACE_BURST_MESSAGES + 5_000);
    expect(connection.webSocket.paused).toBe(false);
  });
});

describe("req-001-live-edit-rate-limit (0000144): a real server", () => {
  const ada: TestUser = { sub: "pace-ada", email: "ada@example.com", emailVerified: true };
  const ben: TestUser = { sub: "pace-ben", email: "ben@example.com", emailVerified: true };
  const logs: Record<string, unknown>[] = [];
  const providers: HocuspocusProvider[] = [];
  let server: Awaited<ReturnType<typeof createSyncServer>>;
  let keys: TestKeys;

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
    });
  });

  afterAll(async () => {
    for (const provider of providers) provider.destroy();
    await server?.stop();
  });

  async function open(canvasId: string, user: TestUser): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(user) });
    providers.push(provider);
    await new Promise<void>((resolve) => provider.on("synced", () => resolve()));
    return provider;
  }

  it("AC-1, AC-2: a flood converges with no lost edit, while another person stays fast", async () => {
    const [flooder, reader] = [await open("flooded", ada), await open("flooded", ada)];
    const [writer, watcher] = [await open("calm", ben), await open("calm", ben)];
    const { id } = addSticky(flooder.document, { text: "moving", x: 0, y: 0 });
    const moves = PACE_BURST_MESSAGES * 2;
    const startedAt = performance.now();
    for (let x = 1; x <= moves; x++) updateSticky(flooder.document, id, { x });

    const waits: number[] = [];
    for (let i = 0; i < 20; i++) {
      const sentAt = performance.now();
      const added = addSticky(writer.document, { text: `calm ${i}`, x: i, y: 0 });
      await expect.poll(() => listStickies(watcher.document).some((s) => s.id === added.id), { interval: 5, timeout: 5_000 }).toBe(true);
      waits.push(performance.now() - sentAt);
    }
    expect(waits.sort((a, b) => a - b)[18]).toBeLessThan(500);
    expect(listStickies(reader.document)[0]?.x).toBeLessThan(moves);

    await expect.poll(() => listStickies(reader.document)[0]?.x, { timeout: 30_000 }).toBe(moves);
    // The moves past the burst need at least this long at the set rate, less what refilled.
    expect(performance.now() - startedAt).toBeGreaterThan(((moves - PACE_BURST_MESSAGES) / PACE_MESSAGES_PER_S) * 1000 * 0.8);
    expect(flooder.isSynced).toBe(true);
    const slowed = logs.filter((e) => e.event === "messages-slowed");
    expect(slowed.length).toBeGreaterThan(0);
    expect(slowed.every((e) => e.canvasId === "flooded" && e.subject === ada.sub)).toBe(true);
  }, 60_000);

  it("AC-3: the paused socket keeps a flood out of server memory", async () => {
    const provider = await open("held", { sub: "pace-cleo", email: "cleo@example.com", emailVerified: true });
    const { id } = addSticky(provider.document, { text: "moving", x: 0, y: 0 });
    // About 30 MB, which is more than the network buffers of the machine hold.
    for (let i = 0; i < 20_000; i++) updateSticky(provider.document, id, { text: (i % 2 ? "漢" : "字").repeat(500) });
    const socket = provider.configuration.websocketProvider.webSocket as unknown as WebSocket;
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    // A server that still read the socket would have taken every byte by now.
    expect(socket.bufferedAmount).toBeGreaterThan(0);
    provider.destroy();
  }, 60_000);

  it("AC-3: edits that still wait when a member loses access never land", async () => {
    const member: TestUser = { sub: "pace-dan", email: "dan@example.com", emailVerified: true };
    const owner = await open("removed", ben);
    const api = async (method: string, path: string, body?: unknown) => {
      const response = await fetch(`${server.url.replace("ws", "http")}/api/v1/canvases/removed/${path}`, {
        method,
        headers: { Authorization: `Bearer ${await keys.sign(ben)}`, "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      expect(response.ok).toBe(true);
    };
    await api("PUT", `invites/${encodeURIComponent(member.email ?? "")}`, { role: "editor" });
    const provider = await open("removed", member);
    const { id } = addSticky(provider.document, { text: "moving", x: 0, y: 0 });
    const moves = PACE_BURST_MESSAGES * 3;
    for (let x = 1; x <= moves; x++) updateSticky(provider.document, id, { x });
    await expect.poll(() => listStickies(owner.document)[0]?.x ?? 0, { timeout: 5_000 }).toBeGreaterThan(PACE_BURST_MESSAGES / 2);
    const before = listStickies(owner.document)[0]?.x ?? 0;
    const sentAt = performance.now();
    await api("DELETE", `members/${member.sub}`);
    const atRemoval = listStickies(owner.document)[0]?.x ?? 0;
    // Only the moves that the pace let through during the call may land, with a margin of 50.
    expect(atRemoval - before).toBeLessThan(((performance.now() - sentAt) / 1000) * PACE_MESSAGES_PER_S + 50);
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    expect(listStickies(owner.document)[0]?.x).toBe(atRemoval);
  }, 60_000);

  it("AC-3: the server stops at once during a flood", async () => {
    const own = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => {} });
    const provider = new HocuspocusProvider({ url: own.url, name: "stopping", token: () => keys.sign(ada) });
    await new Promise<void>((resolve) => provider.on("synced", () => resolve()));
    const { id } = addSticky(provider.document, { text: "moving", x: 0, y: 0 });
    for (let x = 1; x <= PACE_BURST_MESSAGES * 4; x++) updateSticky(provider.document, id, { x });
    await new Promise((resolve) => setTimeout(resolve, 500));
    const startedAt = performance.now();
    await own.stop();
    provider.destroy();
    expect(performance.now() - startedAt).toBeLessThan(5_000);
  }, 60_000);
});
