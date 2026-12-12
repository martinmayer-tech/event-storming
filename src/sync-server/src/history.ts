import { STICKIES_ROOT, isStickyKind, DEFAULT_STICKY_KIND } from "@event-storming/board-model";
import { isTransactionOrigin } from "@hocuspocus/server";
import type pg from "pg";
import * as Y from "yjs";
import { actorOf, changeMessages, type StreamActor } from "./events";
import type { Logger } from "./index";
import { errorCode as storageErrorCode } from "./storageError";

/**
 * The canvas history (REQ-003, ADR-0023). A history store keeps one history entry per sticky
 * change. The history recorder observes the sticky map of a loaded document and writes them.
 */

/** Each insert keeps at most this many history entries per canvas. */
export const HISTORY_CAP = 10000;
/** An update merges into the same actor's latest entry for that sticky while it is younger. */
export const MERGE_WINDOW_MS = 5000;
/** An excerpt holds at most this many characters of the sticky text. */
export const EXCERPT_LENGTH = 80;
/** A display name holds at most this many characters. */
export const NAME_LENGTH = 64;
/** Each canvas queue holds at most this many writes. The recorder drops entries past it (ADR-0028). */
export const HISTORY_QUEUE_CAP = 1000;
/** The Postgres store trims a canvas on its first insert, then on every this many inserts (ADR-0028). */
export const HISTORY_TRIM_EVERY = 100;
/** A trim keeps this many rows, so the table never holds more than HISTORY_CAP between trims. */
const TRIM_KEEP = HISTORY_CAP - HISTORY_TRIM_EVERY + 1;

export type HistoryAction = "add" | "update" | "delete";

/** The writer of a history entry, with the display name of REQ-001. */
export interface HistoryActor {
  kind: "human" | "agent";
  id: string;
  name: string;
}

/** One change to one sticky, as `HistoryEntry` in openapi.yaml. */
export interface HistoryEntry {
  /** The decimal string of `entry_id`. */
  id: string;
  /** An ISO-8601 time. */
  at: string;
  actor: HistoryActor;
  action: HistoryAction;
  stickyId: string;
  stickyKind: string;
  excerpt: string;
}

/** A history entry before the store gives it an id. */
export interface NewHistoryEntry {
  canvasId: string;
  at: Date;
  actor: HistoryActor;
  action: HistoryAction;
  stickyId: string;
  stickyKind: string;
  excerpt: string;
}

/** What a merged update writes to an entry (ADR-0105). */
export interface MergeChange {
  at: Date;
  stickyKind: string;
  excerpt: string;
}

/** One page of history, newest first. `next` is the `before` of the older page, or null. */
export interface HistoryPage {
  entries: HistoryEntry[];
  next: string | null;
}

export interface HistoryStore {
  /** Inserts an entry. A canvas never keeps more than HISTORY_CAP entries. */
  append: (entry: NewHistoryEntry) => Promise<HistoryEntry>;
  /** Sets the time, kind, and excerpt of an entry (ADR-0105). Returns null when the entry is gone. */
  mergeLatest: (canvasId: string, id: string, change: MergeChange) => Promise<HistoryEntry | null>;
  /** Reads up to `limit` entries with an id below `before`, newest first. */
  page: (canvasId: string, before: string | undefined, limit: number) => Promise<HistoryPage>;
}

/**
 * Cuts text to its first 80 characters, counting code points as PostgreSQL does.
 * Swaps each U+0000 for U+FFFD, because PostgreSQL text refuses it (ADR-0081).
 */
export function excerptOf(text: unknown): string {
  if (typeof text !== "string") return "";
  const points = Array.from(text);
  const cut = points.length <= EXCERPT_LENGTH ? text : points.slice(0, EXCERPT_LENGTH).join("");
  return cut.replaceAll("\u0000", "\uFFFD");
}

/** Keeps history entries in memory. Tests and `SYNC_STORAGE=memory` use it. */
export function createMemoryHistoryStore(): HistoryStore {
  const canvases = new Map<string, HistoryEntry[]>();
  let lastId = 0n;
  const copy = (entry: HistoryEntry): HistoryEntry => ({ ...entry, actor: { ...entry.actor } });

  return {
    async append(input) {
      lastId += 1n;
      const entry: HistoryEntry = {
        id: lastId.toString(),
        at: input.at.toISOString(),
        actor: { ...input.actor },
        action: input.action,
        stickyId: input.stickyId,
        stickyKind: input.stickyKind,
        excerpt: input.excerpt,
      };
      const entries = canvases.get(input.canvasId) ?? [];
      entries.push(entry);
      if (entries.length > HISTORY_CAP) entries.splice(0, entries.length - HISTORY_CAP);
      canvases.set(input.canvasId, entries);
      return copy(entry);
    },
    async mergeLatest(canvasId, id, { at, stickyKind, excerpt }) {
      const entry = canvases.get(canvasId)?.find((candidate) => candidate.id === id);
      if (!entry) return null;
      entry.at = at.toISOString();
      entry.stickyKind = stickyKind;
      entry.excerpt = excerpt;
      return copy(entry);
    },
    async page(canvasId, before, limit) {
      const entries = canvases.get(canvasId) ?? [];
      const bound = before === undefined ? undefined : BigInt(before);
      const older = bound === undefined ? entries : entries.filter((entry) => BigInt(entry.id) < bound);
      const newest = older.slice(-limit - 1).reverse();
      const page = newest.slice(0, limit).map(copy);
      return { entries: page, next: newest.length > limit ? (page.at(-1)?.id ?? null) : null };
    },
  };
}

interface HistoryRow {
  entry_id: string;
  at: Date;
  actor_kind: "human" | "agent";
  actor_id: string;
  actor_name: string;
  action: HistoryAction;
  sticky_id: string;
  sticky_kind: string;
  excerpt: string;
}

const ROW_COLUMNS =
  "entry_id, at, actor_kind, actor_id, actor_name, action, sticky_id, sticky_kind, excerpt";

function entryOf(row: HistoryRow): HistoryEntry {
  return {
    id: String(row.entry_id),
    at: new Date(row.at).toISOString(),
    actor: { kind: row.actor_kind, id: row.actor_id, name: row.actor_name },
    action: row.action,
    stickyId: row.sticky_id,
    stickyKind: row.sticky_kind,
    excerpt: row.excerpt,
  };
}

/** Keeps history entries in the `canvas_history` table of migration 004. */
export function createPostgresHistoryStore(options: { pool: pg.Pool; log: Logger }): HistoryStore {
  const { pool, log } = options;
  /** Inserts per canvas since this store started. Zero means the next insert trims. */
  const inserts = new Map<string, number>();

  return {
    async append(input) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const inserted = await client.query<HistoryRow>(
          `insert into canvas_history
             (canvas_id, at, actor_kind, actor_id, actor_name, action, sticky_id, sticky_kind, excerpt)
           values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           returning ${ROW_COLUMNS}`,
          [
            input.canvasId,
            input.at,
            input.actor.kind,
            input.actor.id,
            input.actor.name,
            input.action,
            input.stickyId,
            input.stickyKind,
            input.excerpt,
          ],
        );
        const count = inserts.get(input.canvasId) ?? 0;
        if (count % HISTORY_TRIM_EVERY === 0) {
          // The subquery finds the 9,901st newest row. Every older row of the canvas goes.
          // The next 99 inserts then bring the canvas back to at most 10,000 rows.
          await client.query(
            `delete from canvas_history
             where canvas_id = $1
               and entry_id < (
                 select entry_id from canvas_history
                 where canvas_id = $1
                 order by entry_id desc
                 offset $2 limit 1
               )`,
            [input.canvasId, TRIM_KEEP - 1],
          );
        }
        await client.query("commit");
        inserts.set(input.canvasId, count + 1);
        return entryOf(inserted.rows[0] as HistoryRow);
      } catch (error) {
        await client.query("rollback").catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    },
    async mergeLatest(canvasId, id, { at, stickyKind, excerpt }) {
      const result = await pool.query<HistoryRow>(
        `update canvas_history set at = $3, sticky_kind = $4, excerpt = $5
         where canvas_id = $1 and entry_id = $2
         returning ${ROW_COLUMNS}`,
        [canvasId, id, at, stickyKind, excerpt],
      );
      const row = result.rows[0];
      return row ? entryOf(row) : null;
    },
    async page(canvasId, before, limit) {
      let result: pg.QueryResult<HistoryRow>;
      try {
        result = await pool.query<HistoryRow>(
          `select ${ROW_COLUMNS} from canvas_history
           where canvas_id = $1 and ($2::bigint is null or entry_id < $2::bigint)
           order by entry_id desc
           limit $3`,
          [canvasId, before ?? null, limit + 1],
        );
      } catch (error) {
        // The code only: the message can hold the connection string (ADR-0052).
        log({ event: "storage-error", canvasId, code: storageErrorCode(error) });
        throw error;
      }
      const entries = result.rows.slice(0, limit).map(entryOf);
      return { entries, next: result.rows.length > limit ? (entries.at(-1)?.id ?? null) : null };
    },
  };
}

/** Reads the display name that REQ-001 puts on the ConnectionContext or the RestContext. */
export function nameOf(origin: unknown): string | undefined {
  if (!isTransactionOrigin(origin)) return undefined;
  const context: unknown =
    origin.source === "connection"
      ? origin.connection.context
      : origin.source === "local"
        ? origin.context
        : undefined;
  const name = (context as { name?: unknown } | null | undefined)?.name;
  return typeof name === "string" && name.trim().length > 0 ? name : undefined;
}

/** Fits a name to the column check. Without a name, the ADR-0023 fallback stands in. */
function displayName(actor: StreamActor, name: string | undefined): string {
  const chosen = name ?? `${actor.kind === "agent" ? "Agent" : "Person"} ${actor.id.slice(0, 8)}`;
  return Array.from(chosen).slice(0, NAME_LENGTH).join("");
}

function errorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : "unknown";
}

export interface HistoryRecorderOptions {
  store: HistoryStore;
  log: Logger;
  /** Receives each new or merged entry, for the `history` push of REQ-002. */
  onEntry: (canvasId: string, entry: HistoryEntry) => void;
  /** Names the actor of a transaction origin. Defaults to the context `name` of REQ-001. */
  nameOf?: (origin: unknown) => string | undefined;
}

export interface HistoryRecorder {
  /** Observes the sticky map of a loaded document. Returns the detach function. */
  attach: (canvasId: string, document: Y.Doc) => () => void;
  /** Resolves when every queued write has settled. */
  idle: () => Promise<void>;
}

/** The text and kind of a sticky, kept so a delete can name the text before it. */
interface StickyFacts {
  text: unknown;
  kind: string;
}

function factsOf(entry: unknown): StickyFacts | undefined {
  if (!(entry instanceof Y.Map)) return undefined;
  const kind = entry.get("kind");
  return { text: entry.get("text"), kind: isStickyKind(kind) ? kind : DEFAULT_STICKY_KIND };
}

/** The latest entry of one actor for one sticky. */
interface LatestEntry {
  id: string;
  at: number;
  /** An update merges only into an add or an update (ADR-0088). */
  action: HistoryAction;
}

/** A queued update that later updates of the same actor and sticky fold into (ADR-0028). */
interface PendingUpdate {
  entry: NewHistoryEntry;
  /** The time of the first folded update. The merge decision uses it, as the first write would. */
  firstAt: Date;
}

export function createHistoryRecorder(options: HistoryRecorderOptions): HistoryRecorder {
  const { store, log, onEntry } = options;
  const readName = options.nameOf ?? nameOf;
  /** One write queue per canvas keeps each merge decision after the write it depends on. */
  const queues = new Map<string, Promise<void>>();
  /** Writes queued per canvas and not yet settled. */
  const depths = new Map<string, number>();
  /** Entries dropped per canvas since its queue last emptied. */
  const drops = new Map<string, number>();

  /** Queues a write. Returns false and logs when the canvas queue is full (ADR-0028). */
  function enqueue(canvasId: string, task: () => Promise<void>): boolean {
    const depth = depths.get(canvasId) ?? 0;
    if (depth >= HISTORY_QUEUE_CAP) {
      const dropped = (drops.get(canvasId) ?? 0) + 1;
      drops.set(canvasId, dropped);
      if (dropped === 1) log({ event: "history-dropped", canvasId, dropped });
      return false;
    }
    depths.set(canvasId, depth + 1);
    const tail = (queues.get(canvasId) ?? Promise.resolve()).then(task);
    queues.set(canvasId, tail);
    void tail.then(() => {
      const left = (depths.get(canvasId) ?? 1) - 1;
      if (left > 0) depths.set(canvasId, left);
      else depths.delete(canvasId);
      if (queues.get(canvasId) === tail) queues.delete(canvasId);
      if (left <= 0) {
        const dropped = drops.get(canvasId);
        drops.delete(canvasId);
        if (dropped) log({ event: "history-dropped", canvasId, dropped });
      }
    });
    return true;
  }

  function publish(canvasId: string, entry: HistoryEntry): void {
    try {
      onEntry(canvasId, entry);
    } catch {
      log({ event: "history-push-failed", canvasId });
    }
  }

  function attach(canvasId: string, document: Y.Doc): () => void {
    const stickies = document.getMap<unknown>(STICKIES_ROOT);
    const facts = new Map<string, StickyFacts>();
    for (const [id, entry] of stickies) {
      const known = factsOf(entry);
      if (known) facts.set(id, known);
    }
    const latest = new Map<string, LatestEntry>();
    /** Queued updates not yet written, by actor and sticky. */
    const pending = new Map<string, PendingUpdate>();
    let attached = true;

    const keyOf = (entry: NewHistoryEntry) => `${entry.actor.kind}\u0000${entry.actor.id}\u0000${entry.stickyId}`;

    async function record(entry: NewHistoryEntry, decideAt: Date = entry.at): Promise<void> {
      const key = keyOf(entry);
      try {
        const previous = latest.get(key);
        const mergeable = previous !== undefined && previous.action !== "delete";
        if (entry.action === "update" && mergeable && decideAt.getTime() - previous.at < MERGE_WINDOW_MS) {
          const merged = await store.mergeLatest(entry.canvasId, previous.id, {
            at: entry.at,
            stickyKind: entry.stickyKind,
            excerpt: entry.excerpt,
          });
          if (merged) {
            latest.set(key, { id: merged.id, at: entry.at.getTime(), action: previous.action });
            publish(entry.canvasId, merged);
            return;
          }
        }
        const saved = await store.append(entry);
        latest.set(key, { id: saved.id, at: entry.at.getTime(), action: entry.action });
        publish(entry.canvasId, saved);
      } catch (error) {
        // The canvas id and code only. The message and the entry may hold text or a name.
        log({ event: "history-write-failed", canvasId: entry.canvasId, code: errorCode(error) });
      }
    }

    /**
     * Folds an update into a queued update of the same actor and sticky when the gap is under
     * the merge window. Each folded write would have merged, so the stored entries stay the same.
     */
    function queue(entry: NewHistoryEntry): void {
      const key = keyOf(entry);
      const waiting = pending.get(key);
      if (entry.action !== "update") {
        // An add or a delete ends folding, so a later update queues behind it.
        pending.delete(key);
        enqueue(canvasId, () => record(entry));
        return;
      }
      if (waiting && entry.at.getTime() - waiting.entry.at.getTime() < MERGE_WINDOW_MS) {
        waiting.entry = { ...entry };
        return;
      }
      const holder: PendingUpdate = { entry, firstAt: entry.at };
      const queued = enqueue(canvasId, () => {
        if (pending.get(key) === holder) pending.delete(key);
        return record(holder.entry, holder.firstAt);
      });
      if (queued) pending.set(key, holder);
    }

    const observer = (events: Y.YEvent<Y.AbstractType<unknown>>[], transaction: Y.Transaction) => {
      // The facts of each touched sticky before this transaction, for the delete excerpt.
      const before = new Map<string, StickyFacts | undefined>();
      for (const event of events) {
        const id = event.target === stickies ? undefined : event.path[0];
        const touched = typeof id === "string" ? [id] : [...event.changes.keys.keys()];
        for (const stickyId of touched) {
          if (!before.has(stickyId)) before.set(stickyId, facts.get(stickyId));
          const known = factsOf(stickies.get(stickyId));
          if (known) facts.set(stickyId, known);
          else facts.delete(stickyId);
        }
      }
      if (!attached) return;
      const actor = actorOf(transaction.origin);
      if (!actor) return;
      const named: HistoryActor = { ...actor, name: displayName(actor, readName(transaction.origin)) };
      const at = new Date(Date.now());

      for (const message of changeMessages(stickies, events, actor)) {
        if (message.type === "snapshot") continue;
        const action: HistoryAction =
          message.type === "sticky.deleted" ? "delete" : message.type === "sticky.added" ? "add" : "update";
        const known = action === "delete" ? before.get(message.stickyId) : facts.get(message.stickyId);
        if (!known) continue;
        const entry: NewHistoryEntry = {
          canvasId,
          at,
          actor: named,
          action,
          stickyId: message.stickyId,
          stickyKind: known.kind,
          excerpt: excerptOf(known.text),
        };
        queue(entry);
      }
    };

    stickies.observeDeep(observer);
    return () => {
      attached = false;
      stickies.unobserveDeep(observer);
    };
  }

  async function idle(): Promise<void> {
    while (queues.size > 0) await Promise.all([...queues.values()]);
  }

  return { attach, idle };
}
