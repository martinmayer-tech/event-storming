// 0000032 REQ-001 and REQ-003: the progress client, the pull at page start, and the ordered push (ADR-0045).
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSyncedTutorialProgress,
  createTutorialProgress,
  MAX_SERVER_PROGRESS_BYTES,
  parseProgressRecord,
  TUTORIAL_PROGRESS_RETRY_MS,
  pullTutorialProgress,
  type TutorialProgress,
} from "../src/tutorialProgress";
import { TutorialProgressApiError, createTutorialProgressApi, type TutorialProgressApi } from "../src/tutorialProgressApi";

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

const WELCOME: TutorialProgress = {
  stepId: "welcome",
  start: { phase: "big-picture", stickies: [] },
  events: [],
  heard: false,
};
const HISTORY: TutorialProgress = {
  stepId: "history",
  start: { phase: "big-picture", stickies: [{ id: "a", kind: "domain-event", x: 1, y: 2, note: false, pivotal: false, validated: false }] },
  events: ["history-opened"],
  heard: true,
};
const recordOf = (progress: TutorialProgress) => ({ version: 3, ...progress });

/** A fake server API that records each saved body. */
function fakeApi(remote: unknown | null, options: { fail?: boolean } = {}) {
  const saved: unknown[] = [];
  const api: TutorialProgressApi = {
    load: vi.fn(async () => {
      if (options.fail) throw new TutorialProgressApiError(500);
      return remote;
    }),
    save: vi.fn(async (record: unknown) => {
      if (options.fail) throw new TutorialProgressApiError(500);
      saved.push(record);
    }),
  };
  return { api, saved };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("REQ-001 progress client", () => {
  it("calls GET and PUT on the canvas route with the bearer token", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const responses = [
      new Response(JSON.stringify(recordOf(HISTORY)), { status: 200, headers: { "Content-Type": "application/json" } }),
      new Response(null, { status: 204 }),
      new Response(null, { status: 204 }),
    ];
    const doFetch = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      return responses.shift() as Response;
    }) as typeof fetch;
    const api = createTutorialProgressApi("https://api.example", "canvas 1", () => "tok", doFetch);

    expect(await api.load()).toEqual(recordOf(HISTORY));
    expect(await api.load()).toBeNull();
    await api.save(recordOf(WELCOME));

    expect(calls.map((c) => [c.init?.method, c.url])).toEqual([
      ["GET", "https://api.example/api/v1/canvases/canvas%201/tutorial-progress"],
      ["GET", "https://api.example/api/v1/canvases/canvas%201/tutorial-progress"],
      ["PUT", "https://api.example/api/v1/canvases/canvas%201/tutorial-progress"],
    ]);
    const headers = new Headers(calls[2]?.init?.headers);
    expect(headers.get("Authorization")).toBe("Bearer tok");
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(JSON.parse(String(calls[2]?.init?.body))).toEqual(recordOf(WELCOME));
  });

  it("throws on a refusal", async () => {
    const doFetch = (async () => new Response(JSON.stringify({ error: "forbidden" }), { status: 403 })) as typeof fetch;
    const api = createTutorialProgressApi("", "c", () => "tok", doFetch);
    await expect(api.load()).rejects.toEqual(new TutorialProgressApiError(403));
    await expect(api.save({})).rejects.toEqual(new TutorialProgressApiError(403));
  });
});

describe("REQ-001 pull and push", () => {
  it("AC-1: the pull writes the server record to the browser", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save(WELCOME);
    const { api, saved } = fakeApi(recordOf(HISTORY));
    await pullTutorialProgress(local, api);
    expect(local.load()).toEqual(HISTORY);
    expect(saved).toEqual([]);
  });

  it("uploads the browser record once when the server holds none", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save(HISTORY);
    const { api, saved } = fakeApi(null);
    await pullTutorialProgress(local, api);
    await vi.waitFor(() => expect(saved).toEqual([recordOf(HISTORY)]));
    expect(local.load()).toEqual(HISTORY);
  });

  it("treats a server record that fails the loader as none", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save(HISTORY);
    const { api, saved } = fakeApi({ ...recordOf(WELCOME), stepId: "no-such-step" });
    await pullTutorialProgress(local, api);
    expect(local.load()).toEqual(HISTORY);
    await vi.waitFor(() => expect(saved).toEqual([recordOf(HISTORY)]));
  });

  it("uploads nothing when neither side holds a record", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    const { api, saved } = fakeApi(null);
    await pullTutorialProgress(local, api);
    expect(local.load()).toBeNull();
    expect(saved).toEqual([]);
  });

  it("AC-2: saves reach the server in order, one call at a time, the latest last", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    const sent: unknown[] = [];
    const releases: (() => void)[] = [];
    const api: TutorialProgressApi = {
      load: async () => null,
      save: (record) =>
        new Promise<void>((resolve) => {
          sent.push(record);
          releases.push(resolve);
        }),
    };
    const synced = createSyncedTutorialProgress(local, api);
    synced.save(WELCOME);
    synced.save({ ...WELCOME, stepId: "big-picture" });
    synced.save(HISTORY);
    // The browser copy holds the latest save at once.
    expect(synced.load()).toEqual(HISTORY);
    expect(sent).toEqual([recordOf(WELCOME)]);

    releases.shift()?.();
    await vi.waitFor(() => expect(sent).toHaveLength(2));
    expect(sent[1]).toEqual(recordOf(HISTORY));
    releases.shift()?.();
    await Promise.resolve();
    expect(sent).toHaveLength(2);
  });
});

describe("REQ-003 local fallback", () => {
  it("AC-1: the pull stops after 2 s and leaves the browser copy", async () => {
    vi.useFakeTimers();
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save(WELCOME);
    const api: TutorialProgressApi = { load: () => new Promise(() => undefined), save: vi.fn(async () => undefined) };
    let done = false;
    const pull = pullTutorialProgress(local, api).then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(1_999);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await pull;
    expect(done).toBe(true);
    expect(local.load()).toEqual(WELCOME);
    expect(api.save).not.toHaveBeenCalled();
  });

  it("AC-2: a failing server leaves the browser copy saved and no error escapes", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save(WELCOME);
    const { api } = fakeApi(null, { fail: true });
    await expect(pullTutorialProgress(local, api)).resolves.toBeUndefined();
    expect(local.load()).toEqual(WELCOME);

    const synced = createSyncedTutorialProgress(local, api);
    synced.save(HISTORY);
    await vi.waitFor(() => expect(api.save).toHaveBeenCalledTimes(1));
    expect(local.load()).toEqual(HISTORY);
    // The next save tries the server again.
    synced.save(WELCOME);
    await vi.waitFor(() => expect(api.save).toHaveBeenCalledTimes(2));
  });

  it("clear empties the browser copy only", () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    const { api } = fakeApi(null);
    const synced = createSyncedTutorialProgress(local, api);
    synced.save(HISTORY);
    synced.clear();
    expect(local.load()).toBeNull();
  });
});

describe("0000035 REQ-002 retry after a refusal (ADR-0049)", () => {
  /** An API whose first save answers 429 and later saves succeed. */
  function limitedApi() {
    const sent: unknown[] = [];
    let refuse = true;
    const api: TutorialProgressApi = {
      load: vi.fn(async () => null),
      save: vi.fn(async (record: unknown) => {
        sent.push(record);
        if (refuse) {
          refuse = false;
          throw new TutorialProgressApiError(429);
        }
      }),
    };
    return { api, sent };
  }

  it("AC-1: a refused record goes again after 10 s", async () => {
    vi.useFakeTimers();
    const { api, sent } = limitedApi();
    const synced = createSyncedTutorialProgress(createTutorialProgress("ada", "c1", memoryStorage()), api);
    synced.save(HISTORY);
    await vi.advanceTimersByTimeAsync(0);
    expect(sent).toEqual([recordOf(HISTORY)]);
    await vi.advanceTimersByTimeAsync(TUTORIAL_PROGRESS_RETRY_MS - 1);
    expect(sent).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(sent).toEqual([recordOf(HISTORY), recordOf(HISTORY)]);
    await vi.advanceTimersByTimeAsync(TUTORIAL_PROGRESS_RETRY_MS * 3);
    expect(sent).toHaveLength(2);
  });

  it("AC-2: saves during the wait send only the latest record when it ends", async () => {
    vi.useFakeTimers();
    const { api, sent } = limitedApi();
    const synced = createSyncedTutorialProgress(createTutorialProgress("ada", "c1", memoryStorage()), api);
    synced.save(WELCOME);
    await vi.advanceTimersByTimeAsync(0);
    synced.save({ ...WELCOME, stepId: "big-picture" });
    synced.save(HISTORY);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(sent).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(TUTORIAL_PROGRESS_RETRY_MS);
    expect(sent).toEqual([recordOf(WELCOME), recordOf(HISTORY)]);
  });
});

describe("0000036 trimmed record on large canvases (ADR-0050)", () => {
  /** A start snapshot of n domain events, each with a UUID-length id. */
  function bigStart(n: number): TutorialProgress["start"] {
    return {
      phase: "big-picture",
      stickies: Array.from({ length: n }, (_, i) => ({
        id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
        kind: "domain-event" as const,
        x: 12345.5 + i,
        y: -6789.25,
        note: false,
        pivotal: false,
        validated: false,
      })),
    };
  }
  const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

  it("REQ-001 AC-1: a record over 256 KiB goes with no start stickies and the trimmed flag", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    const { api, saved } = fakeApi(null);
    const big: TutorialProgress = { ...HISTORY, start: bigStart(3_000) };
    expect(bytes(recordOf(big))).toBeGreaterThan(MAX_SERVER_PROGRESS_BYTES);
    createSyncedTutorialProgress(local, api).save(big);
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toEqual({
      version: 3,
      stepId: "history",
      start: { phase: "big-picture", stickies: [], trimmed: true },
      events: ["history-opened"],
      heard: true,
    });
    expect(bytes(saved[0])).toBeLessThan(MAX_SERVER_PROGRESS_BYTES);
    // The browser copy keeps the full start.
    expect(local.load()?.start.stickies).toHaveLength(3_000);
    expect(local.load()?.startTrimmed).toBeUndefined();
  });

  it("REQ-001 AC-2: a small record goes whole", async () => {
    const { api, saved } = fakeApi(null);
    const small: TutorialProgress = { ...HISTORY, start: bigStart(10) };
    createSyncedTutorialProgress(createTutorialProgress("ada", "c1", memoryStorage()), api).save(small);
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toEqual(recordOf(small));
  });

  it("REQ-001: a trimmed record parses with startTrimmed and survives the browser copy", () => {
    const trimmed = { version: 3, stepId: "history", start: { phase: "big-picture", stickies: [], trimmed: true }, events: [], heard: false };
    const progress = parseProgressRecord(trimmed);
    expect(progress).toEqual({ stepId: "history", start: { phase: "big-picture", stickies: [] }, events: [], heard: false, startTrimmed: true });
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save(progress!);
    expect(local.load()?.startTrimmed).toBe(true);
  });

  it("REQ-002 AC-1: the pull keeps the browser start when a trimmed record names the same step", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save({ ...HISTORY, events: [], heard: false });
    const remote = { version: 3, stepId: "history", start: { phase: "big-picture", stickies: [], trimmed: true }, events: ["history-opened"], heard: true };
    await pullTutorialProgress(local, fakeApi(remote).api);
    expect(local.load()).toEqual(HISTORY);
  });

  it("REQ-002: the pull saves a trimmed record for another step as it is", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    local.save(WELCOME);
    const remote = { version: 3, stepId: "history", start: { phase: "big-picture", stickies: [], trimmed: true }, events: [], heard: false };
    await pullTutorialProgress(local, fakeApi(remote).api);
    expect(local.load()).toEqual({ stepId: "history", start: { phase: "big-picture", stickies: [] }, events: [], heard: false, startTrimmed: true });
  });
});

describe("0000176 U4 book-tutorial: server records with removed step ids", () => {
  it("a server record for a removed step id maps to its nearest new step", () => {
    const start = { phase: "big-picture", stickies: [] };
    expect(parseProgressRecord({ version: 3, stepId: "first-event", start })?.stepId).toBe("chaotic-exploration");
    expect(parseProgressRecord({ version: 3, stepId: "hotspots", start })?.stepId).toBe("problems-opportunities");
    expect(parseProgressRecord({ version: 1, step: 4, start })?.stepId).toBe("arrange-timeline");
  });

  it("the pull saves a mapped record to the browser copy", async () => {
    const local = createTutorialProgress("ada", "c1", memoryStorage());
    const remote = { version: 3, stepId: "timeline", start: { phase: "big-picture", stickies: [] }, events: [], heard: false };
    await pullTutorialProgress(local, fakeApi(remote).api);
    expect(local.load()?.stepId).toBe("arrange-timeline");
  });
});
