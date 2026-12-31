/**
 * The follow-me relay and the self message (ADR-0191). A narrator's browser sends its view as a
 * stateless message. The server passes it on only when the sender is an owner whom the workshop root
 * names as the narrator, so nobody else can steer other people's views.
 */
import { MAX_SUBJECT_LENGTH, isCanvasName, readWorkshop } from "@event-storming/board-model";
import type * as Y from "yjs";
import { createRateLimiter } from "./rateLimit";

/** A narrator's browser sends at most about seven views a second. The limit leaves room. */
export const FOLLOW_RATE_LIMIT = 40;
export const FOLLOW_RATE_WINDOW_MS = 4_000;
/** A follow-view message is small, so a longer one is refused unread. */
const MAX_FOLLOW_BYTES = 200;
/** The scale range of the board view. */
const MIN_SCALE = 0.1;
const MAX_SCALE = 4;
const MAX_OFFSET = 1e9;

export type FollowView = { x: number; y: number; scale: number };

/** Reads a follow-view message. Gives null for any other message or a bad shape. */
export function parseFollowView(text: string): FollowView | null {
  if (text.length > MAX_FOLLOW_BYTES || !text.startsWith('{"type":"follow-view"')) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const { type, x, y, scale, ...rest } = value as Record<string, unknown>;
  if (type !== "follow-view" || Object.keys(rest).length > 0) return null;
  if (typeof x !== "number" || typeof y !== "number" || typeof scale !== "number") return null;
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > MAX_OFFSET || Math.abs(y) > MAX_OFFSET) return null;
  if (!(scale >= MIN_SCALE && scale <= MAX_SCALE)) return null;
  return { x, y, scale };
}

/** True when the sender may steer the views: an owner whom the workshop names as narrator. */
export function mayNarrate(doc: Y.Doc, subject: string, role: string): boolean {
  return role === "owner" && readWorkshop(doc).narrator === subject;
}

/** The self message a connection receives once it connects. */
export function selfMessage(subject: string, name: string, role: string, firstName?: string): string {
  return JSON.stringify({ type: "self", id: subject.slice(0, MAX_SUBJECT_LENGTH), name, role, ...(firstName ? { firstName } : {}) });
}

/** The name the people root keeps: the verified name, trimmed, or a fallback that passes the name rule. */
export function peopleName(name: string): string {
  const trimmed = name.trim();
  return isCanvasName(trimmed) ? trimmed : "Someone";
}

/** Counts follow-view messages per connection key. */
export function createFollowLimiter(now: () => number = Date.now) {
  return createRateLimiter({ limit: FOLLOW_RATE_LIMIT, windowMs: FOLLOW_RATE_WINDOW_MS, now });
}
