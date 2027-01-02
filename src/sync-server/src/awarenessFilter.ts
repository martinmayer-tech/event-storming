import {
  AWARENESS_RATE_LIMIT,
  AWARENESS_RATE_WINDOW_MS,
  lockHolders,
  parseCursor,
  parseEditing,
  parseVoiceSpot,
  type LiveEditing,
  type LockClaim,
  type LockHolder,
} from "@event-storming/board-model";
import { createRateLimiter } from "./rateLimit";

/**
 * Bounds what one connection can put in the awareness of a canvas (ADR-0150, ADR-0209).
 * Hocuspocus relays awareness state to every connection. The filter keeps the `heartbeat` number,
 * a `cursor` point, a `voice` spot (ADR-0218), and an `editing` field of a checked shape. It stamps each kept state with the
 * verified user and stamps an edit with the time it began. The filter rewrites each update in place
 * and never throws, because a throw would close the connection.
 *
 * The edits that pass become the locks of the canvas, which the REST routes read (ADR-0209).
 */

export { AWARENESS_RATE_LIMIT, AWARENESS_RATE_WINDOW_MS };

type State = Record<string, unknown>;

export interface AwarenessUpdate {
  canvasId: string;
  /** The connection that sent the update. One object stands for one connection to one canvas. */
  connection: object;
  /** The signed-in person or agent behind the connection. */
  subject: string;
  /** The verified display name of the connection, which the filter stamps on each state. */
  name: string;
  /** The verified full name, stamped beside the name for the avatar tooltip (ADR-0239). */
  fullName?: string;
  /** Every live connection of the canvas. */
  connections: Iterable<object>;
  /** The states in the update by client id. The filter edits the map. */
  states: Map<number, State>;
  /** The client ids that the update removes. The filter edits the set. */
  removedClients: Set<number>;
}

export interface AwarenessFilterOptions {
  now?: () => number;
  /** Hears a dropped update, at most once per window for each connection. */
  onFlood: (canvasId: string) => void;
  /** Hears the start of a new edit, so the server tells the page its time (ADR-0209). */
  onEditStart?: (connection: object, since: number) => void;
}

export interface AwarenessFilter {
  (update: AwarenessUpdate): void;
  /** The holder of a sticky on a canvas, or null when nobody holds it (ADR-0209). */
  lockOf(canvasId: string, stickyId: string): LockHolder | null;
  /** Ends the lock of a closed connection. */
  release(canvasId: string, connection: object): void;
}

interface Holder {
  key: string;
  subject: string;
  clientId?: number;
  /** When the filter last reported a flood. */
  reportedAt: number;
  /** The ids of the last edit, sorted and joined, and the time that edit began. */
  editKey: string | null;
  editSince: number;
}

/** Keeps the known fields of a state in their checked shapes. A bad field drops alone. */
function shapeState(state: State, user: { id: string; name: string; fullName?: string }, editing: LiveEditing | null | undefined, since: number): State {
  const shaped: State = { user };
  if (typeof state.heartbeat === "number") shaped.heartbeat = state.heartbeat;
  const cursor = parseCursor(state.cursor);
  if (cursor) shaped.cursor = cursor;
  // A person's voice icon: a point and a heading in nearby voice (ADR-0218).
  const voice = parseVoiceSpot(state.voice);
  if (voice) shaped.voice = voice;
  if (editing) shaped.editing = { ids: editing.ids, mode: editing.mode, since };
  return shaped;
}

export function createAwarenessFilter(options: AwarenessFilterOptions): AwarenessFilter {
  const now = options.now ?? Date.now;
  const limiter = createRateLimiter({ limit: AWARENESS_RATE_LIMIT, windowMs: AWARENESS_RATE_WINDOW_MS, now });
  // Weak keys let a closed connection go without a release call.
  const holders = new WeakMap<object, Holder>();
  /** The live edit of each connection, by canvas. */
  const claims = new Map<string, Map<object, LockClaim>>();
  let nextKey = 0;

  function holderOf(connection: object, subject: string): Holder {
    let holder = holders.get(connection);
    if (!holder) {
      nextKey += 1;
      holder = { key: String(nextKey), subject, reportedAt: Number.NEGATIVE_INFINITY, editKey: null, editSince: 0 };
      holders.set(connection, holder);
    }
    return holder;
  }

  /** True when a connection of another person speaks for the client id. */
  function taken(clientId: number, subject: string, connections: Iterable<object>): boolean {
    for (const connection of connections) {
      const other = holders.get(connection);
      if (other?.clientId === clientId && other.subject !== subject) return true;
    }
    return false;
  }

  function release(canvasId: string, connection: object): void {
    const canvas = claims.get(canvasId);
    if (!canvas) return;
    canvas.delete(connection);
    if (canvas.size === 0) claims.delete(canvasId);
  }

  function claim(canvasId: string, connection: object, entry: LockClaim): void {
    let canvas = claims.get(canvasId);
    if (!canvas) claims.set(canvasId, (canvas = new Map()));
    canvas.set(connection, entry);
  }

  const filter = (({ canvasId, connection, subject, name, fullName, connections, states, removedClients }: AwarenessUpdate) => {
    const holder = holderOf(connection, subject);
    if (holder.clientId === undefined) {
      // A reconnect can overlap the old connection, so the same person may reuse an id.
      const [first] = states.keys();
      if (first !== undefined && !taken(first, subject, connections)) holder.clientId = first;
    }
    for (const id of [...states.keys()]) if (id !== holder.clientId) states.delete(id);
    for (const id of [...removedClients]) if (id !== holder.clientId) removedClients.delete(id);
    if (states.size === 0 && removedClients.size === 0) return;

    if (!limiter.take(holder.key)) {
      states.clear();
      removedClients.clear();
      if (now() - holder.reportedAt >= AWARENESS_RATE_WINDOW_MS) {
        holder.reportedAt = now();
        options.onFlood(canvasId);
      }
      return;
    }
    if (removedClients.size > 0) {
      holder.editKey = null;
      release(canvasId, connection);
    }
    const user = fullName ? { id: subject, name, fullName } : { id: subject, name };
    for (const [id, state] of states) {
      const editing = parseEditing(state.editing);
      if (editing) {
        // The same stickies keep the time their edit began, so a heartbeat never resets a lock.
        const key = [...editing.ids].map((sticky) => sticky.toLowerCase()).sort().join(" ");
        if (key !== holder.editKey) {
          holder.editKey = key;
          holder.editSince = now();
          options.onEditStart?.(connection, holder.editSince);
        }
        claim(canvasId, connection, { clientId: id, user, editing: { ...editing, since: holder.editSince }, seenAt: now() });
      } else {
        holder.editKey = null;
        release(canvasId, connection);
      }
      states.set(id, shapeState(state, user, editing, holder.editSince));
    }
  }) as AwarenessFilter;

  filter.lockOf = (canvasId, stickyId) => {
    const canvas = claims.get(canvasId);
    if (!canvas) return null;
    return lockHolders(canvas.values(), now()).get(stickyId.toLowerCase()) ?? null;
  };
  filter.release = release;
  return filter;
}
