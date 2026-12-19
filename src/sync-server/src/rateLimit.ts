/**
 * A sliding-window rate limiter kept in memory (ADR-0049).
 * Each key may take `limit` calls in any span of `windowMs`.
 */

/** The REST calls one caller may make in any span of CALL_RATE_WINDOW_MS (ADR-0151). */
export const CALL_RATE_LIMIT = 300;
/** The calls among them that may write. Each write copies the canvas. */
export const WRITE_RATE_LIMIT = 100;
export const CALL_RATE_WINDOW_MS = 10_000;

export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  /** The clock. Defaults to `Date.now`. */
  now?: () => number;
}

export interface RateLimiter {
  /** Counts a call for the key and answers true, or answers false and counts nothing when the key is at the limit. */
  take(key: string): boolean;
  /** The number of keys with a call in their window, for tests. */
  size(): number;
}

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const now = options.now ?? Date.now;
  const calls = new Map<string, number[]>();
  let lastSweep = Number.NEGATIVE_INFINITY;

  /** Drops every key whose calls have all left the window, at most once per window. */
  function sweep(at: number): void {
    if (at - lastSweep < options.windowMs) return;
    lastSweep = at;
    for (const [key, times] of calls) {
      const last = times[times.length - 1];
      if (last === undefined || last <= at - options.windowMs) calls.delete(key);
    }
  }

  return {
    take(key) {
      const at = now();
      sweep(at);
      const recent = (calls.get(key) ?? []).filter((time) => time > at - options.windowMs);
      if (recent.length >= options.limit) {
        calls.set(key, recent);
        return false;
      }
      recent.push(at);
      calls.set(key, recent);
      return true;
    },
    size: () => calls.size,
  };
}

export interface CallLimiter {
  /** Counts one REST call of the caller. Answers false when the caller is at a limit. */
  take(subject: string, write: boolean): boolean;
}

/** Limits the REST calls of each caller, across every canvas and both API handlers (ADR-0151). */
export function createCallLimiter(options: { now?: () => number } = {}): CallLimiter {
  const all = createRateLimiter({ ...options, limit: CALL_RATE_LIMIT, windowMs: CALL_RATE_WINDOW_MS });
  const writes = createRateLimiter({ ...options, limit: WRITE_RATE_LIMIT, windowMs: CALL_RATE_WINDOW_MS });
  return { take: (subject, write) => all.take(subject) && (!write || writes.take(subject)) };
}
