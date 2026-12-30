/**
 * The local copy of a canvas in IndexedDB (ADR-0017).
 *
 * This is the only module that imports y-indexeddb. A snapshot store on idb-keyval can replace it
 * behind the `LocalStore` interface.
 */
import { IndexeddbPersistence } from "y-indexeddb";
import type * as Y from "yjs";

/** The role the subject last held on the canvas, as the server reported it. */
export type LastKnownRole = "owner" | "editor" | "viewer";

/** Every local copy lives in a database whose name starts with this prefix. */
export const DATABASE_PREFIX = "es-canvas:";
/** A store that has not loaded by then counts as unavailable, so the page never waits on it. */
export const LOAD_TIMEOUT_MS = 3000;
/** A delete that a stale open connection blocks gives up after this long. */
const DELETE_TIMEOUT_MS = 2000;
const ROLE_KEY = "role";
/** The restore epoch of the board in the copy (ADR-0214). */
const EPOCH_KEY = "epoch";
const ROLES: readonly LastKnownRole[] = ["owner", "editor", "viewer"];

/** The part of a y-indexeddb provider the store drives. Tests pass a stub. */
export interface PersistenceLike {
  whenSynced: Promise<unknown>;
  get(key: string): Promise<unknown>;
  set(key: string, value: string): Promise<unknown>;
  destroy(): Promise<void>;
}

export type CreatePersistence = (name: string, doc: Y.Doc) => PersistenceLike;

/** The part of `indexedDB` the store needs. */
export type IdbFactoryLike = Pick<IDBFactory, "deleteDatabase"> & Partial<Pick<IDBFactory, "databases">>;

export interface LocalStoreOptions {
  createPersistence?: CreatePersistence;
  /** Defaults to the browser `indexedDB`. Null means IndexedDB is not available. */
  indexedDB?: IdbFactoryLike | null;
  loadTimeoutMs?: number;
  /** Receives failures. Messages never hold canvas content or the subject. */
  warn?: (message: string) => void;
}

/** An open local copy, bound to one Yjs document. */
export interface LocalCopy {
  /** The role stored with the copy, or null when none is stored. */
  readonly lastRole: LastKnownRole | null;
  setRole(role: LastKnownRole): Promise<void>;
  /** The restore epoch stored with the copy, or null when none is stored (ADR-0214). */
  readonly epoch: string | null;
  setEpoch(epoch: string): Promise<void>;
  /** Closes the copy and keeps its data. */
  close(): Promise<void>;
}

/** The local copy of one canvas for one subject. */
export interface LocalStore {
  readonly databaseName: string;
  /** Loads an existing copy into the document. Resolves null when no copy exists or the store fails. */
  load(doc: Y.Doc): Promise<LocalCopy | null>;
  /** Creates the copy from the document, after the first sync. Resolves null when the store fails. */
  create(doc: Y.Doc): Promise<LocalCopy | null>;
  /** Closes every copy this store opened. */
  close(): Promise<void>;
  /** Closes the copy and deletes its database. */
  clear(): Promise<void>;
}

/** Names the database for a subject and a canvas. */
export function databaseName(subject: string, canvasId: string): string {
  return `${DATABASE_PREFIX}${encodeURIComponent(subject)}:${canvasId}`;
}

/** Reads the `sub` claim from an access token. Returns null for a token it cannot read. */
export function subjectFromToken(token: string): string | null {
  const payload = token.split(".")[1];
  if (!payload) {
    return null;
  }
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
    // The payload is UTF-8, as the sync server reads it. atob gives one character per byte (ADR-0120).
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const claims: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof claims === "object" && claims !== null && "sub" in claims) {
      const { sub } = claims;
      // The server counts code points (ADR-0124).
      return typeof sub === "string" && sub.length > 0 && Array.from(sub).length <= 255 ? sub : null;
    }
  } catch {
    // A malformed token has no subject.
  }
  return null;
}

function browserIndexedDB(): IdbFactoryLike | null {
  try {
    return typeof indexedDB === "undefined" ? null : indexedDB;
  } catch {
    // Some private modes throw on access.
    return null;
  }
}

function defaultWarn(message: string): void {
  console.warn(message);
}

function createYIndexeddb(name: string, doc: Y.Doc): PersistenceLike {
  const persistence = new IndexeddbPersistence(name, doc);
  return {
    // A failed open rejects here, never in `whenSynced`, so the race in `openCopy` sees it.
    whenSynced: Promise.race([persistence.whenSynced, persistence._db.then(() => new Promise<never>(() => {}))]),
    get: (key) => persistence.get(key),
    set: (key, value) => persistence.set(key, value),
    destroy: () => persistence.destroy(),
  };
}

function asRole(value: unknown): LastKnownRole | null {
  return ROLES.find((role) => role === value) ?? null;
}

function deleteDatabase(idb: IdbFactoryLike, name: string): Promise<void> {
  return new Promise((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = idb.deleteDatabase(name);
    } catch {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, DELETE_TIMEOUT_MS);
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    request.onsuccess = done;
    request.onerror = done;
  });
}

async function databaseNames(idb: IdbFactoryLike): Promise<string[] | null> {
  if (typeof idb.databases !== "function") {
    return null;
  }
  const databases = await idb.databases();
  return databases.flatMap((database) => (database.name ? [database.name] : []));
}

/**
 * Returns the local store for a subject and a canvas, or null when IndexedDB is not available.
 * The page then runs without a local copy.
 */
export function createLocalStore(
  subject: string,
  canvasId: string,
  options: LocalStoreOptions = {},
): LocalStore | null {
  const idb = options.indexedDB === undefined ? browserIndexedDB() : options.indexedDB;
  if (!idb) {
    return null;
  }
  const createPersistence = options.createPersistence ?? createYIndexeddb;
  const loadTimeoutMs = options.loadTimeoutMs ?? LOAD_TIMEOUT_MS;
  const warn = options.warn ?? defaultWarn;
  const name = databaseName(subject, canvasId);
  const open = new Set<PersistenceLike>();

  async function openCopy(doc: Y.Doc): Promise<LocalCopy | null> {
    let persistence: PersistenceLike;
    try {
      persistence = createPersistence(name, doc);
    } catch {
      warn("The local canvas copy could not open. The page runs without it.");
      return null;
    }
    open.add(persistence);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), loadTimeoutMs);
    });
    let lastRole: LastKnownRole | null;
    let epoch: string | null;
    try {
      await Promise.race([persistence.whenSynced, timeout]);
      lastRole = asRole(await Promise.race([persistence.get(ROLE_KEY), timeout]));
      const stored = await Promise.race([persistence.get(EPOCH_KEY), timeout]);
      epoch = typeof stored === "string" && stored.length > 0 ? stored : null;
    } catch {
      warn("The local canvas copy could not load. The page runs without it.");
      open.delete(persistence);
      void persistence.destroy().catch(() => {});
      return null;
    } finally {
      clearTimeout(timer);
    }
    const copy: LocalCopy = {
      lastRole,
      async setRole(role) {
        try {
          await persistence.set(ROLE_KEY, role);
        } catch {
          warn("The local canvas copy could not store the role.");
        }
      },
      epoch,
      async setEpoch(next) {
        try {
          await persistence.set(EPOCH_KEY, next);
        } catch {
          warn("The local canvas copy could not store the restore epoch.");
        }
      },
      async close() {
        open.delete(persistence);
        await persistence.destroy().catch(() => {});
      },
    };
    return copy;
  }

  const store: LocalStore = {
    databaseName: name,
    async load(doc) {
      let names: string[] | null;
      try {
        names = await databaseNames(idb);
      } catch {
        names = null;
      }
      // Without a list, the store opens the database and finds it empty if no copy exists.
      if (names && !names.includes(name)) {
        return null;
      }
      return openCopy(doc);
    },
    create: openCopy,
    async close() {
      const closing = [...open];
      open.clear();
      await Promise.all(closing.map((persistence) => persistence.destroy().catch(() => {})));
    },
    async clear() {
      await store.close();
      await deleteDatabase(idb, name);
    },
  };
  return store;
}

/**
 * Deletes every local canvas copy in this browser profile, as sign-out does.
 * Without `indexedDB.databases()` it deletes only the names in `fallback`.
 */
export async function clearLocalCopies(
  fallback: readonly string[] = [],
  options: Pick<LocalStoreOptions, "indexedDB" | "warn"> = {},
): Promise<void> {
  const idb = options.indexedDB === undefined ? browserIndexedDB() : options.indexedDB;
  if (!idb) {
    return;
  }
  let names: string[] | null;
  try {
    names = await databaseNames(idb);
  } catch {
    names = null;
  }
  if (!names) {
    (options.warn ?? defaultWarn)("The browser cannot list local canvas copies. Only the open canvas is cleared.");
    names = [...fallback];
  }
  const copies = names.filter((name) => name.startsWith(DATABASE_PREFIX));
  await Promise.all(copies.map((name) => deleteDatabase(idb, name)));
}

/** The sign-out steps, in the order `signOutInOrder` runs them. */
export interface SignOutSteps {
  stopSession: () => void;
  closeStore: () => Promise<void>;
  clearCopies: () => Promise<void>;
  leave: () => Promise<void>;
}

/**
 * Runs sign-out. The session stops first, so a late first sync cannot write a new local copy
 * after the clear (REQ-002 AC-3).
 */
export async function signOutInOrder(steps: SignOutSteps): Promise<void> {
  steps.stopSession();
  await steps.closeStore();
  await steps.clearCopies();
  await steps.leave();
}
