// 0000208: the page names the restore epoch of its board, and a restore refusal reloads it (ADR-0214).
import { addSticky } from "@event-storming/board-model";
import { WebSocketStatus } from "@hocuspocus/provider";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { createLocalStore, type CreatePersistence, type IdbFactoryLike, type LocalStore, type PersistenceLike } from "../src/localStore";
import { FIRST_EPOCH, parseEpochPush, presentedEpoch, RESTORED_NOTICE_KEY, RESTORED_REASON, withEpoch } from "../src/restoreEpoch";
import { openCanvas, type CanvasSession, type ProviderConfig, type ProviderLike } from "../src/session";

const SUBJECT = "alice@example.com/1";
const NAME = "es-canvas:alice%40example.com%2F1:canvas-a";

/** A stand-in for IndexedDB: database name to stored updates and the custom store. */
type Disk = Map<string, { updates: Uint8Array[]; custom: Map<string, string> }>;

/** Mimics y-indexeddb: loads stored updates into the document, then stores each new update. */
function stubPersistence(disk: Disk): CreatePersistence {
  return (name, doc) => {
    const database = disk.get(name) ?? { updates: [], custom: new Map<string, string>() };
    disk.set(name, database);
    let destroyed = false;
    const persistence: PersistenceLike = {
      whenSynced: Promise.resolve().then(() => {
        Y.transact(doc, () => database.updates.forEach((update) => Y.applyUpdate(doc, update)), persistence, false);
        database.updates.push(Y.encodeStateAsUpdate(doc));
      }),
      get: async (key) => database.custom.get(key),
      set: async (key, value) => database.custom.set(key, value),
      destroy: async () => {
        destroyed = true;
        doc.off("update", store);
      },
    };
    const store = (update: Uint8Array, origin: unknown) => {
      if (!destroyed && origin !== persistence && disk.get(name) === database) database.updates.push(update);
    };
    doc.on("update", store);
    return persistence;
  };
}

function stubIndexedDB(disk: Disk, options: { listable?: boolean } = {}): IdbFactoryLike {
  const factory: IdbFactoryLike = {
    deleteDatabase(name: string) {
      const request = { onsuccess: null, onerror: null } as {
        onsuccess: (() => void) | null;
        onerror: (() => void) | null;
      };
      setTimeout(() => {
        disk.delete(name);
        request.onsuccess?.();
      }, 0);
      return request as unknown as IDBOpenDBRequest;
    },
  };
  if (options.listable !== false) {
    factory.databases = async () => [...disk.keys()].map((name) => ({ name, version: 1 }));
  }
  return factory;
}

type StubProvider = ProviderLike & { config: ProviderConfig; urls: string[] };

const sessions: CanvasSession[] = [];
afterEach(() => {
  while (sessions.length > 0) sessions.pop()?.destroy();
});

function storeFor(disk: Disk): LocalStore {
  const store = createLocalStore(SUBJECT, "canvas-a", { createPersistence: stubPersistence(disk), indexedDB: stubIndexedDB(disk) });
  if (!store) throw new Error("expected a store");
  return store;
}

async function open(store: LocalStore | null, onRestored = vi.fn()) {
  let created: StubProvider | undefined;
  const session = await openCanvas("canvas-a", "ws://sync.test", async () => "token-a", store, {
    target: new EventTarget(),
    isOnline: () => true,
    onRestored,
    createProvider(config) {
      const urls = [config.url];
      created = {
        config,
        urls,
        connect: vi.fn(async () => {}),
        disconnect: vi.fn(() => {}),
        authenticate: vi.fn(async () => {}),
        setAwarenessField: vi.fn(),
        setUrl: (url) => urls.push(url),
        destroy: vi.fn(() => {}),
      };
      return created;
    },
  });
  sessions.push(session);
  if (!created) throw new Error("expected a provider");
  return { session, provider: created, onRestored };
}

function syncWithEpoch(provider: StubProvider, epoch: string): void {
  provider.config.onStatus({ status: WebSocketStatus.Connected });
  provider.config.onAuthenticated({ scope: "read-write" });
  provider.config.onSynced?.({ state: true });
  provider.config.onStateless?.({ payload: JSON.stringify({ type: "epoch", epoch }) });
}

describe("0000208 the restore epoch on the page", () => {
  it("names no epoch for an empty board, then names and stores the one the server pushes", async () => {
    const disk: Disk = new Map();
    const { provider } = await open(storeFor(disk));
    expect(provider.urls).toEqual(["ws://sync.test"]);
    syncWithEpoch(provider, "E1");
    expect(provider.urls.at(-1)).toBe("ws://sync.test/?epoch=E1");
    await vi.waitFor(() => expect(disk.get(NAME)?.custom.get("epoch")).toBe("E1"));
  });

  it("names the epoch of the local copy on its first connection", async () => {
    const disk: Disk = new Map();
    const first = await open(storeFor(disk));
    addSticky(first.session.doc, { text: "kept", x: 0, y: 0 });
    syncWithEpoch(first.provider, "E1");
    await vi.waitFor(() => expect(disk.get(NAME)?.custom.get("epoch")).toBe("E1"));
    sessions.pop()?.destroy();
    const again = await open(storeFor(disk));
    expect(again.provider.urls[0]).toBe("ws://sync.test/?epoch=E1");
  });

  it("names the first epoch for a board from a copy that stored none", async () => {
    const disk: Disk = new Map();
    const first = await open(storeFor(disk));
    addSticky(first.session.doc, { text: "from an older page", x: 0, y: 0 });
    first.provider.config.onStatus({ status: WebSocketStatus.Connected });
    first.provider.config.onAuthenticated({ scope: "read-write" });
    first.provider.config.onSynced?.({ state: true });
    // No epoch push came, so the next connection must still name one.
    expect(first.provider.urls.at(-1)).toBe(`ws://sync.test/?epoch=${FIRST_EPOCH}`);
    await vi.waitFor(() => expect(disk.get(NAME)?.custom.get("role")).toBeDefined());
    sessions.pop()?.destroy();
    const again = await open(storeFor(disk));
    expect(again.provider.urls[0]).toBe(`ws://sync.test/?epoch=${FIRST_EPOCH}`);
  });

  it("on a restore refusal, stops, deletes the local copy, and only then reloads", async () => {
    const disk: Disk = new Map();
    const first = await open(storeFor(disk));
    addSticky(first.session.doc, { text: "removed by the restore", x: 0, y: 0 });
    syncWithEpoch(first.provider, "E1");
    await vi.waitFor(() => expect(disk.get(NAME)?.custom.get("epoch")).toBe("E1"));
    sessions.pop()?.destroy();

    const onRestored = vi.fn(() => expect(disk.has(NAME)).toBe(false));
    const stale = await open(storeFor(disk), onRestored);
    stale.provider.config.onAuthenticationFailed({ reason: RESTORED_REASON });
    expect(stale.provider.disconnect).toHaveBeenCalled();
    await vi.waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1));
    // A late sync may not write a new copy of the old board.
    stale.provider.config.onSynced?.({ state: true });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(disk.has(NAME)).toBe(false);
  });

  it("reloads on a restore refusal without a local store", async () => {
    const { provider, onRestored } = await open(null);
    provider.config.onAuthenticationFailed({ reason: RESTORED_REASON });
    await vi.waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1));
  });

  it("flags the restore in sessionStorage before the reload, so the next load shows the notice", async () => {
    window.sessionStorage.clear();
    const onRestored = vi.fn(() => expect(window.sessionStorage.getItem(RESTORED_NOTICE_KEY)).toBe("canvas-a"));
    const { provider } = await open(null, onRestored);
    expect(window.sessionStorage.getItem(RESTORED_NOTICE_KEY)).toBeNull();
    provider.config.onAuthenticationFailed({ reason: RESTORED_REASON });
    await vi.waitFor(() => expect(onRestored).toHaveBeenCalledTimes(1));
    window.sessionStorage.clear();
  });

  it("reads only a well-formed epoch push", () => {
    expect(parseEpochPush('{"type":"epoch","epoch":"20261230T101500Z-from-20261220T030000Z"}')).toBe("20261230T101500Z-from-20261220T030000Z");
    expect(parseEpochPush('{"type":"epoch","epoch":"a b"}')).toBeNull();
    expect(parseEpochPush(`{"type":"epoch","epoch":"${"x".repeat(65)}"}`)).toBeNull();
    expect(parseEpochPush('{"type":"epoch","epoch":7}')).toBeNull();
    expect(parseEpochPush('{"type":"self"}')).toBeNull();
  });

  it("adds the epoch to the sync URL and keeps its path", () => {
    expect(withEpoch("wss://sync.example.com", null)).toBe("wss://sync.example.com");
    expect(withEpoch("wss://sync.example.com/sync", "E1")).toBe("wss://sync.example.com/sync?epoch=E1");
    const doc = new Y.Doc();
    expect(presentedEpoch(doc, null)).toBeNull();
    addSticky(doc, { text: "a", x: 0, y: 0 });
    expect(presentedEpoch(doc, null)).toBe(FIRST_EPOCH);
    expect(presentedEpoch(doc, "E1")).toBe("E1");
  });
});
