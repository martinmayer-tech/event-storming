// 0000206 REQ-001 and REQ-004: the awareness hook relays cursors and edits, keeps them as locks, and
// the REST routes refuse a write on a held sticky (ADR-0209).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { LOCK_TIMEOUT_MS, addSticky } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createAwarenessFilter } from "../src/awarenessFilter";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "live-owner", email: "live-owner@example.com", emailVerified: true, username: "Olive" };
const editor: TestUser = { sub: "live-editor", email: "live-editor@example.com", emailVerified: true, username: "Eddie" };
const OLIVE = { id: "live-owner", name: "Olive" };

describe("req-001-awareness-hook (0000206): the filter", () => {
  function run(at: { now: number }, starts: number[] = []) {
    const filter = createAwarenessFilter({ now: () => at.now, onFlood: () => {}, onEditStart: (_connection, since) => starts.push(since) });
    const connection = {};
    const send = (state: Record<string, unknown> | null) => {
      const states = new Map<number, Record<string, unknown>>(state ? [[7, state]] : []);
      const removedClients = new Set<number>(state ? [] : [7]);
      filter({ canvasId: "c", connection, subject: "ana-sub", name: "Ana", connections: [connection], states, removedClients });
      return states.get(7);
    };
    return { filter, connection, send };
  }

  it("AC-1 and AC-2: keeps a checked cursor and edit, stamps the user and the start, and drops a bad field alone", () => {
    const at = { now: 1000 };
    const { send } = run(at);
    expect(send({ heartbeat: 1, cursor: { x: 5, y: 6 }, editing: { ids: ["S1"], mode: "edit" }, colour: "red" })).toEqual({
      heartbeat: 1,
      cursor: { x: 5, y: 6 },
      editing: { ids: ["S1"], mode: "edit", since: 1000 },
      user: { id: "ana-sub", name: "Ana" },
    });
    expect(send({ heartbeat: 2, cursor: { x: "5", y: 6 }, editing: { ids: ["<b>"], mode: "edit" } })).toEqual({
      heartbeat: 2,
      user: { id: "ana-sub", name: "Ana" },
    });
  });

  it("AC-2: the same stickies keep the time their edit began, and new ones take a new time", () => {
    const at = { now: 1000 };
    const starts: number[] = [];
    const { send } = run(at, starts);
    send({ editing: { ids: ["s1"], mode: "edit" } });
    at.now = 5000;
    expect(send({ heartbeat: 5, editing: { ids: ["S1"], mode: "drag" } })?.editing).toEqual({ ids: ["S1"], mode: "drag", since: 1000 });
    expect(send({ editing: { ids: ["s2"], mode: "edit" } })?.editing).toEqual({ ids: ["s2"], mode: "edit", since: 5000 });
    // The page hears each start once, so it can apply the same rule to its own edit.
    expect(starts).toEqual([1000, 5000]);
  });

  it("AC-4: a lock ends with the edit, a removed state, a release, or the timeout", () => {
    const at = { now: 0 };
    const { filter, connection, send } = run(at);
    send({ editing: { ids: ["s1"], mode: "edit" } });
    expect(filter.lockOf("c", "S1")).toMatchObject({ user: { name: "Ana" }, mode: "edit" });
    expect(filter.lockOf("other", "s1")).toBeNull();
    send({ heartbeat: 1 });
    expect(filter.lockOf("c", "s1")).toBeNull();

    send({ editing: { ids: ["s1"], mode: "edit" } });
    send(null);
    expect(filter.lockOf("c", "s1")).toBeNull();

    send({ editing: { ids: ["s1"], mode: "edit" } });
    filter.release("c", connection);
    expect(filter.lockOf("c", "s1")).toBeNull();

    send({ editing: { ids: ["s1"], mode: "edit" } });
    at.now = LOCK_TIMEOUT_MS;
    expect(filter.lockOf("c", "s1")).not.toBeNull();
    at.now = LOCK_TIMEOUT_MS + 1;
    expect(filter.lockOf("c", "s1")).toBeNull();
  });
});

describe("req-001 and req-004 (0000206): live locks over the sync server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let clock = Date.now();
  let counter = 0;
  const providers: HocuspocusProvider[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      now: () => clock,
      logger: () => {},
    });
  });
  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });
  afterAll(async () => {
    await server?.stop();
  });

  async function connect(canvasId: string, user: TestUser): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, document: new Y.Doc(), token: () => keys.sign(user) });
    providers.push(provider);
    await new Promise<void>((resolve) => provider.on("synced", () => resolve()));
    return provider;
  }

  async function call(user: TestUser, method: string, path: string, body?: unknown): Promise<Response> {
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers: { Authorization: `Bearer ${await keys.sign(user)}`, Origin: TEST_ORIGIN, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  /** The owner holds a sticky in a live edit, and an editor of the canvas watches. */
  async function held(
    listen: (holder: HocuspocusProvider) => void = () => {},
  ): Promise<{ canvasId: string; stickyId: string; holder: HocuspocusProvider; watcher: HocuspocusProvider }> {
    counter += 1;
    const canvasId = `live-locks-${counter}`;
    const holder = await connect(canvasId, owner);
    listen(holder);
    await server.accessStore.putInvite(canvasId, editor.email ?? "", "editor", owner.sub);
    const watcher = await connect(canvasId, editor);
    const stickyId = addSticky(holder.document, { text: "Order placed", x: 0, y: 0 }).id;
    holder.setAwarenessField("cursor", { x: 40, y: 50 });
    holder.setAwarenessField("editing", { ids: [stickyId], mode: "edit" });
    await expect.poll(() => (watcher.awareness?.getStates().get(holder.document.clientID) as { editing?: unknown })?.editing).toBeTruthy();
    return { canvasId, stickyId, holder, watcher };
  }

  it("REQ-001 AC-1 and AC-2: a peer gets the cursor, the edit with its start, and the verified name", async () => {
    const pushes: string[] = [];
    const { stickyId, holder, watcher } = await held((provider) => provider.on("stateless", ({ payload }: { payload: string }) => pushes.push(payload)));
    await expect.poll(() => pushes).toContain(JSON.stringify({ type: "edit-start", since: clock }));
    expect(watcher.awareness?.getStates().get(holder.document.clientID)).toEqual({
      cursor: { x: 40, y: 50 },
      editing: { ids: [stickyId], mode: "edit", since: clock },
      user: OLIVE,
    });
  });

  it("REQ-004 AC-1: another member's PATCH and DELETE on a held sticky answer 423 with the holder's name", async () => {
    const { canvasId, stickyId } = await held();
    const patch = await call(editor, "PATCH", `/api/v1/canvases/${canvasId}/stickies/${stickyId}`, { text: "Changed" });
    expect(patch.status).toBe(423);
    expect(await patch.json()).toEqual({ error: "sticky-locked", heldBy: "Olive" });
    const removal = await call(editor, "DELETE", `/api/v1/canvases/${canvasId}/stickies/${stickyId}`);
    expect(removal.status).toBe(423);
    // The holder's own REST call passes, so a person's script never fights their own page.
    expect((await call(owner, "PATCH", `/api/v1/canvases/${canvasId}/stickies/${stickyId}`, { text: "Mine" })).status).toBe(200);
  });

  it("REQ-001 AC-4: the lock ends when the edit ends, when the link closes, and after the timeout", async () => {
    const first = await held();
    const path = `/api/v1/canvases/${first.canvasId}/stickies/${first.stickyId}`;
    first.holder.setAwarenessField("editing", null);
    await expect.poll(async () => (await call(editor, "PATCH", path, { text: "After the edit" })).status).toBe(200);

    const second = await held();
    second.holder.destroy();
    const closed = `/api/v1/canvases/${second.canvasId}/stickies/${second.stickyId}`;
    await expect.poll(async () => (await call(editor, "PATCH", closed, { text: "After the link" })).status).toBe(200);

    const third = await held();
    clock += LOCK_TIMEOUT_MS + 1;
    const stale = `/api/v1/canvases/${third.canvasId}/stickies/${third.stickyId}`;
    expect((await call(editor, "PATCH", stale, { text: "After the timeout" })).status).toBe(200);
  });
});
