/**
 * Slows a person or an agent whose live messages come too fast (ADR-0161).
 * The server never drops a message, because each Yjs update builds on the one before it. A fast
 * sender waits for its turn instead, and the paused socket keeps the rest out of server memory.
 */

/** The messages one person or agent may send each second, across all its connections. */
export const PACE_MESSAGES_PER_S = 200;
/** The messages it may send at once after a quiet time. */
export const PACE_BURST_MESSAGES = 1_000;
/** The bytes it may send each second. */
export const PACE_BYTES_PER_S = 4 * 1024 * 1024;
/** One message of the largest size passes at once after a quiet time. */
export const PACE_BURST_BYTES = 16 * 1024 * 1024;
/** A request for the whole canvas counts as this many messages, because its answer holds the canvas. */
export const PACE_SYNC_REQUEST_MESSAGES = 10;
/** A slowed socket reads again after its sender has had no wait for this long. */
export const PACE_RESUME_MS = 250;
/** Each connection reports a flood at most once in this time. */
export const PACE_REPORT_MS = 10_000;

interface PacedConnection {
  webSocket: object;
  onClose(callback: () => void): unknown;
}

export interface PacedMessage {
  canvasId: string;
  connection: PacedConnection;
  /** The signed-in person or agent behind the connection. */
  subject: string;
  /** How many messages this one counts as. */
  messages: number;
  bytes: number;
}

export interface MessagePaceOptions {
  now?: () => number;
  /** Hears that the server slowed a connection, at most once in PACE_REPORT_MS. */
  onSlow: (canvasId: string, subject: string) => void;
}

export interface MessagePace {
  /** Resolves when the message may run. Calls on one connection must wait for each other. */
  take(message: PacedMessage): Promise<void>;
  /** The number of senders with a recent message, for tests. */
  size(): number;
}

/** The times at which a sender has used up its messages and its bytes. */
interface Spent {
  messagesUntil: number;
  bytesUntil: number;
}

interface Link {
  closed: boolean;
  reportedAt: number;
  wake?: () => void;
  resumeTimer?: NodeJS.Timeout;
}

const MESSAGE_BURST_MS = (PACE_BURST_MESSAGES / PACE_MESSAGES_PER_S) * 1000;
const BYTE_BURST_MS = (PACE_BURST_BYTES / PACE_BYTES_PER_S) * 1000;

/** `ws` can pause a socket. The Hocuspocus type does not name these methods. */
function setPaused(webSocket: object, paused: boolean): void {
  const socket = webSocket as { pause?: () => void; resume?: () => void };
  if (paused) socket.pause?.();
  else socket.resume?.();
}

export function createMessagePace(options: MessagePaceOptions): MessagePace {
  const now = options.now ?? Date.now;
  const senders = new Map<string, Spent>();
  // Weak keys let a closed connection go without a release call.
  const links = new WeakMap<object, Link>();
  let lastSweep = Number.NEGATIVE_INFINITY;

  /** Books the message and returns how long it must wait. */
  function book(subject: string, messages: number, bytes: number): number {
    const at = now();
    if (at - lastSweep >= PACE_REPORT_MS) {
      lastSweep = at;
      for (const [key, spent] of senders) {
        if (spent.messagesUntil <= at && spent.bytesUntil <= at) senders.delete(key);
      }
    }
    const spent = senders.get(subject) ?? { messagesUntil: at, bytesUntil: at };
    const messagesFrom = Math.max(spent.messagesUntil, at);
    const bytesFrom = Math.max(spent.bytesUntil, at);
    senders.set(subject, {
      messagesUntil: messagesFrom + (messages / PACE_MESSAGES_PER_S) * 1000,
      bytesUntil: bytesFrom + (bytes / PACE_BYTES_PER_S) * 1000,
    });
    return Math.max(messagesFrom - at - MESSAGE_BURST_MS, bytesFrom - at - BYTE_BURST_MS, 0);
  }

  function linkOf(connection: PacedConnection): Link {
    let link = links.get(connection);
    if (!link) {
      const created: Link = { closed: false, reportedAt: Number.NEGATIVE_INFINITY };
      links.set(connection, created);
      connection.onClose(() => {
        // Messages that already arrived run at once, so a close or a server stop never waits.
        created.closed = true;
        clearTimeout(created.resumeTimer);
        setPaused(connection.webSocket, false);
        created.wake?.();
      });
      link = created;
    }
    return link;
  }

  return {
    async take({ canvasId, connection, subject, messages, bytes }) {
      const link = linkOf(connection);
      const wait = book(subject, messages, bytes);
      if (wait === 0 || link.closed) return;
      if (now() - link.reportedAt >= PACE_REPORT_MS) {
        link.reportedAt = now();
        options.onSlow(canvasId, subject);
      }
      setPaused(connection.webSocket, true);
      clearTimeout(link.resumeTimer);
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, wait);
        link.wake = () => {
          clearTimeout(timer);
          resolve();
        };
      });
      delete link.wake;
      // The socket stays paused while waiting messages follow each other, so the queue cannot grow.
      if (!link.closed) link.resumeTimer = setTimeout(() => setPaused(connection.webSocket, false), PACE_RESUME_MS);
    },
    size: () => senders.size,
  };
}
