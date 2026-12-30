import { AWARENESS_RATE_LIMIT, AWARENESS_RATE_WINDOW_MS } from "@event-storming/board-model";

/**
 * Sends every awareness change of the page through one pace (ADR-0209). The heartbeat, the edit
 * state, and the cursor share the server's cap of 40 updates in 10 s, so the pacer keeps a margin
 * below it for the state the provider sends on each connect.
 */

/** The most updates the page sends in one window. */
export const CLIENT_AWARENESS_LIMIT = AWARENESS_RATE_LIMIT - 4;
/** The window the limit counts in, as the server counts it. */
export const CLIENT_AWARENESS_WINDOW_MS = AWARENESS_RATE_WINDOW_MS;
/**
 * The shortest gap between two updates. A steady pointer then sends at most 33 updates in 10 s,
 * which leaves room for the edit changes. Each receiver eases a cursor over this interval.
 */
export const AWARENESS_SEND_INTERVAL_MS = 300;

export interface PacerTimers {
  now: () => number;
  setTimer: (run: () => void, ms: number) => unknown;
  clearTimer: (handle: unknown) => void;
}

export interface PacerOptions {
  /** Sends the changed fields in one awareness update. */
  send: (fields: Record<string, unknown>) => void;
  /** The heartbeat field goes out when nothing else went out for this long. */
  heartbeatMs: number;
  limit?: number;
  windowMs?: number;
  gapMs?: number;
  timers?: PacerTimers;
}

export interface AwarenessPacer {
  /** Queues a field. The latest value of a field wins, so a fast pointer sends only its newest point. */
  set(key: string, value: unknown): void;
  /** Starts the heartbeat and sends what waits, as when the link comes up. */
  start(): void;
  /** Stops the heartbeat and any timer. Queued fields wait for the next start. */
  stop(): void;
  /** The send times inside the current window, for tests. */
  sentInWindow(): number;
}

const browserTimers: PacerTimers = {
  now: () => Date.now(),
  setTimer: (run, ms) => setTimeout(run, ms),
  clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function createAwarenessPacer(options: PacerOptions): AwarenessPacer {
  const limit = options.limit ?? CLIENT_AWARENESS_LIMIT;
  const windowMs = options.windowMs ?? CLIENT_AWARENESS_WINDOW_MS;
  const gapMs = options.gapMs ?? AWARENESS_SEND_INTERVAL_MS;
  const timers = options.timers ?? browserTimers;
  const sent: number[] = [];
  let pending: Record<string, unknown> | null = null;
  let running = false;
  let flushTimer: unknown = null;
  let beatTimer: unknown = null;

  function prune(now: number): void {
    while (sent.length > 0 && now - sent[0]! >= windowMs) sent.shift();
  }

  /** The earliest time the next update may go out. */
  function nextSlot(now: number): number {
    prune(now);
    const last = sent[sent.length - 1];
    const afterGap = last === undefined ? now : Math.max(now, last + gapMs);
    const afterWindow = sent.length < limit ? now : sent[sent.length - limit]! + windowMs;
    return Math.max(afterGap, afterWindow);
  }

  function scheduleBeat(): void {
    if (beatTimer !== null) timers.clearTimer(beatTimer);
    beatTimer = running ? timers.setTimer(beat, options.heartbeatMs) : null;
  }

  function beat(): void {
    beatTimer = null;
    set("heartbeat", timers.now());
  }

  function flush(): void {
    flushTimer = null;
    if (!running || pending === null) return;
    const now = timers.now();
    const slot = nextSlot(now);
    if (slot > now) {
      flushTimer = timers.setTimer(flush, slot - now);
      return;
    }
    const fields = pending;
    pending = null;
    sent.push(now);
    options.send(fields);
    // Any update keeps the link alive, so the heartbeat waits a full interval after it.
    scheduleBeat();
  }

  function set(key: string, value: unknown): void {
    pending = { ...(pending ?? {}), [key]: value };
    if (running && flushTimer === null) flush();
  }

  return {
    set,
    start() {
      if (running) return;
      running = true;
      scheduleBeat();
      flush();
    },
    stop() {
      running = false;
      if (flushTimer !== null) timers.clearTimer(flushTimer);
      if (beatTimer !== null) timers.clearTimer(beatTimer);
      flushTimer = null;
      beatTimer = null;
    },
    sentInWindow() {
      prune(timers.now());
      return sent.length;
    },
  };
}
