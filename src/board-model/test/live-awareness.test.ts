import { describe, expect, it } from "vitest";
import {
  LOCK_TIMEOUT_MS,
  MAX_COORDINATE,
  MAX_EDITING_IDS,
  lockHolders,
  parseCursor,
  parseEditing,
  parseLiveUser,
  parseStampedEditing,
  type LockClaim,
} from "../src/index";

const ana = { id: "ana-sub", name: "Ana" };
const ben = { id: "ben-sub", name: "Ben" };

function claim(clientId: number, user: { id: string; name: string }, ids: string[], since: number, seenAt = 0): LockClaim {
  return { clientId, user, editing: { ids, mode: "edit", since }, seenAt };
}

/** The awareness shapes and the lock rule of ADR-0209. */
describe("req-001-awareness-hook (0000206)", () => {
  it("AC-1: a cursor holds two finite board coordinates within the range", () => {
    expect(parseCursor({ x: 10.5, y: -4 })).toEqual({ x: 10.5, y: -4 });
    expect(parseCursor({ x: 1, y: 2, extra: "dropped" })).toEqual({ x: 1, y: 2 });
    expect(parseCursor(null)).toBeNull();
    for (const bad of [{ x: "1", y: 2 }, { x: Number.NaN, y: 0 }, { x: MAX_COORDINATE * 2, y: 0 }, [1, 2], "1,2", undefined]) {
      expect(parseCursor(bad)).toBeUndefined();
    }
  });

  it("AC-1: an edit field holds known modes and a bounded list of short ids", () => {
    expect(parseEditing({ ids: ["a-1", "a-1", "B-2"], mode: "drag" })).toEqual({ ids: ["a-1", "B-2"], mode: "drag" });
    expect(parseEditing(null)).toBeNull();
    const many = Array.from({ length: MAX_EDITING_IDS + 1 }, (_, index) => `id-${index}`);
    for (const bad of [
      { ids: [], mode: "edit" },
      { ids: ["a"], mode: "paint" },
      { ids: many, mode: "edit" },
      { ids: ["x".repeat(65)], mode: "edit" },
      { ids: ["<script>"], mode: "edit" },
      { ids: [7], mode: "edit" },
      { ids: "a", mode: "edit" },
    ]) {
      expect(parseEditing(bad)).toBeUndefined();
    }
  });

  it("AC-2: a stamped edit needs a finite time, and a user needs a short id and name", () => {
    expect(parseStampedEditing({ ids: ["a"], mode: "add", since: 5 })).toEqual({ ids: ["a"], mode: "add", since: 5 });
    expect(parseStampedEditing({ ids: ["a"], mode: "add" })).toBeUndefined();
    expect(parseLiveUser({ id: "s", name: "Ana", other: 1 })).toEqual({ id: "s", name: "Ana" });
    expect(parseLiveUser({ id: "", name: "Ana" })).toBeUndefined();
    expect(parseLiveUser({ id: "s", name: "x".repeat(65) })).toBeUndefined();
    expect(parseLiveUser({ id: "s", name: "😀".repeat(64) })).toEqual({ id: "s", name: "😀".repeat(64) });
  });

  it("AC-4: the earliest edit holds a sticky, and the lower client id breaks a tie", () => {
    const holders = lockHolders([claim(9, ben, ["S1", "s2"], 200), claim(5, ana, ["s1"], 100), claim(3, ben, ["s3"], 100), claim(2, ana, ["s3"], 100)], 0);
    expect(holders.get("s1")?.user).toEqual(ana);
    expect(holders.get("s2")?.user).toEqual(ben);
    expect(holders.get("s3")?.clientId).toBe(2);
    expect(holders.get("s1")).toMatchObject({ mode: "edit", since: 100 });
  });

  it("AC-4: a claim not heard for the lock timeout holds nothing", () => {
    const claims = [claim(1, ana, ["s1"], 0, 1000)];
    expect(lockHolders(claims, 1000 + LOCK_TIMEOUT_MS).has("s1")).toBe(true);
    expect(lockHolders(claims, 1001 + LOCK_TIMEOUT_MS).has("s1")).toBe(false);
  });
});
