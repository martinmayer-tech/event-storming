/**
 * Sends the narrator's view for follow-me at most once per interval, with the latest view last
 * (ADR-0191). A pan of many frames then costs a few messages, and the final view always arrives.
 */
import type { FollowView } from "./session";

/** The shortest gap between two follow-view messages, in milliseconds. */
export const FOLLOW_INTERVAL_MS = 150;

export type FollowSender = { push(view: FollowView): void; stop(): void };

export function createFollowSender(send: (view: FollowView) => void, interval = FOLLOW_INTERVAL_MS): FollowSender {
  let last = Number.NEGATIVE_INFINITY;
  let pending: FollowView | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    timer = null;
    if (!pending) return;
    last = Date.now();
    send(pending);
    pending = null;
  };
  return {
    push(view) {
      pending = view;
      const wait = last + interval - Date.now();
      if (wait <= 0 && timer === null) flush();
      else if (timer === null) timer = setTimeout(flush, Math.max(0, wait));
    },
    stop() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      pending = null;
    },
  };
}
