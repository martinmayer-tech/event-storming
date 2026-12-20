import net from "node:net";
import { HocuspocusProvider, HocuspocusProviderWebsocket } from "@hocuspocus/provider";
import {
  addSticky,
  deleteSticky,
  listStickies,
  updateSticky,
  type Sticky,
} from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;
type TokenSource = string | (() => Promise<string>);

/** Reconnect settings from ADR-0016. */
const MAX_DELAY_MS = 5000;
const MESSAGE_RECONNECT_TIMEOUT_MS = 10000;
/** REQ-001 AC-1: every copy is equal within 10 s of the link returning. */
const CONVERGE_WITHIN_MS = 10000;

const facilitator: TestUser = { sub: "facilitator-sub", email: "f@example.com", emailVerified: true };

/** A test relay between clients and the sync server. It can cut and restore its link. */
interface Relay {
  url: string;
  /** Destroys open sockets and refuses new ones until restored. */
  cut(): void;
  restore(): void;
  close(): Promise<void>;
}

function startRelay(targetPort: number): Promise<Relay> {
  const pairs = new Set<{ client: net.Socket; upstream: net.Socket }>();
  let down = false;
  const destroyAll = () => {
    for (const pair of pairs) {
      pair.client.destroy();
      pair.upstream.destroy();
    }
  };
  const relay = net.createServer((client) => {
    if (down) {
      client.destroy();
      return;
    }
    const upstream = net.connect(targetPort, "127.0.0.1");
    const pair = { client, upstream };
    pairs.add(pair);
    client.pipe(upstream);
    upstream.pipe(client);
    const end = () => {
      pairs.delete(pair);
      client.destroy();
      upstream.destroy();
    };
    for (const socket of [client, upstream]) {
      socket.on("close", end);
      socket.on("error", end);
    }
  });
  return new Promise((resolve) => {
    relay.listen(0, "127.0.0.1", () => {
      const { port } = relay.address() as net.AddressInfo;
      resolve({
        url: `ws://127.0.0.1:${port}`,
        cut() {
          down = true;
          destroyAll();
        },
        restore() {
          down = false;
        },
        close: () =>
          new Promise<void>((done) => {
            destroyAll();
            relay.close(() => done());
          }),
      });
    });
  });
}

async function waitFor(condition: () => boolean, timeoutMs: number, intervalMs = 20): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return condition();
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sorted by id, so equal canvases give equal output. */
function sortedStickies(provider: HocuspocusProvider): Sticky[] {
  return [...listStickies(provider.document)].sort((a, b) => a.id.localeCompare(b.id));
}

function canvasKey(provider: HocuspocusProvider): string {
  return JSON.stringify(sortedStickies(provider));
}

describe("req-001-edit-through-outage", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logEvents: LogEvent[] = [];
  const clients: { provider: HocuspocusProvider; socket: HocuspocusProviderWebsocket }[] = [];
  const relays: Relay[] = [];
  let canvasCounter = 0;

  function freshCanvas(prefix: string): string {
    canvasCounter += 1;
    return `${prefix}-${canvasCounter}`;
  }

  async function relay(): Promise<Relay> {
    const opened = await startRelay(server.port);
    relays.push(opened);
    return opened;
  }

  /** A client with the ADR-0016 reconnect settings. */
  function openClient(
    url: string,
    canvasId: string,
    token: TokenSource,
    onAuthenticationFailed?: (reason: string) => void,
  ): HocuspocusProvider {
    const socket = new HocuspocusProviderWebsocket({
      url,
      maxDelay: MAX_DELAY_MS,
      messageReconnectTimeout: MESSAGE_RECONNECT_TIMEOUT_MS,
    });
    const provider = new HocuspocusProvider({
      websocketProvider: socket,
      name: canvasId,
      token,
      onAuthenticationFailed: ({ reason }) => onAuthenticationFailed?.(reason),
    });
    provider.attach();
    clients.push({ provider, socket });
    return provider;
  }

  async function synced(provider: HocuspocusProvider, timeoutMs = WAIT_LIMIT_MS): Promise<void> {
    const ok = await waitFor(() => provider.isSynced, timeoutMs);
    if (!ok) throw new Error(`provider "${provider.configuration.name}" did not sync`);
  }

  function eventsFor(canvasId: string, event: string, reason?: string): LogEvent[] {
    return logEvents.filter(
      (e) => e.canvasId === canvasId && e.event === event && (reason === undefined || e.reason === reason),
    );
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

  afterEach(async () => {
    while (clients.length > 0) {
      const client = clients.pop();
      client?.provider.destroy();
      client?.socket.destroy();
    }
    while (relays.length > 0) await relays.pop()?.close();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it(
    "AC-1: offline edits on both sides converge on every copy within 10 s of the link returning",
    { timeout: 30000 },
    async () => {
      const canvasId = freshCanvas("offline-merge");
      const token = await keys.sign(facilitator, { expiresIn: 3600 });
      const shared = await relay();
      const linkA = await relay();

      const b = openClient(shared.url, canvasId, token);
      await synced(b);
      const a = openClient(linkA.url, canvasId, token);
      const c = openClient(shared.url, canvasId, token);
      await Promise.all([synced(a), synced(c)]);

      const seed = (text: string, x: number) => addSticky(b.document, { text, x, y: 0 });
      const s1 = seed("s1", 0);
      const s2 = seed("s2", 10);
      const s3 = seed("s3", 20);
      const s4 = seed("s4", 30);
      const s5 = seed("s5", 40);
      const s6 = seed("s6", 50);
      expect(await waitFor(() => listStickies(a.document).length === 6, 3000)).toBe(true);

      linkA.cut();

      // A, offline: add, text edit, move against delete, delete against move, text, delete.
      const a1 = addSticky(a.document, { text: "a1", x: 1, y: 1 });
      updateSticky(a.document, s1.id, { text: "A-text" });
      updateSticky(a.document, s2.id, { x: 500, y: 500 });
      deleteSticky(a.document, s3.id);
      updateSticky(a.document, s4.id, { text: "A4" });
      deleteSticky(a.document, s5.id);

      // B, online: add, text edit, delete against move, move against delete, x, delete.
      const b1 = addSticky(b.document, { text: "b1", x: 2, y: 2 });
      updateSticky(b.document, s1.id, { text: "B-text" });
      deleteSticky(b.document, s2.id);
      updateSticky(b.document, s3.id, { x: 900 });
      updateSticky(b.document, s4.id, { x: 444 });
      deleteSticky(b.document, s5.id);

      // The online side still converges among itself while A is cut off.
      expect(await waitFor(() => canvasKey(b) === canvasKey(c), 3000)).toBe(true);
      await sleep(1000);
      expect(canvasKey(a)).not.toBe(canvasKey(b));

      linkA.restore();
      const restoredAt = Date.now();
      const converged = await waitFor(
        () => a.isSynced && canvasKey(a) === canvasKey(b) && canvasKey(b) === canvasKey(c),
        CONVERGE_WITHIN_MS,
      );
      expect(converged).toBe(true);
      expect(Date.now() - restoredAt).toBeLessThan(CONVERGE_WITHIN_MS);

      // A fresh client loads only server state, so it proves the server holds the merge.
      const d = openClient(shared.url, canvasId, token);
      await synced(d);
      expect(await waitFor(() => canvasKey(d) === canvasKey(b), 2000)).toBe(true);

      for (const copy of [a, b, c, d]) {
        const ids = sortedStickies(copy).map((sticky) => sticky.id);
        // A delete wins over a concurrent move or edit. Every survivor appears once.
        expect(ids).toEqual([s1.id, s4.id, s6.id, a1.id, b1.id].sort());
        expect(new Set(ids).size).toBe(ids.length);
      }
      const merged = sortedStickies(b);
      // One field changed on both sides resolves to one of the two values.
      expect(["A-text", "B-text"]).toContain(merged.find((s) => s.id === s1.id)?.text);
      // Different fields of one sticky merge.
      expect(merged.find((s) => s.id === s4.id)).toMatchObject({ text: "A4", x: 444 });
    },
  );

  it(
    "AC-2: a token that expires during the cut renews on reconnect and the offline edits sync",
    { timeout: 30000 },
    async () => {
      const canvasId = freshCanvas("offline-renew");
      const longToken = await keys.sign(facilitator, { expiresIn: 3600 });
      const shared = await relay();
      const linkA = await relay();

      // Mirrors canvas-web getFreshToken: reuse a token with time left, else sign a fresh one.
      let current = await keys.sign(facilitator, { expiresIn: 3 });
      let currentExpiresAt = Date.now() + 3000;
      let tokenCalls = 0;
      let renewals = 0;
      const freshToken = async () => {
        tokenCalls += 1;
        if (currentExpiresAt - Date.now() < 1000) {
          renewals += 1;
          current = await keys.sign(facilitator, { expiresIn: 3600 });
          currentExpiresAt = Date.now() + 3600 * 1000;
        }
        return current;
      };

      const b = openClient(shared.url, canvasId, longToken);
      await synced(b);
      const failures: string[] = [];
      const a = openClient(linkA.url, canvasId, freshToken, (reason) => failures.push(reason));
      await synced(a);
      expect(renewals).toBe(0);

      linkA.cut();
      const offline = addSticky(a.document, { text: "written offline", x: 5, y: 5 });
      // Outlast the 3 s token, so it has expired when the link returns.
      await sleep(3500);
      expect(Date.now()).toBeGreaterThan(currentExpiresAt);

      linkA.restore();
      const restoredAt = Date.now();
      const converged = await waitFor(
        () => a.isSynced && listStickies(b.document).some((s) => s.id === offline.id),
        CONVERGE_WITHIN_MS,
      );
      expect(converged).toBe(true);
      expect(Date.now() - restoredAt).toBeLessThan(CONVERGE_WITHIN_MS);
      expect(canvasKey(a)).toBe(canvasKey(b));

      expect(tokenCalls).toBeGreaterThanOrEqual(2);
      expect(renewals).toBe(1);
      expect(failures).toEqual([]);
      expect(eventsFor(canvasId, "token-expired")).toHaveLength(0);
      expect(eventsFor(canvasId, "rejected", "invalid-token")).toHaveLength(0);
    },
  );

  it(
    "AC-2: a stale expired token gets invalid-token at once, with no token-expired close loop",
    { timeout: 30000 },
    async () => {
      const canvasId = freshCanvas("offline-stale");
      const linkA = await relay();
      const stale = await keys.sign(facilitator, { expiresIn: 3 });
      let tokenCalls = 0;
      const failures: string[] = [];
      const a = openClient(
        linkA.url,
        canvasId,
        async () => {
          tokenCalls += 1;
          return stale;
        },
        (reason) => failures.push(reason),
      );
      await synced(a);

      linkA.cut();
      addSticky(a.document, { text: "stuck offline", x: 0, y: 0 });
      await sleep(3500);
      linkA.restore();
      const restoredAt = Date.now();

      // The first reconnect after the cut comes at most one backoff cap later.
      expect(await waitFor(() => failures.length > 0, MAX_DELAY_MS + 1000)).toBe(true);
      expect(failures[0]).toBe("invalid-token");
      // Refused at the first reconnect, not after a round of token-expired closes.
      expect(Date.now() - restoredAt).toBeLessThan(MAX_DELAY_MS + 1000);
      expect(tokenCalls).toBeGreaterThanOrEqual(2);

      // Give a loop time to show itself.
      await sleep(2000);
      expect(eventsFor(canvasId, "rejected", "invalid-token").length).toBeGreaterThanOrEqual(1);
      expect(eventsFor(canvasId, "token-expired")).toHaveLength(0);
    },
  );
});
