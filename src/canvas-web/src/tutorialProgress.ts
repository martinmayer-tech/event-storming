import { STICKY_KINDS, isPhase } from "@event-storming/board-model";
import { TUTORIAL_STEPS, type CanvasSnapshot, type SnapshotSticky } from "./tutorial";

/** Every tutorial key starts with this prefix, so sign-out can remove them all (ADR-0038). */
export const TUTORIAL_KEY_PREFIX = "event-storming:tutorial:";

const PROGRESS_VERSION = 1;

/** The current step index and the snapshot taken when the step began. */
export type TutorialProgress = {
  step: number;
  start: CanvasSnapshot;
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

function isSnapshotSticky(value: unknown): value is SnapshotSticky {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (STICKY_KINDS as readonly unknown[]).includes(value.kind) &&
    Number.isFinite(value.x) &&
    Number.isFinite(value.y)
  );
}

function isSnapshot(value: unknown): value is CanvasSnapshot {
  return (
    isRecord(value) &&
    isPhase(value.phase) &&
    Array.isArray(value.stickies) &&
    value.stickies.every(isSnapshotSticky)
  );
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
  if (
    !isRecord(value) ||
    value.version !== PROGRESS_VERSION ||
    !Number.isInteger(value.step) ||
    (value.step as number) < 0 ||
    (value.step as number) >= TUTORIAL_STEPS.length ||
    !isSnapshot(value.start)
  ) {
    return null;
  }
  // Keep only the known fields, so no stray stored field reaches the page.
  return {
    step: value.step as number,
    start: {
      phase: value.start.phase,
      stickies: value.start.stickies.map(({ id, kind, x, y }) => ({ id, kind, x, y })),
    },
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
