import { addSticky, listStickies } from "@event-storming/board-model";
import { WebSocketStatus } from "@hocuspocus/provider";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import {
  clearLocalCopies,
  createLocalStore,
  signOutInOrder,
  databaseName,
  subjectFromToken,
  type CreatePersistence,
  type IdbFactoryLike,
  type LocalStore,
  type PersistenceLike,
} from "../src/localStore";
import { openCanvas, type CanvasSession, type ProviderConfig, type ProviderLike } from "../src/session";

const SUBJECT = "alice@example.com/1";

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

interface Opened {
  session: CanvasSession;
  provider: ProviderLike & { config: ProviderConfig };
  /** The stickies in the document when the provider was created. */
  stickiesAtConnect: string[];
}

const sessions: CanvasSession[] = [];

afterEach(() => {
  while (sessions.length > 0) sessions.pop()?.destroy();
});

async function open(store: LocalStore | null): Promise<Opened> {
  let created: Opened["provider"] | undefined;
  let stickiesAtConnect: string[] = [];
  const session = await openCanvas("canvas-a", "ws://sync.test", async () => "token-a", store, {
    target: new EventTarget(),
    isOnline: () => true,
    createProvider(config) {
      stickiesAtConnect = listStickies(config.document).map((sticky) => sticky.text);
      created = {
        config,
        connect: vi.fn(async () => {}),
        disconnect: vi.fn(() => {}),
        authenticate: vi.fn(async () => {}),
        setAwarenessField: vi.fn(),
        destroy: vi.fn(() => {}),
      };
      return created;
    },
  });
  sessions.push(session);
  if (!created) throw new Error("expected a provider");
  return { session, provider: created, stickiesAtConnect };
}

/** Signs in with a role and syncs once, so the session writes the local copy. */
async function syncOnce(opened: Opened, scope: "read-write" | "readonly", disk: Disk, name: string) {
  opened.provider.config.onStatus({ status: WebSocketStatus.Connected });
  opened.provider.config.onAuthenticated({ scope });
  opened.provider.config.onSynced?.({ state: true });
  await vi.waitFor(() => expect(disk.get(name)?.custom.get("role")).toBeDefined());
}

function storeFor(disk: Disk, canvasId = "canvas-a"): LocalStore {
  const store = createLocalStore(SUBJECT, canvasId, {
    createPersistence: stubPersistence(disk),
    indexedDB: stubIndexedDB(disk),
  });
  if (!store) throw new Error("expected a store");
  return store;
}

describe("req-002 local copy naming", () => {
  it("names the database es-canvas:{subject}:{canvasId} with an encoded subject", () => {
    expect(databaseName(SUBJECT, "canvas-a")).toBe("es-canvas:alice%40example.com%2F1:canvas-a");
    expect(storeFor(new Map()).databaseName).toBe("es-canvas:alice%40example.com%2F1:canvas-a");
  });

  it("reads the subject from the access token", () => {
    const payload = btoa(JSON.stringify({ sub: SUBJECT })).replace(/=+$/, "");
    expect(subjectFromToken(`header.${payload}.signature`)).toBe(SUBJECT);
    expect(subjectFromToken("not-a-token")).toBeNull();
    expect(subjectFromToken("a.%%%.c")).toBeNull();
  });

  it("0000104 REQ-001 AC-1: reads a non-ASCII subject as UTF-8 (ADR-0120)", () => {
    const token = (sub: string) => {
      const bytes = new TextEncoder().encode(JSON.stringify({ sub }));
      const payload = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      return `header.${payload}.signature`;
    };
    for (const sub of ["jösé", "用户-42", "é".repeat(200)]) {
      expect(subjectFromToken(token(sub))).toBe(sub);
    }
    expect(subjectFromToken(token("é".repeat(256)))).toBeNull();
  });

  it("0000108 REQ-001 AC-2: counts the subject in code points, as the server does (ADR-0124)", () => {
    const token = (sub: string) => {
      const bytes = new TextEncoder().encode(JSON.stringify({ sub }));
      const payload = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      return `header.${payload}.signature`;
    };
    expect(subjectFromToken(token("\u{1F600}".repeat(255)))).toBe("\u{1F600}".repeat(255));
    expect(subjectFromToken(token("\u{1F600}".repeat(256)))).toBeNull();
  });
});

describe("req-002 unsynced edits survive a reload", () => {
  it("AC-1: writes no local copy before the first sync with the server", async () => {
    const disk: Disk = new Map();
    const { provider } = await open(storeFor(disk));
    provider.config.onAuthenticated({ scope: "read-write" });
    expect(disk.size).toBe(0);
    provider.config.onSynced?.({ state: false });
    expect(disk.size).toBe(0);
  });

  it("AC-1: loads unsynced edits into the new document before the provider connects", async () => {
    const disk: Disk = new Map();
    const name = databaseName(SUBJECT, "canvas-a");
    const first = await open(storeFor(disk));
    await syncOnce(first, "read-write", disk, name);
    first.provider.config.onStatus({ status: WebSocketStatus.Disconnected });
    addSticky(first.session.doc, { text: "Order placed", x: 0, y: 0 });
    first.session.destroy();

    const reloaded = await open(storeFor(disk));
    expect(reloaded.stickiesAtConnect).toEqual(["Order placed"]);
    expect(reloaded.provider.config.document).toBe(reloaded.session.doc);
  });
});

describe("req-002 offline load and the last known role", () => {
  async function reloadWith(scope: "read-write" | "readonly" | null, role?: string) {
    const disk: Disk = new Map();
    const name = databaseName(SUBJECT, "canvas-a");
    const first = await open(storeFor(disk));
    if (scope) {
      await syncOnce(first, scope, disk, name);
    } else {
      first.provider.config.onSynced?.({ state: true });
      await vi.waitFor(() => expect(disk.has(name)).toBe(true));
    }
    addSticky(first.session.doc, { text: "Local", x: 0, y: 0 });
    first.session.destroy();
    if (role) disk.get(name)?.custom.set("role", role);
    // The server stays unreachable, so the provider never authenticates.
    return open(storeFor(disk));
  }

  it("AC-2: a last known editor sees the local copy and may edit it", async () => {
    const { session, stickiesAtConnect } = await reloadWith("read-write");
    expect(stickiesAtConnect).toEqual(["Local"]);
    expect(session.access).toEqual({ state: "granted", readOnly: false });
  });

  it("AC-2: a last known owner may edit the local copy", async () => {
    const { session } = await reloadWith(null, "owner");
    expect(session.access).toEqual({ state: "granted", readOnly: false });
  });

  it("AC-2: a last known viewer sees the local copy read-only", async () => {
    const { session, stickiesAtConnect } = await reloadWith("readonly");
    expect(stickiesAtConnect).toEqual(["Local"]);
    expect(session.access).toEqual({ state: "granted", readOnly: true });
  });

  it("AC-2: a copy with no stored role, or an unknown one, stays read-only", async () => {
    expect((await reloadWith(null)).session.access).toEqual({ state: "pending" });
    expect((await reloadWith(null, "admin")).session.access).toEqual({ state: "pending" });
  });

  it("AC-2: with no local copy the page behaves as before", async () => {
    const { session, stickiesAtConnect } = await open(storeFor(new Map()));
    expect(stickiesAtConnect).toEqual([]);
    expect(session.access).toEqual({ state: "pending" });
  });

  it("AC-2: the server role replaces the last known role", async () => {
    const { session, provider } = await reloadWith("read-write");
    provider.config.onAuthenticated({ scope: "readonly" });
    expect(session.access).toEqual({ state: "granted", readOnly: true });
  });
});

describe("req-002 clearing the local copy", () => {
  it("AC-3: sign-out stops the session before it clears the copies", async () => {
    const steps: string[] = [];
    await signOutInOrder({
      stopSession: () => void steps.push("stop session"),
      closeStore: async () => void steps.push("close store"),
      clearCopies: async () => void steps.push("clear copies"),
      leave: async () => void steps.push("leave"),
    });
    expect(steps).toEqual(["stop session", "close store", "clear copies", "leave"]);
  });

  it("AC-3: sign-out deletes every es-canvas database and keeps others", async () => {
    const disk: Disk = new Map();
    for (const canvasId of ["canvas-a", "canvas-b"]) {
      const opened = await open(storeFor(disk, canvasId));
      await syncOnce(opened, "read-write", disk, databaseName(SUBJECT, canvasId));
    }
    disk.set(databaseName("bob", "canvas-c"), { updates: [], custom: new Map() });
    disk.set("other-app", { updates: [], custom: new Map() });

    await clearLocalCopies([], { indexedDB: stubIndexedDB(disk) });

    expect([...disk.keys()]).toEqual(["other-app"]);
  });

  it("AC-3: without a database list, sign-out deletes the names it knows", async () => {
    const disk: Disk = new Map([
      [databaseName(SUBJECT, "canvas-a"), { updates: [], custom: new Map() }],
      ["other-app", { updates: [], custom: new Map() }],
    ]);
    const warn = vi.fn();
    await clearLocalCopies([databaseName(SUBJECT, "canvas-a"), "other-app"], {
      indexedDB: stubIndexedDB(disk, { listable: false }),
      warn,
    });
    expect([...disk.keys()]).toEqual(["other-app"]);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("AC-3: a forbidden refusal deletes that canvas's copy and its role", async () => {
    const disk: Disk = new Map();
    const nameA = databaseName(SUBJECT, "canvas-a");
    const nameB = databaseName(SUBJECT, "canvas-b");
    const other = await open(storeFor(disk, "canvas-b"));
    other.provider.config.onAuthenticated({ scope: "read-write" });
    other.provider.config.onSynced?.({ state: true });
    await vi.waitFor(() => expect(disk.get(nameB)?.custom.get("role")).toBe("editor"));
    const opened = await open(storeFor(disk));
    await syncOnce(opened, "read-write", disk, nameA);

    opened.provider.config.onAuthenticationFailed({ reason: "forbidden" });

    await vi.waitFor(() => expect(disk.has(nameA)).toBe(false));
    expect(disk.has(nameB)).toBe(true);
    expect(opened.session.access).toEqual({ state: "denied", reason: "forbidden" });
  });

  it("AC-3: a refusal other than forbidden keeps the copy and its unsynced edits", async () => {
    const disk: Disk = new Map();
    const name = databaseName(SUBJECT, "canvas-a");
    const opened = await open(storeFor(disk));
    await syncOnce(opened, "read-write", disk, name);
    addSticky(opened.session.doc, { text: "Unsynced", x: 0, y: 0 });

    opened.provider.config.onAuthenticationFailed({ reason: "origin" });
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(disk.has(name)).toBe(true);
    opened.session.destroy();
    expect((await open(storeFor(disk))).stickiesAtConnect).toEqual(["Unsynced"]);
  });

  it("AC-3: a forbidden refusal before the first sync leaves no copy", async () => {
    const disk: Disk = new Map();
    const opened = await open(storeFor(disk));
    opened.provider.config.onAuthenticationFailed({ reason: "forbidden" });
    opened.provider.config.onSynced?.({ state: true });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(disk.size).toBe(0);
  });
});

describe("req-002 without IndexedDB", () => {
  it("runs without a local copy when IndexedDB is not available", async () => {
    expect(createLocalStore(SUBJECT, "canvas-a", { indexedDB: null })).toBeNull();
    const { session, provider } = await open(null);
    provider.config.onAuthenticated({ scope: "read-write" });
    provider.config.onSynced?.({ state: true });
    expect(session.access).toEqual({ state: "granted", readOnly: false });
  });

  it("runs without a local copy when the database fails to open, and logs no subject", async () => {
    const disk: Disk = new Map([[databaseName(SUBJECT, "canvas-a"), { updates: [], custom: new Map() }]]);
    const warn = vi.fn();
    const store = createLocalStore(SUBJECT, "canvas-a", {
      indexedDB: stubIndexedDB(disk),
      warn,
      createPersistence: () => ({
        whenSynced: Promise.reject(new Error("open failed")),
        get: async () => undefined,
        set: async () => undefined,
        destroy: async () => {},
      }),
    });
    const { session } = await open(store);
    expect(session.access).toEqual({ state: "pending" });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).not.toContain("alice");
  });

  it("stops waiting for a database that never opens", async () => {
    const disk: Disk = new Map([[databaseName(SUBJECT, "canvas-a"), { updates: [], custom: new Map() }]]);
    const warn = vi.fn();
    const store = createLocalStore(SUBJECT, "canvas-a", {
      indexedDB: stubIndexedDB(disk),
      warn,
      loadTimeoutMs: 20,
      createPersistence: () => ({
        whenSynced: new Promise(() => {}),
        get: async () => undefined,
        set: async () => undefined,
        destroy: async () => {},
      }),
    });
    const { session } = await open(store);
    expect(session.access).toEqual({ state: "pending" });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("runs without a local copy when creating the provider throws", async () => {
    const store = createLocalStore(SUBJECT, "canvas-a", {
      indexedDB: stubIndexedDB(new Map()),
      warn: () => {},
      createPersistence: () => {
        throw new Error("SecurityError");
      },
    });
    const { session, provider } = await open(store);
    provider.config.onAuthenticated({ scope: "read-write" });
    provider.config.onSynced?.({ state: true });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(session.access).toEqual({ state: "granted", readOnly: false });
  });
});
