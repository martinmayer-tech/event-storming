import { describe, expect, it } from "vitest";
import {
  TUTORIAL_KEY_PREFIX,
  clearAllTutorialProgress,
  createTutorialProgress,
  type TutorialProgress,
} from "../src/tutorialProgress";

/** An in-memory Storage with the parts the store uses. */
function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    key: (index: number) => Array.from(values.keys())[index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, String(value));
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
    clear: () => values.clear(),
  };
}

function throwingStorage(): Storage {
  const fail = () => {
    throw new Error("storage denied");
  };
  return {
    get length(): number {
      return fail();
    },
    key: fail,
    getItem: fail,
    setItem: fail,
    removeItem: fail,
    clear: fail,
  };
}

const PROGRESS: TutorialProgress = {
  step: 3,
  start: {
    phase: "big-picture",
    stickies: [{ id: "a", kind: "domain-event", x: 10, y: 20 }],
  },
};

describe("req-004-saved-progress: progress in localStorage", () => {
  it("AC-1: progress survives a reload for the same subject and canvas", () => {
    const storage = memoryStorage();
    createTutorialProgress("user-1", "canvas-1", storage).save(PROGRESS);

    const reloaded = createTutorialProgress("user-1", "canvas-1", storage);
    expect(reloaded.load()).toEqual(PROGRESS);
    expect(createTutorialProgress("user-2", "canvas-1", storage).load()).toBeNull();
    expect(createTutorialProgress("user-1", "canvas-2", storage).load()).toBeNull();
    expect(storage.key(0)).toBe(`${TUTORIAL_KEY_PREFIX}user-1:canvas-1`);
  });

  it("AC-2: bad values and broken storage are safe", () => {
    const storage = memoryStorage();
    const store = createTutorialProgress("user-1", "canvas-1", storage);
    const key = `${TUTORIAL_KEY_PREFIX}user-1:canvas-1`;

    storage.setItem(key, "{not json");
    expect(store.load()).toBeNull();
    storage.setItem(key, JSON.stringify({ version: 1, step: 99, start: PROGRESS.start }));
    expect(store.load()).toBeNull();
    storage.setItem(key, JSON.stringify({ version: 1, step: 1, start: { phase: "nope", stickies: [] } }));
    expect(store.load()).toBeNull();
    storage.setItem(
      key,
      JSON.stringify({ version: 1, step: 1, start: { phase: "big-picture", stickies: [{ id: 3 }] } }),
    );
    expect(store.load()).toBeNull();

    const broken = createTutorialProgress("user-1", "canvas-1", throwingStorage());
    expect(() => broken.save(PROGRESS)).not.toThrow();
    expect(broken.load()).toBeNull();
    expect(() => broken.clear()).not.toThrow();
    expect(() => clearAllTutorialProgress(throwingStorage())).not.toThrow();

    const none = createTutorialProgress("user-1", "canvas-1", null);
    expect(() => none.save(PROGRESS)).not.toThrow();
    expect(none.load()).toBeNull();
  });

  it("AC-3: sign-out clears every tutorial key and keeps other keys", () => {
    const storage = memoryStorage();
    createTutorialProgress("user-1", "canvas-1", storage).save(PROGRESS);
    createTutorialProgress("user-1", "canvas-2", storage).save(PROGRESS);
    storage.setItem("other-app:setting", "keep");

    clearAllTutorialProgress(storage);

    expect(storage.length).toBe(1);
    expect(storage.getItem("other-app:setting")).toBe("keep");
  });

  it("clear removes this canvas only", () => {
    const storage = memoryStorage();
    const first = createTutorialProgress("user-1", "canvas-1", storage);
    first.save(PROGRESS);
    createTutorialProgress("user-1", "canvas-2", storage).save(PROGRESS);
    first.clear();
    expect(first.load()).toBeNull();
    expect(createTutorialProgress("user-1", "canvas-2", storage).load()).toEqual(PROGRESS);
  });
});
