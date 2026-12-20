import pg from "pg";
import * as Y from "yjs";
import { HocuspocusProvider } from "@hocuspocus/provider";
import {
  CANVAS_ROOT,
  MAX_STICKY_NOTE_LENGTH,
  MAX_STICKY_TEXT_LENGTH,
  addSticky,
  listStickies,
  phaseOf,
  setPhase,
  stickiesOf,
  updateSticky,
} from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { INVALID_UPDATE_REASON, createUpdateCheck } from "../src/updateCheck";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const owner: TestUser = { sub: "check-owner", email: "check@example.com", emailVerified: true };
const TOO_LONG = "a".repeat(MAX_STICKY_TEXT_LENGTH + 100);
/** AC-3: the check adds less than 5 ms p95 per update. */
const P95_BUDGET_MS = 5;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitFor(condition: () => boolean | Promise<boolean>, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return true;
    await sleep(20);
  }
  return condition();
}

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  const value = sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)];
  if (value === undefined) throw new Error("no samples");
  return value;
}

/** A sticky map written in one transaction, with any field overridden. */
function rawSticky(doc: Y.Doc, fields: Record<string, unknown> = {}, key?: string): string {
  const id = key ?? crypto.randomUUID();
  const value = { id, kind: "command", text: "forged", x: 0, y: 0, createdAt: Date.now(), ...fields };
  stickiesOf(doc).set(id, new Y.Map<unknown>(Object.entries(value)));
  return id;
}

/** Canonical view of a canvas: its roots and its sorted stickies. */
function snapshot(doc: Y.Doc): string {
  const stickies = listStickies(doc).sort((a, b) => a.id.localeCompare(b.id));
  return JSON.stringify({ roots: [...doc.share.keys()].sort(), stickies });
}

interface ForgedCase {
  name: string;
  /** True when the forged change waits offline and reaches the server in SyncStep2. */
  offline?: boolean;
  forge: (doc: Y.Doc, existingId: string) => void;
}

const forgedCases: ForgedCase[] = [
  { name: "text of 600 characters", forge: (doc) => rawSticky(doc, { text: TOO_LONG }) },
  { name: "x of Infinity", forge: (doc) => rawSticky(doc, { x: Infinity }) },
  { name: "x of NaN", forge: (doc) => rawSticky(doc, { x: NaN }) },
  { name: "unknown kind", forge: (doc) => rawSticky(doc, { kind: "evil" }) },
  {
    name: "string instead of a sticky map",
    forge: (doc) => (stickiesOf(doc) as unknown as Y.Map<unknown>).set(crypto.randomUUID(), "plain"),
  },
  { name: "extra root map", forge: (doc) => doc.getMap("evil").set("a", 1) },
  { name: "extra root text", forge: (doc) => doc.getText("evil-text").insert(0, "x") },
  {
    name: "deleted text field of an existing sticky",
    forge: (doc, existingId) => stickiesOf(doc).get(existingId)?.delete("text"),
  },
  {
    name: "600-character edit of an existing sticky",
    forge: (doc, existingId) => stickiesOf(doc).get(existingId)?.set("text", TOO_LONG),
  },
  {
    name: "offline 600-character edit sent in SyncStep2",
    offline: true,
    forge: (doc, existingId) => stickiesOf(doc).get(existingId)?.set("text", TOO_LONG),
  },
];

/** Shared harness for the in-memory and the PostgreSQL servers. */
function harness(databaseUrl?: string) {
  const logEvents: LogEvent[] = [];
  const providers: HocuspocusProvider[] = [];
  let keys: TestKeys;
  let server: SyncServer;
  let counter = 0;

  async function start(): Promise<void> {
    keys ??= await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      ...(databaseUrl ? { databaseUrl } : {}),
      logger: (event) => {
        logEvents.push(event);
      },
    });
  }

  function freshCanvas(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  /** Opens a provider. `closes` collects every document close reason it gets. */
  function connect(canvasId: string, document = new Y.Doc()) {
    const closes: string[] = [];
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      document,
      token: () => keys.sign(owner),
      onClose: ({ event }) => {
        closes.push(event.reason);
      },
    });
    providers.push(provider);
    return { provider, doc: document, closes };
  }

  async function synced(provider: HocuspocusProvider): Promise<void> {
    if (await waitFor(() => provider.isSynced)) return;
    const canvasId = provider.configuration.name;
    const events = logEvents.filter((e) => e.canvasId === canvasId).map((e) => `${e.event} ${e.reason ?? ""}`.trim());
    throw new Error(`provider did not sync. Server events: ${events.join(", ") || "none"}`);
  }

  /** A fresh client syncs only the server copy, so its view is the live document. */
  async function liveView(canvasId: string): Promise<string> {
    const observer = connect(canvasId);
    await synced(observer.provider);
    const view = snapshot(observer.doc);
    observer.provider.destroy();
    return view;
  }

  function refusals(canvasId: string): LogEvent[] {
    return logEvents.filter((e) => e.event === "update-refused" && e.canvasId === canvasId);
  }

  function destroyProviders(): void {
    while (providers.length > 0) providers.pop()?.destroy();
  }

  /**
   * Runs one forged case: a peer and the forged client share a canvas.
   * Returns the canvas id, the peer, and the view before the forged update.
   */
  async function runForgedCase(forged: ForgedCase) {
    const canvasId = freshCanvas("forged");
    const honest = connect(canvasId);
    const peer = connect(canvasId);
    await Promise.all([synced(honest.provider), synced(peer.provider)]);
    const existing = addSticky(honest.doc, { text: "honest", x: 1, y: 1 });
    expect(await waitFor(() => listStickies(peer.doc).length === 1)).toBe(true);
    const before = snapshot(peer.doc);

    const forgedDoc = new Y.Doc();
    if (forged.offline) {
      Y.applyUpdate(forgedDoc, Y.encodeStateAsUpdate(peer.doc));
      forged.forge(forgedDoc, existing.id);
    }
    const attacker = connect(canvasId, forgedDoc);
    if (!forged.offline) {
      await synced(attacker.provider);
      forged.forge(attacker.doc, existing.id);
    }

    expect(await waitFor(() => attacker.closes.includes(INVALID_UPDATE_REASON))).toBe(true);
    expect(refusals(canvasId)).toHaveLength(1);
    // Give a wrongly applied update time to reach the peer.
    await sleep(200);
    expect(snapshot(peer.doc)).toBe(before);
    expect(await liveView(canvasId)).toBe(before);
    return { canvasId, honest, peer, attacker, before };
  }

  return {
    logEvents,
    start,
    stop: async () => server?.stop(),
    connect,
    synced,
    liveView,
    refusals,
    freshCanvas,
    destroyProviders,
    runForgedCase,
  };
}

describe("req-004 update check over WebSocket (U3)", () => {
  const h = harness();

  beforeAll(async () => {
    await h.start();
  });

  afterEach(() => {
    h.destroyProviders();
  });

  afterAll(async () => {
    await h.stop();
  });

  it.each(forgedCases)("AC-1: $name gets invalid-update and changes nothing", async (forged) => {
    const { canvasId } = await h.runForgedCase(forged);
    const refusal = h.refusals(canvasId)[0] ?? {};
    expect(refusal).toMatchObject({ event: "update-refused", canvasId, reason: INVALID_UPDATE_REASON });
    expect(typeof refusal.rule).toBe("string");
    // The log line never carries sticky text.
    expect(JSON.stringify(refusal)).not.toContain("aaaaaaaaaa");
  });

  it("AC-1: a valid edit after a refusal still reaches every peer", async () => {
    const { canvasId, honest, peer } = await h.runForgedCase(forgedCases[0] as ForgedCase);
    const later = h.connect(canvasId);
    await h.synced(later.provider);
    const added = addSticky(honest.doc, { text: "after the refusal", x: 5, y: 5 });
    expect(await waitFor(() => stickiesOf(peer.doc).has(added.id))).toBe(true);
    expect(updateSticky(peer.doc, added.id, { x: 50 })).toBe(true);
    for (const client of [honest, peer, later]) {
      expect(
        await waitFor(() => listStickies(client.doc).some((s) => s.id === added.id && s.x === 50)),
      ).toBe(true);
    }
    expect(h.refusals(canvasId)).toHaveLength(1);
  });
});

/** A forged write to the canvas root or a sticky note (0000010 REQ-001 AC-3, REQ-003 AC-2). */
interface CanvasCase {
  name: string;
  forge: (doc: Y.Doc, existingId: string) => void;
}

const canvasCases: CanvasCase[] = [
  { name: "phase storming", forge: (doc) => doc.getMap(CANVAS_ROOT).set("phase", "storming") },
  { name: "colour key in the canvas root", forge: (doc) => doc.getMap(CANVAS_ROOT).set("colour", "red") },
  { name: "new root notes", forge: (doc) => doc.getMap("notes").set("a", 1) },
  {
    name: "list content in the canvas root",
    forge: (doc) => {
      // A fresh document holds no canvas map, so the forger can define the root as an array.
      const forged = new Y.Doc();
      forged.getArray(CANVAS_ROOT).insert(0, ["big-picture"]);
      Y.applyUpdate(doc, Y.encodeStateAsUpdate(forged));
    },
  },
  {
    name: "note of 501 characters",
    forge: (doc, existingId) => stickiesOf(doc).get(existingId)?.set("note", "n".repeat(MAX_STICKY_NOTE_LENGTH + 1)),
  },
  { name: "note of type number", forge: (doc, existingId) => stickiesOf(doc).get(existingId)?.set("note", 7) },
];

describe("0000010 req-001 and req-003: the update check reads the canvas root and notes (U2)", () => {
  const h = harness();

  beforeAll(async () => {
    await h.start();
  });

  afterEach(() => {
    h.destroyProviders();
  });

  afterAll(async () => {
    await h.stop();
  });

  /** An editor sets Process Modelling and adds a sticky with a note. A peer sees both. */
  async function seededCanvas() {
    const canvasId = h.freshCanvas("canvas-root");
    const honest = h.connect(canvasId);
    const peer = h.connect(canvasId);
    await Promise.all([h.synced(honest.provider), h.synced(peer.provider)]);
    setPhase(honest.doc, "process-modelling");
    const existing = addSticky(honest.doc, { text: "Order placed", note: "Runs on Kafka", x: 1, y: 1 });
    expect(
      await waitFor(() => phaseOf(peer.doc) === "process-modelling" && listStickies(peer.doc).length === 1),
    ).toBe(true);
    return { canvasId, honest, peer, existing };
  }

  function view(doc: Y.Doc): string {
    return JSON.stringify({ phase: phaseOf(doc), stickies: listStickies(doc), roots: [...doc.share.keys()].sort() });
  }

  it.each(canvasCases)("REQ-001 AC-3, REQ-003 AC-2: $name gets invalid-update and changes nothing", async (forged) => {
    const { canvasId, peer, existing } = await seededCanvas();
    const before = view(peer.doc);
    const attacker = h.connect(canvasId);
    await h.synced(attacker.provider);
    forged.forge(attacker.doc, existing.id);

    expect(await waitFor(() => attacker.closes.includes(INVALID_UPDATE_REASON))).toBe(true);
    expect(h.refusals(canvasId)).toHaveLength(1);
    await sleep(200);
    expect(view(peer.doc)).toBe(before);
    expect(phaseOf(peer.doc)).toBe("process-modelling");
    expect(listStickies(peer.doc)[0]?.note).toBe("Runs on Kafka");
    // The log line never carries the note.
    expect(JSON.stringify(h.refusals(canvasId))).not.toContain("nnnnnnnnnn");
  });

  it("REQ-001 AC-3, REQ-003 AC-2: phase software-design and a 500-character note pass and reach the peer", async () => {
    const { canvasId, honest, peer, existing } = await seededCanvas();
    const longNote = "<b>x</b>".padEnd(MAX_STICKY_NOTE_LENGTH, "n");
    setPhase(honest.doc, "software-design");
    expect(updateSticky(honest.doc, existing.id, { note: longNote })).toBe(true);
    expect(
      await waitFor(
        () => phaseOf(peer.doc) === "software-design" && listStickies(peer.doc)[0]?.note === longNote,
      ),
    ).toBe(true);
    expect(updateSticky(honest.doc, existing.id, { note: "" })).toBe(true);
    expect(await waitFor(() => stickiesOf(peer.doc).get(existing.id)?.has("note") === false)).toBe(true);
    expect(h.refusals(canvasId)).toEqual([]);
    expect(honest.closes).not.toContain(INVALID_UPDATE_REASON);
  });
});

describe("req-004 update check hooks (U3)", () => {
  const logEvents: LogEvent[] = [];
  const connection = { readOnly: false };

  /** Captures the update one change makes on a writer document. */
  function captureUpdate(doc: Y.Doc, change: () => void): Uint8Array {
    let captured: Uint8Array | undefined;
    const capture = (update: Uint8Array) => {
      captured = captured ? Y.mergeUpdates([captured, update]) : update;
    };
    doc.on("update", capture);
    change();
    doc.off("update", capture);
    if (!captured) throw new Error("change made no update");
    return captured;
  }

  beforeEach(() => {
    logEvents.length = 0;
  });

  it("AC-1: an update that waits on a missing change is refused (security findings S-001, S-002)", async () => {
    const check = createUpdateCheck({ log: (event) => logEvents.push(event) });
    const live = new Y.Doc();
    await check.afterLoadDocument({ documentName: "pending", document: live });
    const writer = new Y.Doc();
    const id = crypto.randomUUID();
    const first = captureUpdate(writer, () => rawSticky(writer, {}, id));
    const second = captureUpdate(writer, () => stickiesOf(writer).get(id)?.set("text", TOO_LONG));
    const forbiddenRoot = captureUpdate(writer, () => writer.getText("evil").insert(0, "x".repeat(1000)));

    const sync = (payload: Uint8Array) =>
      check.beforeSync({ type: 2, payload, documentName: "pending", document: live, connection });
    // Each update waits on "first", which the server never received.
    await expect(sync(second)).rejects.toEqual({ reason: INVALID_UPDATE_REASON });
    await expect(sync(forbiddenRoot)).rejects.toEqual({ reason: INVALID_UPDATE_REASON });
    // The valid gap filler alone still passes, and nothing pending reached the shadow.
    await expect(sync(first)).resolves.toBeUndefined();
    Y.applyUpdate(live, first);
    expect(stickiesOf(live).get(id)?.get("text")).toBe("forged");
    expect(live.store.pendingStructs).toBeNull();
    expect(logEvents).toEqual([
      expect.objectContaining({ event: "update-refused", canvasId: "pending", rule: "update waits on missing changes" }),
      expect.objectContaining({ event: "update-refused", canvasId: "pending", rule: "update waits on missing changes" }),
    ]);
  });

  it("AC-1: checkUpdate checks a REST change on the same shadow", async () => {
    const check = createUpdateCheck({ log: (event) => logEvents.push(event) });
    const live = new Y.Doc();
    await check.afterLoadDocument({ documentName: "rest", document: live });
    const writer = new Y.Doc();
    let keptId = "";
    const good = captureUpdate(writer, () => {
      keptId = addSticky(writer, { text: "ok", x: 1, y: 2 }).id;
    });
    expect(check.checkUpdate("rest", good)).toBeNull();
    Y.applyUpdate(live, good);
    // A second writer, so the later move does not wait on the refused change.
    const forger = new Y.Doc();
    const bad = captureUpdate(forger, () => rawSticky(forger, { y: -Infinity }));
    expect(check.checkUpdate("rest", bad)).toBe("y is not a finite number");
    // The rebuilt shadow still holds the good sticky and passes a later valid change.
    const move = captureUpdate(writer, () => updateSticky(writer, keptId, { x: 9 }));
    expect(check.checkUpdate("rest", move)).toBeNull();
    expect(() => check.checkUpdate("unknown-canvas", good)).toThrow();
  });

  it("drops the shadow when the canvas unloads, and skips read-only connections", async () => {
    const check = createUpdateCheck({ log: (event) => logEvents.push(event) });
    const live = new Y.Doc();
    await check.afterLoadDocument({ documentName: "unload", document: live });
    expect(check.loadedCanvases()).toEqual(["unload"]);
    const writer = new Y.Doc();
    const bad = captureUpdate(writer, () => rawSticky(writer, { text: TOO_LONG }));
    await expect(
      check.beforeSync({ type: 2, payload: bad, documentName: "unload", document: live, connection: { readOnly: true } }),
    ).resolves.toBeUndefined();
    await check.afterUnloadDocument({ documentName: "unload" });
    expect(check.loadedCanvases()).toEqual([]);
  });

  it("0000111 REQ-001 AC-1: an item that hides several values is refused over REST and Yjs (ADR-0127)", async () => {
    const check = createUpdateCheck({ log: (event) => logEvents.push(event) });
    const live = new Y.Doc();
    const id = addSticky(live, { text: "ok", x: 0, y: 0 }).id;
    setPhase(live, "big-picture");
    await check.afterLoadDocument({ documentName: "hidden", document: live });
    const before = Y.encodeStateAsUpdate(live);
    /** Writes one multi-value item into a copy of the live canvas, as a forged update does. */
    const forge = (pick: (doc: Y.Doc) => Y.Map<unknown>, key: string, content: Y.ContentAny | Y.ContentString) => {
      const writer = new Y.Doc();
      Y.applyUpdate(writer, before);
      const map = pick(writer);
      return captureUpdate(writer, () =>
        writer.transact((tr) => {
          const left = map._map.get(key) ?? null;
          const itemId = Y.createID(writer.clientID, Y.getState(writer.store, writer.clientID));
          new Y.Item(itemId, left, left?.lastId ?? null, null, null, map, key, content).integrate(tr, 0);
        }),
      );
    };
    const big = "X".repeat(100_000);
    const sticky = (doc: Y.Doc) => stickiesOf(doc).get(id) as Y.Map<unknown>;
    const text = forge(sticky, "text", new Y.ContentAny([big, "ok"]));
    const chars = forge(sticky, "text", new Y.ContentString(`${big}k`));
    const phase = forge((doc) => doc.getMap(CANVAS_ROOT), "phase", new Y.ContentAny([big, "software-design"]));

    expect(check.checkUpdate("hidden", text)).toBe("field text holds more than one value");
    expect(check.checkUpdate("hidden", chars)).toBe("field text holds more than one value");
    expect(check.checkUpdate("hidden", phase)).toBe("canvas key phase holds more than one value");
    await expect(
      check.beforeSync({ type: 2, payload: text, documentName: "hidden", document: live, connection }),
    ).rejects.toEqual({ reason: INVALID_UPDATE_REASON });
    expect(Y.encodeStateAsUpdate(live)).toEqual(before);
    expect(phaseOf(live)).toBe("big-picture");
  });

  it("0000113 REQ-001 AC-1: list content inside a sticky map is refused over REST and Yjs (ADR-0129)", async () => {
    const check = createUpdateCheck({ log: (event) => logEvents.push(event) });
    const live = new Y.Doc();
    const id = addSticky(live, { text: "ok", x: 0, y: 0 }).id;
    await check.afterLoadDocument({ documentName: "listed", document: live });
    const before = Y.encodeStateAsUpdate(live);
    /** Writes one item with no key into the sticky map, as a forged update does. */
    const forge = (content: Y.ContentAny | Y.ContentString | Y.ContentBinary) => {
      const writer = new Y.Doc();
      Y.applyUpdate(writer, before);
      const map = stickiesOf(writer).get(id) as Y.Map<unknown>;
      return captureUpdate(writer, () =>
        writer.transact((tr) => {
          const itemId = Y.createID(writer.clientID, Y.getState(writer.store, writer.clientID));
          new Y.Item(itemId, null, null, map._start, map._start?.id ?? null, map, null, content).integrate(tr, 0);
        }),
      );
    };
    const big = "X".repeat(100_000);
    for (const content of [
      new Y.ContentString(big),
      new Y.ContentAny([big]),
      new Y.ContentBinary(new Uint8Array(100_000)),
    ]) {
      expect(check.checkUpdate("listed", forge(content))).toBe("sticky holds list content");
    }
    await expect(
      check.beforeSync({ type: 2, payload: forge(new Y.ContentString(big)), documentName: "listed", document: live, connection }),
    ).rejects.toEqual({ reason: INVALID_UPDATE_REASON });
    expect(Y.encodeStateAsUpdate(live)).toEqual(before);
  });

  it("AC-3: the hook takes under 5 ms at p95 over 200 updates at 2,000 stickies", async () => {
    const check = createUpdateCheck({ log: (event) => logEvents.push(event) });
    const live = new Y.Doc();
    const ids: string[] = [];
    live.transact(() => {
      // Old data stored before this row: one sticky with 600 characters.
      rawSticky(live, { text: TOO_LONG });
      for (let i = 0; i < 2000; i++) ids.push(addSticky(live, { text: `note ${i}`, x: i, y: i }).id);
    });
    const loadStart = performance.now();
    await check.afterLoadDocument({ documentName: "bench", document: live });
    const loadMs = performance.now() - loadStart;
    const writer = new Y.Doc();
    Y.applyUpdate(writer, Y.encodeStateAsUpdate(live));

    const samples: number[] = [];
    for (let i = 0; i < 220; i++) {
      const target = ids[i];
      if (target === undefined) throw new Error("missing sticky");
      const update = captureUpdate(writer, () => {
        if (i % 2 === 0) updateSticky(writer, target, { x: i * 3, text: `moved ${i}` });
        else addSticky(writer, { text: `new ${i}`, x: i, y: 0 });
      });
      const t0 = performance.now();
      await check.beforeSync({ type: 2, payload: update, documentName: "bench", document: live, connection });
      const elapsed = performance.now() - t0;
      Y.applyUpdate(live, update);
      // The first 20 updates warm the JIT.
      if (i >= 20) samples.push(elapsed);
    }
    const p50 = percentile(samples, 0.5);
    const p95 = percentile(samples, 0.95);
    console.info(
      `req-004 AC-3 hook cost at 2,001 stickies: p50 ${p50.toFixed(3)} ms, p95 ${p95.toFixed(3)} ms, ` +
        `max ${Math.max(...samples).toFixed(3)} ms, n ${samples.length}, shadow build ${loadMs.toFixed(1)} ms`,
    );
    expect(samples).toHaveLength(200);
    expect(p95).toBeLessThan(P95_BUDGET_MS);
    expect(logEvents).toEqual([]);
    expect(stickiesOf(live).size).toBe(2001 + 110);
  });
});

describeWithDatabase("req-004 update check with stored state (U3)", () => {
  const url = testDatabaseUrl ?? "";
  const h = harness(url);
  let pool: pg.Pool;

  async function storedView(canvasId: string): Promise<string | null> {
    const result = await pool.query<{ state: Buffer }>(
      "select state from canvas_documents where canvas_id = $1",
      [canvasId],
    );
    const state = result.rows[0]?.state;
    if (!state) return null;
    const doc = new Y.Doc();
    doc.getMap("stickies");
    Y.applyUpdate(doc, state);
    return snapshot(doc);
  }

  beforeAll(async () => {
    await resetDatabase(url);
    pool = new pg.Pool({ connectionString: url });
    await h.start();
  });

  afterEach(() => {
    h.destroyProviders();
  });

  afterAll(async () => {
    await h.stop();
    await pool?.end();
  });

  it.each(forgedCases)("AC-1: $name leaves the stored state unchanged", async (forged) => {
    const { canvasId, before } = await h.runForgedCase(forged);
    // The store debounce is 500 ms, with at most 2 s.
    await sleep(2500);
    // A paused database can hold the last good state back, but never store the forged one.
    expect(await waitFor(async () => (await storedView(canvasId)) === before)).toBe(true);
  });

  it("AC-3: a canvas with old bad data loads and 200 valid updates to other stickies apply", { timeout: 120000 }, async () => {
    const canvasId = h.freshCanvas("old-data");
    const stored = new Y.Doc();
    const ids: string[] = [];
    let badId = "";
    stored.transact(() => {
      badId = rawSticky(stored, { text: TOO_LONG });
      for (let i = 0; i < 2000; i++) ids.push(addSticky(stored, { text: `note ${i}`, x: i, y: i }).id);
    });
    await pool.query("insert into canvas_documents (canvas_id, state) values ($1, $2)", [
      canvasId,
      Buffer.from(Y.encodeStateAsUpdate(stored)),
    ]);

    const writer = h.connect(canvasId);
    const peer = h.connect(canvasId);
    await Promise.all([h.synced(writer.provider), h.synced(peer.provider)]);
    expect(stickiesOf(peer.doc).get(badId)?.get("text")).toBe(TOO_LONG);
    expect(listStickies(peer.doc)).toHaveLength(2001);

    ids.slice(0, 200).forEach((id, i) => updateSticky(writer.doc, id, { x: 10000 + i }));
    const applied = () => ids.slice(0, 200).every((id, i) => stickiesOf(peer.doc).get(id)?.get("x") === 10000 + i);
    expect(await waitFor(applied)).toBe(true);
    expect(h.refusals(canvasId)).toEqual([]);
    expect(writer.closes).not.toContain(INVALID_UPDATE_REASON);
  });
});
