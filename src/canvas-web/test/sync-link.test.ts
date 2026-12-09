// @vitest-environment node
import { addSticky, listStickies } from "@event-storming/board-model";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import * as Y from "yjs";
// canvas-web has no package dependency on sync-server, so the test reads its source directly.
import { createSyncServer, type SyncServer } from "../../sync-server/src/index";
import { createTestKeys, type TestKeys } from "../../sync-server/test/tokens";
import { connectCanvas, createLinkProvider, type CanvasSession } from "../src/session";

/** Message type of an awareness update in the Hocuspocus protocol. */
const AWARENESS_MESSAGE = 1;
const owner = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };

async function waitFor(condition: () => boolean, timeoutMs = 3000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return condition();
}

/** Reads the message type after the document name. Test names stay under 128 bytes. */
function messageType(data: ArrayBuffer): number | undefined {
  const bytes = new Uint8Array(data);
  const nameLength = bytes[0] ?? 0;
  return bytes[1 + nameLength];
}

describe("req-001 link to a real sync server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];
  const sessions: CanvasSession[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [],
      logger: () => {},
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
    while (sessions.length > 0) sessions.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-3: the socket carries the 5 s backoff cap and the 10 s dead-link timeout", async () => {
    const doc = new Y.Doc();
    const link = createLinkProvider({
      url: server.url,
      name: "settings-canvas",
      document: doc,
      token: () => keys.sign(owner),
      maxDelay: 5000,
      messageReconnectTimeout: 10_000,
      onStatus: () => {},
      onAuthenticated: () => {},
      onAuthenticationFailed: () => {},
      onUnsyncedChanges: () => {},
    });
    try {
      expect(link.socket.configuration.maxDelay).toBe(5000);
      expect(link.socket.configuration.messageReconnectTimeout).toBe(10_000);
      expect(link.provider.configuration.websocketProvider).toBe(link.socket);
      expect(await waitFor(() => link.provider.isSynced)).toBe(true);
    } finally {
      link.destroy();
    }
  });

  it("AC-3: the server echoes an awareness heartbeat back to its sender", async () => {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: "echo-canvas",
      token: () => keys.sign(owner),
    });
    providers.push(provider);
    expect(await waitFor(() => provider.isSynced)).toBe(true);
    // Let the sync handshake settle, so later messages answer the heartbeat alone.
    await new Promise((resolve) => setTimeout(resolve, 200));

    const types: Array<number | undefined> = [];
    provider.configuration.websocketProvider.on("message", ({ data }: MessageEvent) => {
      types.push(messageType(data as ArrayBuffer));
    });
    provider.setAwarenessField("heartbeat", Date.now());

    expect(await waitFor(() => types.includes(AWARENESS_MESSAGE), 1000)).toBe(true);
  });

  it("AC-3: the unsynced change count falls to 0 once the server holds the edit", async () => {
    const session = connectCanvas("count-canvas", server.url, () => keys.sign(owner));
    sessions.push(session);
    expect(await waitFor(() => session.status === "connected" && session.access.state === "granted")).toBe(
      true,
    );

    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    expect(session.unsyncedChanges).toBe(1);
    expect(await waitFor(() => session.unsyncedChanges === 0)).toBe(true);

    const reader = new HocuspocusProvider({
      url: server.url,
      name: "count-canvas",
      token: () => keys.sign(owner),
    });
    providers.push(reader);
    expect(await waitFor(() => listStickies(reader.document).length === 1)).toBe(true);
  });
});
