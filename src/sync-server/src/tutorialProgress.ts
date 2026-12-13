import type pg from "pg";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

/** A `PUT /tutorial-progress` body holds at most this many bytes (ADR-0045). */
/** A person may store progress this many times per canvas in each window (ADR-0049). */
export const PROGRESS_RATE_LIMIT = 20;
/** The sliding window of the progress write limit. */
export const PROGRESS_RATE_WINDOW_MS = 10_000;
export const MAX_PROGRESS_BODY_BYTES = 256 * 1024;
/** The progress record version that canvas-web writes (ADR-0044). */
const PROGRESS_VERSION = 3;
const MAX_STEP_ID_LENGTH = 64;
const MAX_EVENTS = 3;
const MAX_EVENT_LENGTH = 32;

/**
 * The tutorial progress record of ADR-0044. The server checks its outer shape only.
 * canvas-web owns the format and checks each field again when it loads the record.
 */
export interface ProgressRecord {
  version: 3;
  stepId: string;
  start: { phase: string; stickies: unknown[] };
  events: string[];
  heard: boolean;
}

/** Keeps one tutorial progress record per canvas and subject (ADR-0045). */
export interface TutorialProgressStore {
  get(canvasId: string, subject: string): Promise<ProgressRecord | null>;
  put(canvasId: string, subject: string, record: ProgressRecord): Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A record nests far less deep than this. A deeper body would overflow the stack in a walk. */
const MAX_DEPTH = 32;

/** A lone surrogate, which jsonb refuses (ADR-0100). */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** True for text with U+0000 or a lone surrogate. jsonb refuses both (ADR-0081, ADR-0100). */
function unstorableText(text: string): boolean {
  return text.includes("\u0000") || LONE_SURROGATE.test(text);
}

/**
 * True when a string or object key in the value holds U+0000 or a lone surrogate, which jsonb refuses.
 * Also true past MAX_DEPTH, so no walk overflows the stack.
 */
function unstorable(value: unknown, depth = 0): boolean {
  if (typeof value === "string") return unstorableText(value);
  if (typeof value !== "object" || value === null) return false;
  if (depth >= MAX_DEPTH) return true;
  if (Array.isArray(value)) return value.some((item) => unstorable(item, depth + 1));
  return Object.entries(value).some(([key, item]) => unstorableText(key) || unstorable(item, depth + 1));
}

/** The length of text in code points, the unit of the OpenAPI maxLength (ADR-0109). */
function codePoints(text: string): number {
  return Array.from(text).length;
}

/**
 * True for a version 3 record with a bounded step id, start stickies that are objects (ADR-0108),
 * at most three short event names, and nothing jsonb refuses.
 */
export function isProgressRecord(value: unknown): value is ProgressRecord {
  if (!isRecord(value) || value.version !== PROGRESS_VERSION || unstorable(value)) return false;
  const { stepId, start, events, heard } = value;
  return (
    typeof stepId === "string" &&
    stepId.length >= 1 &&
    codePoints(stepId) <= MAX_STEP_ID_LENGTH &&
    isRecord(start) &&
    typeof start.phase === "string" &&
    Array.isArray(start.stickies) &&
    start.stickies.every(isRecord) &&
    Array.isArray(events) &&
    events.length <= MAX_EVENTS &&
    events.every((name) => typeof name === "string" && codePoints(name) <= MAX_EVENT_LENGTH) &&
    typeof heard === "boolean"
  );
}

/** Keeps records in memory, for the memory storage mode. */
export function createMemoryTutorialProgressStore(): TutorialProgressStore {
  const records = new Map<string, string>();
  // A JSON key keeps a canvas id and a subject apart whatever characters they hold.
  const keyOf = (canvasId: string, subject: string) => JSON.stringify([canvasId, subject]);
  return {
    async get(canvasId, subject) {
      const text = records.get(keyOf(canvasId, subject));
      return text === undefined ? null : (JSON.parse(text) as ProgressRecord);
    },
    async put(canvasId, subject, record) {
      records.set(keyOf(canvasId, subject), JSON.stringify(record));
    },
  };
}

/** Keeps records in the `tutorial_progress` table of migration 005. */
export function createPostgresTutorialProgressStore(options: { pool: pg.Pool; log: Logger }): TutorialProgressStore {
  const { pool, log } = options;
  // Log the code only: the message can hold the connection string (ADR-0052).
  async function logged<T>(canvasId: string, work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      log({ event: "storage-error", canvasId, code: errorCode(error) });
      throw error;
    }
  }
  return {
    async get(canvasId, subject) {
      const result = await logged(canvasId, () =>
        pool.query<{ record: ProgressRecord }>(
          "select record from tutorial_progress where canvas_id = $1 and subject = $2",
          [canvasId, subject],
        ),
      );
      return result.rows[0]?.record ?? null;
    },
    async put(canvasId, subject, record) {
      await logged(canvasId, () =>
        pool.query(
          `insert into tutorial_progress (canvas_id, subject, record)
         values ($1, $2, $3::jsonb)
         on conflict (canvas_id, subject)
         do update set record = excluded.record, updated_at = now()`,
          [canvasId, subject, JSON.stringify(record)],
        ),
      );
    },
  };
}
