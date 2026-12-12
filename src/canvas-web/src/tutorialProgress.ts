import { STICKY_KINDS, isPhase } from "@event-storming/board-model";
import { TUTORIAL_STEPS, isTutorialEvent, type CanvasSnapshot, type SnapshotSticky, type TutorialEvent } from "./tutorial";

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

/** The current step id, the snapshot taken when the step began, and the actions kept with it (ADR-0044). */
export type TutorialProgress = {
  stepId: string;
  start: CanvasSnapshot;
  /** The distinct tutorial event names since the step began, in first-seen order. */
  events: TutorialEvent[];
  /** True once a nearby browser heard the learner. A step change keeps it (ADR-0043). */
  heard: boolean;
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

/** A stored sticky. Version 1 stored no note flag, so the flag may be absent. */
type StoredSticky = Omit<SnapshotSticky, "note"> & { note?: boolean };

function isStoredSticky(value: unknown): value is StoredSticky {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (STICKY_KINDS as readonly unknown[]).includes(value.kind) &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y) &&
    (value.note === undefined || typeof value.note === "boolean")
  );
}

type StoredSnapshot = { phase: CanvasSnapshot["phase"]; stickies: StoredSticky[] };

function isSnapshot(value: unknown): value is StoredSnapshot {
  return (
    isRecord(value) &&
    isPhase(value.phase) &&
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

/** Reads the step id of versions 2 and 3, or maps the step index of version 1. */
function storedStepId(value: Record<string, unknown>): string | null {
  if (value.version === PROGRESS_VERSION || value.version === 2) {
    return typeof value.stepId === "string" ? value.stepId : null;
  }
  if (value.version === 1 && Number.isInteger(value.step)) {
    return VERSION_1_STEP_IDS[value.step as number] ?? null;
  }
  return null;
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
  if (!isRecord(value) || !isSnapshot(value.start)) {
    return null;
  }
  const stepId = storedStepId(value);
  if (stepId === null || !TUTORIAL_STEPS.some((step) => step.id === stepId)) {
    return null;
  }
  // Keep only the known fields, so no stray stored field reaches the page.
  return {
    stepId,
    start: {
      phase: value.start.phase,
      stickies: value.start.stickies.map(({ id, kind, x, y, note }) => ({
        id,
        kind,
        x,
        y,
        note: note === true,
      })),
    },
    events: value.version === PROGRESS_VERSION ? distinctEvents(value.events) : [],
    heard: value.version === PROGRESS_VERSION && value.heard === true,
  };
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
        storage?.setItem(key, JSON.stringify({ version: PROGRESS_VERSION, ...progress }));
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
