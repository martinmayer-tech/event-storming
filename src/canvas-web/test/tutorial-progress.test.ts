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
  stepId: "chaotic-exploration",
  start: {
    phase: "big-picture",
    stickies: [{ id: "a", kind: "domain-event", x: 10, y: 20, note: false }],
  },
  events: [],
  heard: false,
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
    storage.setItem(key, JSON.stringify({ version: 2, stepId: 4, start: PROGRESS.start }));
    expect(store.load()).toBeNull();
    storage.setItem(key, JSON.stringify({ version: 2, stepId: "commands", start: { phase: "nope", stickies: [] } }));
    expect(store.load()).toBeNull();
    storage.setItem(
      key,
      JSON.stringify({ version: 2, stepId: "commands", start: { phase: "big-picture", stickies: [{ id: 3 }] } }),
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

describe("0000027 req-004-stable-progress: progress by step id", () => {
  const key = `${TUTORIAL_KEY_PREFIX}user-1:canvas-1`;

  it("AC-1: the store saves and loads the step id", () => {
    const storage = memoryStorage();
    const progress: TutorialProgress = {
      stepId: "commands",
      start: { phase: "process-modelling", stickies: [{ id: "b", kind: "command", x: 1, y: 2, note: true }] },
      events: [],
      heard: false,
    };
    createTutorialProgress("user-1", "canvas-1", storage).save(progress);

    expect(JSON.parse(storage.getItem(key) ?? "{}")).toMatchObject({ version: 3, stepId: "commands" });
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toEqual(progress);
  });

  it("AC-2: version 1 maps its index through the six original steps", () => {
    const storage = memoryStorage();
    storage.setItem(
      key,
      JSON.stringify({
        version: 1,
        step: 5,
        start: { phase: "big-picture", stickies: [{ id: "a", kind: "domain-event", x: 0, y: 0 }] },
      }),
    );
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toEqual({
      stepId: "finish",
      start: { phase: "big-picture", stickies: [{ id: "a", kind: "domain-event", x: 0, y: 0, note: false }] },
      events: [],
      heard: false,
    });
    storage.setItem(key, JSON.stringify({ version: 1, step: 4, start: { phase: "big-picture", stickies: [] } }));
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()?.stepId).toBe("timeline");
    storage.setItem(key, JSON.stringify({ version: 1, step: 6, start: { phase: "big-picture", stickies: [] } }));
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toBeNull();
  });

  it("AC-3: an unknown step id loads as null", () => {
    const storage = memoryStorage();
    storage.setItem(key, JSON.stringify({ version: 2, stepId: "nope", start: { phase: "big-picture", stickies: [] } }));
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toBeNull();
  });
});

describe("0000031 tutorial actions in saved progress", () => {
  const key = `${TUTORIAL_KEY_PREFIX}user-1:canvas-1`;
  const start = { phase: "big-picture" as const, stickies: [] };

  it("req-001-saved-step-actions AC-1: events and heard round-trip", () => {
    const storage = memoryStorage();
    const progress: TutorialProgress = { stepId: "history", start, events: ["invite-sent", "history-opened"], heard: true };
    createTutorialProgress("user-1", "canvas-1", storage).save(progress);
    expect(JSON.parse(storage.getItem(key) ?? "{}")).toEqual({ version: 3, ...progress });
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toEqual(progress);
  });

  it("req-002-older-records AC-1: version 2 loads with no actions", () => {
    const storage = memoryStorage();
    storage.setItem(key, JSON.stringify({ version: 2, stepId: "history", start }));
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toEqual({
      stepId: "history",
      start,
      events: [],
      heard: false,
    });
  });

  it("req-002-older-records AC-2: version 1 loads with no actions", () => {
    const storage = memoryStorage();
    storage.setItem(key, JSON.stringify({ version: 1, step: 4, start }));
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toEqual({
      stepId: "timeline",
      start,
      events: [],
      heard: false,
    });
  });

  it("req-002-older-records AC-3: bad action values degrade to known names and false", () => {
    const storage = memoryStorage();
    storage.setItem(
      key,
      JSON.stringify({
        version: 3,
        stepId: "history",
        start,
        events: ["history-opened", "evil", 7, "history-opened", null],
        heard: "yes",
        extra: "dropped",
      }),
    );
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toEqual({
      stepId: "history",
      start,
      events: ["history-opened"],
      heard: false,
    });
    storage.setItem(key, JSON.stringify({ version: 3, stepId: "history", start, events: "chat-sent" }));
    expect(createTutorialProgress("user-1", "canvas-1", storage).load()).toEqual({
      stepId: "history",
      start,
      events: [],
      heard: false,
    });
  });
});
