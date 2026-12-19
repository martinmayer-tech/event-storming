import { createRateLimiter } from "./rateLimit";

/**
 * Bounds what one connection can put in the awareness of a canvas (ADR-0150).
 * Hocuspocus relays awareness state to every connection, and the browser needs only its
 * `heartbeat` number (ADR-0016). The filter rewrites each update in place and never throws,
 * because a throw would close the connection.
 */

/** A browser sends one heartbeat every 4 s, so the limit leaves room for reconnects. */
export const AWARENESS_RATE_LIMIT = 20;
export const AWARENESS_RATE_WINDOW_MS = 10_000;

type State = Record<string, unknown>;

export interface AwarenessUpdate {
  canvasId: string;
  /** The connection that sent the update. One object stands for one connection to one canvas. */
  connection: object;
  /** The signed-in person or agent behind the connection. */
  subject: string;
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
}

interface Holder {
  key: string;
  subject: string;
  clientId?: number;
  /** When the filter last reported a flood. */
  reportedAt: number;
}

export function createAwarenessFilter(options: AwarenessFilterOptions): (update: AwarenessUpdate) => void {
  const now = options.now ?? Date.now;
  const limiter = createRateLimiter({ limit: AWARENESS_RATE_LIMIT, windowMs: AWARENESS_RATE_WINDOW_MS, now });
  // Weak keys let a closed connection go without a release call.
  const holders = new WeakMap<object, Holder>();
  let nextKey = 0;

  function holderOf(connection: object, subject: string): Holder {
    let holder = holders.get(connection);
    if (!holder) {
      nextKey += 1;
      holder = { key: String(nextKey), subject, reportedAt: Number.NEGATIVE_INFINITY };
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

  return ({ canvasId, connection, subject, connections, states, removedClients }) => {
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
    for (const [id, state] of states) {
      const { heartbeat } = state;
      states.set(id, typeof heartbeat === "number" ? { heartbeat } : {});
    }
  };
}
