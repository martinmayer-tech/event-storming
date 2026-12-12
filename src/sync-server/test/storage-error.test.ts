// 0000038 REQ-001: failed progress and history page queries log storage-error with the pg code (ADR-0052).
import type pg from "pg";
import { describe, expect, it } from "vitest";
import { createPostgresHistoryStore } from "../src/history";
import type { LogEvent } from "../src/index";
import { errorCode } from "../src/storageError";
import { createPostgresTutorialProgressStore, type ProgressRecord } from "../src/tutorialProgress";

const RECORD: ProgressRecord = {
  version: 3,
  stepId: "history",
  start: { phase: "chaotic-exploration", stickies: [] },
  events: ["history-opened"],
  heard: true,
};

/** A pool whose every query rejects with a pg error that holds a code and a secret message. */
function failingPool(code: string): { pool: pg.Pool; failure: Error } {
  const failure = Object.assign(new Error("connect postgres://user:secret@db/canvas failed"), { code });
  const reject = async () => {
    throw failure;
  };
  return { pool: { query: reject, connect: reject } as unknown as pg.Pool, failure };
}

function recorder(): { events: LogEvent[]; log: (event: LogEvent) => void } {
  const events: LogEvent[] = [];
  return { events, log: (event) => events.push(event) };
}

describe("0000038 REQ-001 storage error logs", () => {
  it("returns the string code of an error, or undefined", () => {
    expect(errorCode(Object.assign(new Error("x"), { code: "57P01" }))).toBe("57P01");
    expect(errorCode(Object.assign(new Error("x"), { code: 7 }))).toBeUndefined();
    expect(errorCode(new Error("x"))).toBeUndefined();
    expect(errorCode(null)).toBeUndefined();
  });

  it("AC-1: a failed progress read or write logs its code and throws the same error", async () => {
    const { pool, failure } = failingPool("57P01");
    const { events, log } = recorder();
    const store = createPostgresTutorialProgressStore({ pool, log });
    await expect(store.get("canvas-a", "ada")).rejects.toBe(failure);
    await expect(store.put("canvas-a", "ada", RECORD)).rejects.toBe(failure);
    expect(events).toEqual([
      { event: "storage-error", canvasId: "canvas-a", code: "57P01" },
      { event: "storage-error", canvasId: "canvas-a", code: "57P01" },
    ]);
  });

  it("AC-1: a failed history page read logs its code and throws the same error", async () => {
    const { pool, failure } = failingPool("ECONNREFUSED");
    const { events, log } = recorder();
    const store = createPostgresHistoryStore({ pool, log });
    await expect(store.page("canvas-b", undefined, 50)).rejects.toBe(failure);
    expect(events).toEqual([{ event: "storage-error", canvasId: "canvas-b", code: "ECONNREFUSED" }]);
  });

  it("AC-2: the line holds no record, subject, or message", async () => {
    const { pool } = failingPool("57P01");
    const { events, log } = recorder();
    const store = createPostgresTutorialProgressStore({ pool, log });
    await store.put("canvas-a", "ada", RECORD).catch(() => undefined);
    expect(Object.keys(events[0] ?? {}).sort()).toEqual(["canvasId", "code", "event"]);
    expect(JSON.stringify(events)).not.toMatch(/ada|secret|history-opened/);
  });
});
