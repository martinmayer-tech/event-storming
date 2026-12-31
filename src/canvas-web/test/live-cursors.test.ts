// 0000206 REQ-002 and REQ-003: the awareness pacer, the cursor ease, and the lock rule of the page (ADR-0209).
import { AWARENESS_RATE_LIMIT, LOCK_TIMEOUT_MS } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import {
  AWARENESS_SEND_INTERVAL_MS,
  CLIENT_AWARENESS_LIMIT,
  createAwarenessPacer,
  type PacerTimers,
} from "../src/awarenessPacer";
import { CURSOR_EASE_MS, moveTrack, trackDone, trackPoint } from "../src/cursorEase";
import { authorColour } from "../src/authorColour";
import {
  CURSOR_IDLE_MS,
  holdMessage,
  readPeers,
  remoteHolds,
  shownCursors,
  type AwarenessView,
  type RemotePeer,
} from "../src/livePeers";

/** A clock and timers that a test moves by hand. */
function fakeTimers(): PacerTimers & { advance(ms: number): void } {
  let now = 0;
  let next = 1;
  const timers = new Map<number, { at: number; run: () => void }>();
  return {
    now: () => now,
    setTimer(run, ms) {
      const id = next++;
      timers.set(id, { at: now + ms, run });
      return id;
    },
    clearTimer(handle) {
      timers.delete(handle as number);
    },
    advance(ms) {
      const end = now + ms;
      for (;;) {
        const due = [...timers.entries()].filter(([, timer]) => timer.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        timers.delete(due[0]);
        now = due[1].at;
        due[1].run();
      }
      now = end;
    },
  };
}

describe("req-002-cursors (0000206): the pacer", () => {
  it("AC-1: a pointer that moves every 16 ms sends at most one update a send interval, with its newest point", () => {
    const timers = fakeTimers();
    const sent: Array<{ at: number; fields: Record<string, unknown> }> = [];
    const pacer = createAwarenessPacer({ heartbeatMs: 4000, timers, send: (fields) => sent.push({ at: timers.now(), fields }) });
    pacer.start();
    for (let step = 0; step < 625; step += 1) {
      pacer.set("cursor", { x: step, y: 0 });
      timers.advance(16);
    }
    // 10 s of moves.
    expect(sent.length).toBeLessThanOrEqual(CLIENT_AWARENESS_LIMIT);
    expect(sent.length).toBeGreaterThanOrEqual(30);
    for (let index = 1; index < sent.length; index += 1) expect(sent[index]!.at - sent[index - 1]!.at).toBeGreaterThanOrEqual(AWARENESS_SEND_INTERVAL_MS);
    // The last point goes out once the gap ends.
    timers.advance(AWARENESS_SEND_INTERVAL_MS);
    expect(sent.at(-1)?.fields.cursor).toEqual({ x: 624, y: 0 });
    expect(CLIENT_AWARENESS_LIMIT).toBeLessThan(AWARENESS_RATE_LIMIT);
  });

  it("AC-1: the heartbeat, the edit, and the cursor share the window, and every update fits under the server cap", () => {
    const timers = fakeTimers();
    const times: number[] = [];
    const pacer = createAwarenessPacer({ heartbeatMs: 4000, timers, send: () => times.push(timers.now()), gapMs: 0 });
    pacer.start();
    for (let step = 0; step < 2000; step += 1) {
      pacer.set(step % 3 === 0 ? "editing" : "cursor", step);
      timers.advance(10);
    }
    for (let index = 0; index < times.length; index += 1) {
      const window = times.filter((at) => at > times[index]! - 10_000 && at <= times[index]!);
      expect(window.length).toBeLessThanOrEqual(CLIENT_AWARENESS_LIMIT);
    }
  });

  it("AC-1: one update carries every field that changed since the last, and the heartbeat waits for quiet", () => {
    const timers = fakeTimers();
    const sent: Record<string, unknown>[] = [];
    const pacer = createAwarenessPacer({ heartbeatMs: 4000, timers, send: (fields) => sent.push(fields) });
    pacer.start();
    pacer.set("cursor", { x: 1, y: 1 });
    pacer.set("editing", { ids: ["a"], mode: "edit" });
    pacer.set("cursor", { x: 2, y: 2 });
    timers.advance(AWARENESS_SEND_INTERVAL_MS);
    expect(sent).toEqual([{ cursor: { x: 1, y: 1 } }, { editing: { ids: ["a"], mode: "edit" }, cursor: { x: 2, y: 2 } }]);
    timers.advance(3999);
    expect(sent).toHaveLength(2);
    timers.advance(1);
    expect(Object.keys(sent[2] ?? {})).toEqual(["heartbeat"]);
  });

  it("AC-1: a stopped pacer sends nothing and sends what waits once it starts", () => {
    const timers = fakeTimers();
    const sent: Record<string, unknown>[] = [];
    const pacer = createAwarenessPacer({ heartbeatMs: 4000, timers, send: (fields) => sent.push(fields) });
    pacer.set("editing", null);
    timers.advance(20_000);
    expect(sent).toEqual([]);
    pacer.start();
    expect(sent).toEqual([{ editing: null }]);
    pacer.stop();
    timers.advance(20_000);
    expect(sent).toHaveLength(1);
  });
});

describe("req-002-cursors (0000206): the ease", () => {
  it("AC-2: a cursor eases from where it shows to the new point over one send interval", () => {
    const first = moveTrack(null, { x: 0, y: 0 }, 0, false);
    expect(trackPoint(first, 0)).toEqual({ x: 0, y: 0 });
    const second = moveTrack(first, { x: 300, y: 600 }, 1000, false);
    expect(CURSOR_EASE_MS).toBe(AWARENESS_SEND_INTERVAL_MS);
    expect(trackPoint(second, 1000)).toEqual({ x: 0, y: 0 });
    expect(trackPoint(second, 1150)).toEqual({ x: 150, y: 300 });
    expect(trackDone(second, 1150)).toBe(false);
    expect(trackPoint(second, 1300)).toEqual({ x: 300, y: 600 });
    expect(trackDone(second, 1300)).toBe(true);
    // A new point mid-move starts from the point on show, so the cursor never jumps.
    const third = moveTrack(second, { x: 0, y: 0 }, 1150, false);
    expect(trackPoint(third, 1150)).toEqual({ x: 150, y: 300 });
    expect(trackPoint(third, 1300)).toEqual({ x: 75, y: 150 });
  });

  it("AC-3: with reduced motion, a cursor moves to its new point at once", () => {
    const first = moveTrack(null, { x: 0, y: 0 }, 0, true);
    const second = moveTrack(first, { x: 300, y: 600 }, 1000, true);
    expect(trackPoint(second, 1000)).toEqual({ x: 300, y: 600 });
    expect(trackDone(second, 1000)).toBe(true);
  });
});

function awareness(states: Array<[number, Record<string, unknown>]>, lastUpdated = 0): AwarenessView {
  return {
    clientID: 1,
    getStates: () => new Map(states),
    meta: new Map(states.map(([id]) => [id, { lastUpdated }])),
  };
}

const ana = { id: "ana-sub", name: "Ana" };
const ben = { id: "ben-sub", name: "Ben" };

describe("req-002 and req-003 (0000206): the peers", () => {
  it("REQ-002 AC-2: reads each other page with a stamped user, in the person's author colour", () => {
    const peers = readPeers(
      awareness([
        [1, { user: { id: "me", name: "Me" }, cursor: { x: 1, y: 1 } }],
        [2, { user: ana, cursor: { x: 10, y: 20 } }],
        [3, { cursor: { x: 5, y: 5 } }],
        [4, { user: ben, cursor: { x: "a" }, editing: { ids: ["s1"], mode: "edit", since: 7 } }],
      ]),
      new Map(),
      100,
    );
    expect([...peers.keys()]).toEqual([2, 4]);
    expect(peers.get(2)).toMatchObject({ user: ana, colour: authorColour("ana-sub"), cursor: { x: 10, y: 20 }, cursorAt: 100 });
    expect(peers.get(4)).toMatchObject({ cursor: null, editing: { ids: ["s1"], mode: "edit", since: 7 } });
  });

  it("REQ-002 AC-4: a cursor that has not moved for the idle time hides, and a move shows it again", () => {
    const view = awareness([[2, { user: ana, cursor: { x: 10, y: 20 } }]]);
    const first = readPeers(view, new Map(), 0);
    const still = readPeers(view, first, CURSOR_IDLE_MS + 1);
    expect(still.get(2)?.cursorAt).toBe(0);
    expect(shownCursors(still.values(), CURSOR_IDLE_MS)).toHaveLength(1);
    expect(shownCursors(still.values(), CURSOR_IDLE_MS + 1)).toHaveLength(0);
    const moved = readPeers(awareness([[2, { user: ana, cursor: { x: 11, y: 20 } }]]), still, CURSOR_IDLE_MS + 2);
    expect(shownCursors(moved.values(), CURSOR_IDLE_MS + 2)).toHaveLength(1);
  });

  function peer(clientId: number, user: { id: string; name: string }, ids: string[], since: number, seenAt = 0): RemotePeer {
    return { clientId, user, colour: authorColour(user.id), cursor: null, cursorAt: 0, editing: { ids, mode: "edit", since }, voice: null, seenAt };
  }

  it("REQ-003 AC-1 and AC-4: another person's earlier edit holds a sticky, and this page's earlier edit keeps it", () => {
    const self = { id: "me", name: "Me" };
    const peers = [peer(2, ana, ["S1"], 100), peer(3, ben, ["s2"], 300)];
    const own = { clientId: 1, editing: { ids: ["s2"], mode: "edit" as const }, since: 200 };
    const holds = remoteHolds(peers, own, 0, self);
    expect(holds.get("s1")).toEqual({ stickyId: "s1", name: "Ana", colour: authorColour("ana-sub"), mode: "edit" });
    expect(holds.has("s2")).toBe(false);
    // The page that started later sees the other edit win.
    expect(remoteHolds(peers, { ...own, since: 400 }, 0, self).get("s2")?.name).toBe("Ben");
    // Until the server names the start, this page keeps its own edit.
    expect(remoteHolds(peers, { ...own, since: null }, 0, self).has("s2")).toBe(false);
  });

  it("REQ-003 AC-1: a lock ends once its page goes quiet for the lock timeout", () => {
    const peers = [peer(2, ana, ["s1"], 100, 1000)];
    expect(remoteHolds(peers, null, 1000 + LOCK_TIMEOUT_MS, ben).has("s1")).toBe(true);
    expect(remoteHolds(peers, null, 1001 + LOCK_TIMEOUT_MS, ben).has("s1")).toBe(false);
  });

  it("REQ-003 AC-2: another tab of the same person holds nothing", () => {
    const peers = [peer(2, ana, ["s1"], 100), peer(3, ben, ["s2"], 100)];
    const holds = remoteHolds(peers, null, 0, ana);
    expect(holds.has("s1")).toBe(false);
    expect(holds.get("s2")?.name).toBe("Ben");
  });

  it("REQ-003 AC-3: the lock words name the person and what they do, in text", () => {
    expect(holdMessage({ name: "Ana", mode: "edit" })).toBe("Locked: Ana is editing this sticky");
    expect(holdMessage({ name: "Ana", mode: "drag" })).toBe("Locked: Ana is moving this sticky");
    expect(holdMessage({ name: "Ana", mode: "add" })).toBe("Locked: Ana is adding this sticky");
  });
});
