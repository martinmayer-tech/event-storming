import { STICKY_KINDS, isFormat, isWorkshopStep } from "@event-storming/board-model";
import {
  TUTORIAL_STEPS,
  isTutorialEvent,
  type CanvasSnapshot,
  type SnapshotSticky,
  type SnapshotWorkshop,
  type TutorialEvent,
} from "./tutorial";
import { TutorialProgressApiError, type TutorialProgressApi } from "./tutorialProgressApi";

/** Every tutorial key starts with this prefix, so sign-out can remove them all (ADR-0038). */
export const TUTORIAL_KEY_PREFIX = "event-storming:tutorial:";

const PROGRESS_VERSION = 3;

/** The six step ids of 0000026, in the order version 1 indexed them (ADR-0039). */
const VERSION_1_STEP_IDS = [
  "welcome",
  "big-picture",
  "first-event",
  "chaotic-exploration",
  "timeline",
  "finish",
] as const;

/** Step ids that 0000176 removed, each with its nearest new step, so saved progress survives. */
const RENAMED_STEP_IDS: ReadonlyMap<string, string> = new Map([
  ["first-event", "chaotic-exploration"],
  ["timeline", "arrange-timeline"],
  ["hotspots", "problems-opportunities"],
]);

/** The current step id, the snapshot taken when the step began, and the actions kept with it (ADR-0044). */
export type TutorialProgress = {
  stepId: string;
  start: CanvasSnapshot;
  /** The distinct tutorial event names since the step began, in first-seen order. */
  events: TutorialEvent[];
  /** True once a nearby browser heard the learner. A step change keeps it (ADR-0043). */
  heard: boolean;
  /** True when the server record held no start stickies. The panel takes a fresh start (ADR-0050). */
  startTrimmed?: true;
};

/** Saves and loads the tutorial progress of one subject on one canvas (REQ-004). */
export type TutorialProgressStore = {
  load(): TutorialProgress | null;
  save(progress: TutorialProgress): void;
  clear(): void;
};

function browserStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    // A browser can deny storage access outright.
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A stored sticky. Older records stored no note, pivotal, or validated flag, so each may be absent. */
type StoredSticky = Omit<SnapshotSticky, "note" | "pivotal" | "validated"> & {
  note?: boolean;
  pivotal?: boolean;
  validated?: boolean;
};

function isOptionalFlag(value: unknown): boolean {
  return value === undefined || typeof value === "boolean";
}

function isStoredSticky(value: unknown): value is StoredSticky {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (STICKY_KINDS as readonly unknown[]).includes(value.kind) &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    isOptionalFlag(value.note) &&
    isOptionalFlag(value.pivotal) &&
    isOptionalFlag(value.validated)
  );
}

type StoredSnapshot = { phase: CanvasSnapshot["phase"]; stickies: StoredSticky[]; lanes?: unknown; workshop?: unknown };

/** Reads a stored lane count. Records from before 0000176 hold none, and a bad value reads as none. */
function storedLanes(value: unknown): number | undefined {
  return Number.isInteger(value) && (value as number) >= 0 ? (value as number) : undefined;
}

/** Reads stored workshop fields, with a default for each bad or absent field. */
function storedWorkshop(value: unknown): SnapshotWorkshop | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  return {
    step: isWorkshopStep(value.step) ? value.step : null,
    holdHotspots: value.holdHotspots === true,
    vote: value.vote === "open" || value.vote === "revealed" ? value.vote : null,
    askedMissing: value.askedMissing === true,
  };
}

function isSnapshot(value: unknown): value is StoredSnapshot {
  return (
    isRecord(value) &&
    isFormat(value.phase) &&
    Array.isArray(value.stickies) &&
    value.stickies.every(isStoredSticky)
  );
}

/** Keeps each known event name once, in order. Versions 1 and 2 stored none (ADR-0044). */
export function distinctEvents(value: unknown): TutorialEvent[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const names: TutorialEvent[] = [];
  for (const item of value) {
    if (isTutorialEvent(item) && !names.includes(item)) {
      names.push(item);
    }
  }
  return names;
}

/** Reads the step id of versions 2 and 3, or maps the step index of version 1. A removed id maps to its nearest new step. */
function storedStepId(value: Record<string, unknown>): string | null {
  let stepId: string | null = null;
  if (value.version === PROGRESS_VERSION || value.version === 2) {
    stepId = typeof value.stepId === "string" ? value.stepId : null;
  } else if (value.version === 1 && Number.isInteger(value.step)) {
    stepId = VERSION_1_STEP_IDS[value.step as number] ?? null;
  }
  return stepId === null ? null : (RENAMED_STEP_IDS.get(stepId) ?? stepId);
}

/** Reads a stored value, or null when it fails the shape check. */
function parseProgress(raw: string | null): TutorialProgress | null {
  if (raw === null) {
    return null;
  }
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  return parseProgressRecord(value);
}

/** Reads a parsed record, such as a server record, or null when it fails the shape check (ADR-0045). */
export function parseProgressRecord(value: unknown): TutorialProgress | null {
  if (!isRecord(value) || !isSnapshot(value.start)) {
    return null;
  }
  const stepId = storedStepId(value);
  if (stepId === null || !TUTORIAL_STEPS.some((step) => step.id === stepId)) {
    return null;
  }
  // Keep only the known fields, so no stray stored field reaches the page.
  const trimmed = (value.start as Record<string, unknown>).trimmed === true;
  const lanes = storedLanes(value.start.lanes);
  const workshop = storedWorkshop(value.start.workshop);
  return {
    ...(trimmed ? { startTrimmed: true as const } : {}),
    stepId,
    start: {
      phase: value.start.phase,
      stickies: value.start.stickies.map(({ id, kind, x, y, note, pivotal, validated }) => ({
        id,
        kind,
        x,
        y,
        note: note === true,
        pivotal: pivotal === true,
        validated: validated === true,
      })),
      ...(lanes === undefined ? {} : { lanes }),
      ...(workshop === undefined ? {} : { workshop }),
    },
    events: value.version === PROGRESS_VERSION ? distinctEvents(value.events) : [],
    heard: value.version === PROGRESS_VERSION && value.heard === true,
  };
}

/** The stored form of progress, with its version. A trimmed start keeps its flag. */
function recordOf(progress: TutorialProgress): Record<string, unknown> {
  const { startTrimmed, start, ...rest } = progress;
  return { version: PROGRESS_VERSION, ...rest, start: startTrimmed ? { ...start, trimmed: true } : start };
}

/** The sync server refuses a progress body over this many bytes (ADR-0045). */
export const MAX_SERVER_PROGRESS_BYTES = 256 * 1024;

/**
 * The record the server gets. Over the server cap the start goes with no stickies and a flag,
 * so the step, events, and heard state still follow the person (ADR-0050).
 */
function serverRecordOf(progress: TutorialProgress): Record<string, unknown> {
  const record = recordOf(progress);
  if (new TextEncoder().encode(JSON.stringify(record)).length <= MAX_SERVER_PROGRESS_BYTES) {
    return record;
  }
  return recordOf({ ...progress, start: { phase: progress.start.phase, stickies: [] }, startTrimmed: true });
}

/**
 * Creates the progress store for one subject and canvas.
 * With no storage, or a storage that throws, every call does nothing.
 */
export function createTutorialProgress(
  subject: string,
  canvasId: string,
  storage: Storage | null = browserStorage(),
): TutorialProgressStore {
  const key = `${TUTORIAL_KEY_PREFIX}${subject}:${canvasId}`;
  return {
    load() {
      try {
        return parseProgress(storage?.getItem(key) ?? null);
      } catch {
        return null;
      }
    },
    save(progress) {
      try {
        storage?.setItem(key, JSON.stringify(recordOf(progress)));
      } catch {
        // A full or denied storage leaves the tutorial without saved progress.
      }
    },
    clear() {
      try {
        storage?.removeItem(key);
      } catch {
        // Nothing to clear in a denied storage.
      }
    },
  };
}

/** Removes every tutorial key. Sign-out calls it. */
export function clearAllTutorialProgress(storage: Storage | null = browserStorage()): void {
  if (!storage) {
    return;
  }
  try {
    const keys: string[] = [];
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key?.startsWith(TUTORIAL_KEY_PREFIX)) {
        keys.push(key);
      }
    }
    for (const key of keys) {
      storage.removeItem(key);
    }
  } catch {
    // A denied storage holds no tutorial key.
  }
}

/** The page start waits at most this long for the server record (ADR-0045). */
export const PULL_TIMEOUT_MS = 2_000;

/**
 * Writes the server record to the browser copy at page start (ADR-0045).
 * With no usable server record, it uploads the browser record, if one exists, without waiting.
 * A failure or a timeout leaves the browser copy as it was. The promise never rejects.
 */
export async function pullTutorialProgress(
  local: TutorialProgressStore,
  api: TutorialProgressApi,
  timeoutMs = PULL_TIMEOUT_MS,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), timeoutMs);
  });
  try {
    const remote = await Promise.race([api.load(), timeout]);
    if (remote === "timeout") {
      return;
    }
    const progress = remote === null ? null : parseProgressRecord(remote);
    if (progress) {
      const own = progress.startTrimmed ? local.load() : null;
      // A trimmed record for the browser's own step keeps the browser start (ADR-0050).
      if (own && own.stepId === progress.stepId && !own.startTrimmed) {
        local.save({ stepId: progress.stepId, start: own.start, events: progress.events, heard: progress.heard });
      } else {
        local.save(progress);
      }
      return;
    }
    const own = local.load();
    if (own) {
      // The first upload moves progress from before 0000032 to the server.
      api.save(serverRecordOf(own)).catch(() => undefined);
    }
  } catch {
    // The browser copy stays in charge.
  } finally {
    clearTimeout(timer);
  }
}

/** The wait after a 429 before the latest record goes again. It matches the server window (ADR-0049). */
export const TUTORIAL_PROGRESS_RETRY_MS = 10_000;

/**
 * Wraps the browser store so each save also reaches the server (ADR-0045).
 * One call runs at a time. A save during a call waits, and only the latest waiting record goes next.
 * A failed call leaves the browser copy saved, and the next save tries again.
 * After a 429 the writer waits, then sends the latest record, so the limit never loses a step (ADR-0049).
 */
export function createSyncedTutorialProgress(
  local: TutorialProgressStore,
  api: TutorialProgressApi,
): TutorialProgressStore {
  let waiting: Record<string, unknown> | null = null;
  let sending = false;

  async function drain(): Promise<void> {
    while (waiting !== null) {
      const next = waiting;
      waiting = null;
      try {
        await api.save(next);
      } catch (error) {
        // The browser copy holds the record.
        if (error instanceof TutorialProgressApiError && error.status === 429) {
          waiting ??= next;
          await new Promise((resolve) => setTimeout(resolve, TUTORIAL_PROGRESS_RETRY_MS));
        }
      }
    }
    sending = false;
  }

  return {
    load: () => local.load(),
    save(progress) {
      local.save(progress);
      waiting = serverRecordOf(progress);
      if (!sending) {
        sending = true;
        void drain();
      }
    },
    // Sign-out clears browser copies only. The server record follows the person (ADR-0045).
    clear: () => local.clear(),
  };
}
