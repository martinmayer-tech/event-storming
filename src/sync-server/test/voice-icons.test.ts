// 0000219: the awareness hook relays a voice spot and stamps the verified first name (ADR-0218).
import { HocuspocusProvider } from "@hocuspocus/provider";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createAwarenessFilter } from "../src/awarenessFilter";
import { createSyncServer } from "../src/index";
import { personFirstName } from "../src/presence";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

describe("0000219 voice icons: the filter", () => {
  function send(state: Record<string, unknown>, firstName?: string) {
    const filter = createAwarenessFilter({ onFlood: () => {} });
    const connection = {};
    const states = new Map<number, Record<string, unknown>>([[7, state]]);
    filter({ canvasId: "c", connection, subject: "ana-sub", name: "ana", ...(firstName ? { firstName } : {}), connections: [connection], states, removedClients: new Set() });
    return states.get(7);
  }

  it("keeps a checked voice spot in whole units and degrees, and drops a bad one alone", () => {
    expect(send({ voice: { x: 10.2, y: 20.7, heading: -90 }, cursor: { x: 1, y: 2 } })).toEqual({
      voice: { x: 10, y: 21, heading: 270 },
      cursor: { x: 1, y: 2 },
      user: { id: "ana-sub", name: "ana" },
    });
    expect(send({ voice: { x: 1, y: 2 }, heartbeat: 3 })).toEqual({ heartbeat: 3, user: { id: "ana-sub", name: "ana" } });
    expect(send({ voice: null, heartbeat: 3 })).toEqual({ heartbeat: 3, user: { id: "ana-sub", name: "ana" } });
  });

  it("stamps the verified first name, and never one that a page sends", () => {
    expect(send({ heartbeat: 1 }, "Ana")).toEqual({ heartbeat: 1, user: { id: "ana-sub", name: "ana", firstName: "Ana" } });
    expect(send({ heartbeat: 1, user: { id: "x", name: "Mallory", firstName: "Mallory" } })).toEqual({
      heartbeat: 1,
      user: { id: "ana-sub", name: "ana" },
    });
  });

  it("takes a first name only from a given name with a letter and no @", () => {
    expect(personFirstName(" Ana ")).toBe("Ana");
    expect(personFirstName("ana@example.test")).toBeUndefined();
    expect(personFirstName(undefined)).toBeUndefined();
    expect(personFirstName("  ")).toBeUndefined();
  });
});

describe("0000219 voice icons: over the sync server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const providers: HocuspocusProvider[] = [];
  const ana: TestUser = { sub: "voice-ana", email: "voice-ana@example.com", emailVerified: true, username: "ana" };
  const ben: TestUser = { sub: "voice-ben", email: "voice-ben@example.com", emailVerified: true, username: "ben" };

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => {} });
  });
  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });
  afterAll(async () => {
    await server?.stop();
  });

  async function connect(canvasId: string, user: TestUser, claims: Record<string, unknown> = {}, pushes: string[] = []): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, document: new Y.Doc(), token: () => keys.sign(user, { claims }) });
    provider.on("stateless", ({ payload }: { payload: string }) => pushes.push(payload));
    providers.push(provider);
    await new Promise<void>((resolve) => provider.on("synced", () => resolve()));
    return provider;
  }

  it("a peer gets the voice spot with the first name of the given_name claim, and the page learns its own", async () => {
    const pushes: string[] = [];
    const holder = await connect("voice-icons-1", ana, { given_name: "Ana" }, pushes);
    await server.accessStore.putInvite("voice-icons-1", ben.email ?? "", "editor", ana.sub);
    const watcher = await connect("voice-icons-1", ben, { given_name: "ben@example.com" });
    holder.setAwarenessField("voice", { x: 120, y: 80, heading: 45 });
    await expect.poll(() => watcher.awareness?.getStates().get(holder.document.clientID)).toEqual({
      voice: { x: 120, y: 80, heading: 45 },
      user: { id: "voice-ana", name: "ana", firstName: "Ana" },
    });
    expect(pushes.map((push) => JSON.parse(push) as { type: string; firstName?: string }).find((push) => push.type === "self")?.firstName).toBe("Ana");
    // A given name shaped as an email never shows.
    watcher.setAwarenessField("voice", { x: 0, y: 0, heading: 0 });
    await expect.poll(() => (holder.awareness?.getStates().get(watcher.document.clientID) as { user?: unknown } | undefined)?.user).toEqual({
      id: "voice-ben",
      name: "ben",
    });
  });
});
