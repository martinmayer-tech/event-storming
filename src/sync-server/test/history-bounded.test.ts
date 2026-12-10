import { addSticky, updateSticky } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  HISTORY_QUEUE_CAP,
  createHistoryRecorder,
  createMemoryHistoryStore,
  type HistoryEntry,
  type HistoryStore,
} from "../src/history";

type LogEvent = Record<string, unknown>;

const CANVAS = "bounded-canvas";
const START = new Date("2026-12-10T09:00:00.000Z");

function connectionOrigin(subject: string, name: string): unknown {
  return {
    source: "connection",
    connection: { context: { kind: "human", subject, role: "editor", expiresAt: 0, name } },
  };
}

const ada = connectionOrigin("ada-sub", "ada");
const bob = connectionOrigin("bob-sub", "bob");

/** A memory store whose writes wait until the test opens the gate, as a lagging database does. */
function gatedStore(): { store: HistoryStore; open: () => void; writes: () => number } {
  const inner = createMemoryHistoryStore();
  let release: () => void = () => undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let count = 0;
  return {
    store: {
      async append(entry) {
        count += 1;
        await gate;
        return inner.append(entry);
      },
      async mergeLatest(canvasId, id, at, excerpt) {
        count += 1;
        await gate;
        return inner.mergeLatest(canvasId, id, at, excerpt);
      },
      page: (canvasId, before, limit) => inner.page(canvasId, before, limit),
    },
    open: () => release(),
    writes: () => count,
  };
}

/** Strips entry and sticky ids, which differ between two runs, so the runs compare by content. */
function shape(entries: HistoryEntry[]) {
  return entries.map(({ at, actor, action, stickyKind, excerpt }) => ({ at, actor, action, stickyKind, excerpt }));
}

type Step = (document: Y.Doc) => void;

/** Runs the same steps against a store with no lag, for the uncoalesced result. */
async function replay(steps: Step[]): Promise<HistoryEntry[]> {
  vi.setSystemTime(START);
  const store = createMemoryHistoryStore();
  const recorder = createHistoryRecorder({ store, log: () => undefined, onEntry: () => undefined });
  const document = new Y.Doc();
  const stop = recorder.attach(CANVAS, document);
  // The queue drains after each step, so no update waits behind another.
  for (const step of steps) {
    step(document);
    await recorder.idle();
  }
  stop();
  return (await store.page(CANVAS, undefined, 100)).entries;
}

describe("req-001 bounded history writes", () => {
  let logs: LogEvent[];

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(START);
    logs = [];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function runGated(steps: Step[]) {
    const gated = gatedStore();
    const pushed: HistoryEntry[] = [];
    const recorder = createHistoryRecorder({
      store: gated.store,
      log: (event) => logs.push(event),
      onEntry: (_canvasId, entry) => pushed.push(entry),
    });
    const document = new Y.Doc();
    const stop = recorder.attach(CANVAS, document);
    for (const step of steps) step(document);
    gated.open();
    await recorder.idle();
    stop();
    const entries = (await gated.store.page(CANVAS, undefined, 2000)).entries;
    return { entries, writes: gated.writes(), pushed };
  }

  describe("AC-1 queued updates coalesce", () => {
    it("turns a 50-frame drag behind a slow write into one merge with the last text", async () => {
      let id = "";
      const drag: Step[] = [
        (document) => {
          document.transact(() => {
            id = addSticky(document, { text: "start", kind: "command", x: 0, y: 0 }).id;
          }, ada);
        },
        ...Array.from({ length: 50 }, (_, index): Step => (document) => {
          vi.advanceTimersByTime(16);
          document.transact(() => updateSticky(document, id, { text: `frame ${index + 1}`, x: index }), ada);
        }),
      ];
      const lagged = await runGated(drag);
      expect(lagged.writes).toBe(2);
      expect(lagged.entries).toHaveLength(1);
      expect(lagged.entries[0]).toMatchObject({ action: "add", excerpt: "frame 50" });
      expect(lagged.pushed).toHaveLength(2);
      expect(shape(lagged.entries)).toEqual(shape(await replay(drag)));
    });

    it("keeps a separate entry when the gap between queued updates passes 5 s", async () => {
      let id = "";
      const edits: Step[] = [
        (document) =>
          document.transact(() => {
            id = addSticky(document, { text: "start", x: 0, y: 0 }).id;
          }, ada),
        (document) => {
          vi.advanceTimersByTime(1000);
          document.transact(() => updateSticky(document, id, { text: "soon" }), ada);
        },
        (document) => {
          vi.advanceTimersByTime(6000);
          document.transact(() => updateSticky(document, id, { text: "later" }), ada);
        },
      ];
      const lagged = await runGated(edits);
      expect(lagged.entries.map((entry) => [entry.action, entry.excerpt])).toEqual([
        ["update", "later"],
        ["add", "soon"],
      ]);
      expect(shape(lagged.entries)).toEqual(shape(await replay(edits)));
    });

    it("coalesces per actor, so another writer keeps its own entry", async () => {
      let id = "";
      const edits: Step[] = [
        (document) =>
          document.transact(() => {
            id = addSticky(document, { text: "start", x: 0, y: 0 }).id;
          }, bob),
        (document) => {
          vi.advanceTimersByTime(6000);
          document.transact(() => updateSticky(document, id, { text: "ada one" }), ada);
        },
        (document) => {
          vi.advanceTimersByTime(100);
          document.transact(() => updateSticky(document, id, { text: "bob edit" }), bob);
        },
        (document) => {
          vi.advanceTimersByTime(100);
          document.transact(() => updateSticky(document, id, { text: "ada two" }), ada);
        },
      ];
      const lagged = await runGated(edits);
      expect(lagged.entries.map((entry) => [entry.actor.name, entry.action, entry.excerpt])).toEqual([
        ["bob", "update", "bob edit"],
        ["ada", "update", "ada two"],
        ["bob", "add", "start"],
      ]);
      expect(shape(lagged.entries)).toEqual(shape(await replay(edits)));
    });
  });

  describe("AC-2 each canvas queue holds at most HISTORY_QUEUE_CAP writes", () => {
    it("drops adds past the cap and logs history-dropped at the first drop and at the drain", async () => {
      expect(HISTORY_QUEUE_CAP).toBe(1000);
      const lagged = await runGated([
        (document) => {
          for (let i = 0; i < HISTORY_QUEUE_CAP + 5; i++) {
            document.transact(() => addSticky(document, { text: `n${i}`, x: i, y: 0 }), ada);
          }
        },
      ]);
      expect(lagged.entries).toHaveLength(HISTORY_QUEUE_CAP);
      expect(lagged.entries[0]?.excerpt).toBe(`n${HISTORY_QUEUE_CAP - 1}`);
      const dropped = logs.filter((event) => event.event === "history-dropped");
      expect(dropped).toEqual([
        { event: "history-dropped", canvasId: CANVAS, dropped: 1 },
        { event: "history-dropped", canvasId: CANVAS, dropped: 5 },
      ]);
      for (const event of dropped) expect(Object.keys(event).sort()).toEqual(["canvasId", "dropped", "event"]);
    });

    it("accepts writes again once the queue drains", async () => {
      const gated = gatedStore();
      const recorder = createHistoryRecorder({
        store: gated.store,
        log: (event) => logs.push(event),
        onEntry: () => undefined,
      });
      const document = new Y.Doc();
      const stop = recorder.attach(CANVAS, document);
      for (let i = 0; i < HISTORY_QUEUE_CAP + 1; i++) {
        document.transact(() => addSticky(document, { text: `n${i}`, x: i, y: 0 }), ada);
      }
      gated.open();
      await recorder.idle();
      document.transact(() => addSticky(document, { text: "after", x: 0, y: 0 }), ada);
      await recorder.idle();
      stop();
      const page = await gated.store.page(CANVAS, undefined, 1);
      expect(page.entries[0]?.excerpt).toBe("after");
      expect(logs.filter((event) => event.event === "history-dropped")).toHaveLength(2);
    });
  });
});
