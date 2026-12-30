import { HocuspocusProvider } from "@hocuspocus/provider";
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate } from "y-protocols/awareness";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createAwarenessFilter } from "../src/awarenessFilter";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "Olive" };
const viewer: TestUser = { sub: "viewer-sub", email: "viewer@example.com", emailVerified: true, username: "Vic" };
/** The user field the server stamps on each state from the viewer (ADR-0209). */
const VIC = { id: "viewer-sub", name: "Vic" };
const OLIVE = { id: "owner-sub", name: "Olive" };

/** The hook bounds what each connection can put in the awareness of a canvas (ADR-0150). */
describe("req-001-awareness-message-limits (0000134)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let clock = Date.now();
  let counter = 0;
  const logs: Record<string, unknown>[] = [];
  const providers: HocuspocusProvider[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      now: () => clock,
      logger: (event) => logs.push(event),
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  async function connect(canvasId: string, user: TestUser, document = new Y.Doc()): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, document, token: () => keys.sign(user) });
    providers.push(provider);
    await new Promise<void>((resolve) => provider.on("synced", () => resolve()));
    return provider;
  }

  /** The owner and a viewer on one new canvas, after their first states have settled. */
  async function pair(): Promise<{ canvasId: string; peer: HocuspocusProvider; sender: HocuspocusProvider }> {
    counter += 1;
    const canvasId = `awareness-${counter}`;
    const peer = await connect(canvasId, owner);
    await server.accessStore.putInvite(canvasId, viewer.email ?? "", "viewer", owner.sub);
    const sender = await connect(canvasId, viewer);
    // The protocol ignores a first state with clock 0, so each client sends one heartbeat.
    peer.setAwarenessField("heartbeat", 0);
    sender.setAwarenessField("heartbeat", 0);
    await expect.poll(() => states(peer).get(sender.document.clientID)).toEqual({ heartbeat: 0, user: VIC });
    return { canvasId, peer, sender };
  }

  const states = (provider: HocuspocusProvider) => provider.awareness?.getStates() ?? new Map<number, unknown>();
  const settle = () => new Promise((resolve) => setTimeout(resolve, 200));

  /** Puts the states in the sender's own awareness. Its provider then sends them to the server. */
  function forge(sender: HocuspocusProvider, entries: [clientId: number, state: object | null][]): void {
    const forged = new Awareness(new Y.Doc());
    forged.states = new Map(entries.filter((entry): entry is [number, object] => entry[1] !== null));
    forged.meta = new Map(entries.map(([id]) => [id, { clock: 1000, lastUpdated: 0 }]));
    const update = encodeAwarenessUpdate(forged, entries.map(([id]) => id));
    forged.destroy();
    if (sender.awareness) applyAwarenessUpdate(sender.awareness, update, "forged");
  }

  it("AC-1: peers get the heartbeat number and the stamped user, and no other field", async () => {
    const { peer, sender } = await pair();
    sender.awareness?.setLocalState({ heartbeat: 42, blob: "x".repeat(100_000), name: "Mallory", user: { id: "x", name: "Mallory" } });
    await expect.poll(() => states(peer).get(sender.document.clientID)).toEqual({ heartbeat: 42, user: VIC });
  });

  it.each([{ heartbeat: "x".repeat(1000) }, { heartbeat: { deep: true } }, { heartbeat: null }])(
    "AC-1: a heartbeat that is no number reaches no peer",
    async (state) => {
      const { peer, sender } = await pair();
      sender.awareness?.setLocalState(state);
      await settle();
      expect(states(peer).get(sender.document.clientID)).toEqual({ user: VIC });
    },
  );

  it("AC-2: a member cannot add clients, change another client, or remove one", async () => {
    const { peer, sender } = await pair();
    const peerId = peer.document.clientID;
    const third = await connect(peer.configuration.name, owner);
    third.setAwarenessField("heartbeat", 0);
    await expect.poll(() => states(third).has(peerId)).toBe(true);

    forge(sender, [[1, { heartbeat: 1 }], [2, { heartbeat: 2 }], [peerId, { heartbeat: 666 }]]);
    await settle();
    forge(sender, [[peerId, null]]);
    await settle();

    expect([...states(third).keys()].sort()).toEqual(
      [peerId, sender.document.clientID, third.document.clientID].sort(),
    );
    expect(states(third).get(peerId)).toEqual({ heartbeat: 0, user: OLIVE });
  });

  it("AC-3: a flood reaches peers at most 40 times and logs once, and the echo returns after the window", async () => {
    const { canvasId, peer, sender } = await pair();
    let relayed = 0;
    peer.awareness?.on("update", ({ updated }: { updated: number[] }) => {
      if (updated.includes(sender.document.clientID)) relayed += 1;
    });
    for (let beat = 1; beat <= 200; beat += 1) sender.setAwarenessField("heartbeat", beat);
    await settle();
    expect(relayed).toBeGreaterThan(0);
    expect(relayed).toBeLessThanOrEqual(40);
    expect(logs.filter((line) => line.event === "awareness-dropped" && line.canvasId === canvasId)).toEqual([
      { event: "awareness-dropped", canvasId, reason: "rate-limited" },
    ]);
    expect(sender.isSynced).toBe(true);

    clock += 10_001;
    sender.setAwarenessField("heartbeat", 999);
    await expect.poll(() => states(peer).get(sender.document.clientID)).toEqual({ heartbeat: 999, user: VIC });
  });

  it("AC-3: the filter passes 40 updates in 10 s and reports a steady flood once per window", () => {
    let at = 0;
    const floods: number[] = [];
    const filter = createAwarenessFilter({ now: () => at, onFlood: () => floods.push(at) });
    const connection = {};
    let passed = 0;
    for (; at < 20_000; at += 100) {
      const states = new Map<number, Record<string, unknown>>([[7, { heartbeat: at }]]);
      filter({ canvasId: "c", connection, subject: "s", name: "S", connections: [connection], states, removedClients: new Set() });
      passed += states.size;
    }
    expect(passed).toBe(80);
    expect(floods).toEqual([4000, 14_000]);
  });

  it("AC-2: the same person keeps a client id on a second connection, as after a lost link", async () => {
    const { canvasId, peer, sender } = await pair();
    const again = new Y.Doc();
    again.clientID = sender.document.clientID;
    const second = await connect(canvasId, viewer, again);
    for (let beat = 1; beat <= 5; beat += 1) second.setAwarenessField("heartbeat", beat);
    await expect.poll(() => states(peer).get(again.clientID)).toEqual({ heartbeat: 5, user: VIC });
  });
});
