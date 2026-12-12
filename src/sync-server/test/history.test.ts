import { addSticky, deleteSticky, importCanvas, parseCanvasJson, updateSticky } from "@event-storming/board-model";
import * as Y from "yjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  HISTORY_CAP,
  createHistoryRecorder,
  createMemoryHistoryStore,
  excerptOf,
  type HistoryEntry,
  type HistoryStore,
} from "../src/history";

type LogEvent = Record<string, unknown>;

const CANVAS = "history-canvas";
const START = new Date("2026-12-10T09:00:00.000Z");

/** The origin of a REST write, as canvasApi passes its RestContext. */
function restOrigin(kind: "human" | "agent", id: string, name: string): unknown {
  return {
    source: "local",
    context: { source: "rest", kind, subject: kind === "agent" ? `agent:${id}` : id, role: "editor", actor: { kind, id }, name },
  };
}

/** The origin of a Yjs client update, as Hocuspocus passes its connection. */
function connectionOrigin(subject: string, name: string): unknown {
  return {
    source: "connection",
    connection: { context: { kind: "human", subject, role: "editor", expiresAt: 0, name } },
  };
}

const summariser = restOrigin("agent", "token-1", "Summariser");
const ada = connectionOrigin("ada-sub", "ada");

describe("history recorder", () => {
  let store: HistoryStore;
  let document: Y.Doc;
  let logs: LogEvent[];
  let pushed: HistoryEntry[];
  let recorder: ReturnType<typeof createHistoryRecorder>;
  let detach: () => void;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(START);
    store = createMemoryHistoryStore();
    document = new Y.Doc();
    logs = [];
    pushed = [];
    recorder = createHistoryRecorder({
      store,
      log: (event) => logs.push(event),
      onEntry: (_canvasId, entry) => pushed.push(entry),
    });
    detach = recorder.attach(CANVAS, document);
  });

  afterEach(() => {
    detach();
    vi.useRealTimers();
  });

  async function all(): Promise<HistoryEntry[]> {
    await recorder.idle();
    return (await store.page(CANVAS, undefined, 100)).entries;
  }

  describe("req-003 AC-1 each change gives one entry with its actor", () => {
    it("records add by the agent, then update, update, and delete by ada", async () => {
      const long = "a".repeat(40) + "b".repeat(40) + "c".repeat(40);
      let id = "";
      document.transact(() => {
        id = addSticky(document, { text: "first", kind: "command", x: 1, y: 2 }).id;
      }, summariser);
      vi.advanceTimersByTime(6000);
      document.transact(() => updateSticky(document, id, { text: long }), ada);
      vi.advanceTimersByTime(6000);
      document.transact(() => updateSticky(document, id, { x: 50, y: 60 }), ada);
      vi.advanceTimersByTime(6000);
      document.transact(() => deleteSticky(document, id), ada);

      const entries = (await all()).reverse();
      expect(entries.map((entry) => [entry.action, entry.actor])).toEqual([
        ["add", { kind: "agent", id: "token-1", name: "Summariser" }],
        ["update", { kind: "human", id: "ada-sub", name: "ada" }],
        ["update", { kind: "human", id: "ada-sub", name: "ada" }],
        ["delete", { kind: "human", id: "ada-sub", name: "ada" }],
      ]);
      for (const entry of entries) {
        expect(entry.stickyId).toBe(id);
        expect(entry.stickyKind).toBe("command");
        expect(entry.id).toMatch(/^[0-9]{1,19}$/);
        expect(new Date(entry.at).toISOString()).toBe(entry.at);
      }
      expect(entries[0]?.excerpt).toBe("first");
      expect(entries[1]?.excerpt).toBe(long.slice(0, 80));
      expect(entries[1]?.excerpt).toHaveLength(80);
      expect(entries[3]?.excerpt).toBe(long.slice(0, 80));
      expect(entries[0]?.at).toBe(START.toISOString());
      expect(entries[3]?.at).toBe(new Date(START.getTime() + 18000).toISOString());
      expect(pushed.map((entry) => entry.id)).toEqual(entries.map((entry) => entry.id));
    });

    it("adds no entry for a document load or a transaction with no actor", async () => {
      const source = new Y.Doc();
      addSticky(source, { text: "loaded", x: 0, y: 0 });
      Y.applyUpdate(document, Y.encodeStateAsUpdate(source));
      const id = addSticky(document, { text: "no actor", x: 0, y: 0 }).id;
      document.transact(() => updateSticky(document, id, { text: "still none" }), { source: "redis" });
      document.transact(() => updateSticky(document, id, { text: "no name" }), connectionOrigin("", "x"));
      expect(await all()).toEqual([]);
      expect(pushed).toEqual([]);
    });

    it("keeps the excerpt of a delete from text set before the recorder attached", async () => {
      const other = new Y.Doc();
      const id = addSticky(other, { text: "loaded before attach", x: 0, y: 0 }).id;
      const recorded = createHistoryRecorder({ store, log: () => undefined, onEntry: () => undefined });
      const stop = recorded.attach(CANVAS, other);
      other.transact(() => deleteSticky(other, id), ada);
      await recorded.idle();
      stop();
      const [entry] = (await store.page(CANVAS, undefined, 10)).entries;
      expect(entry).toMatchObject({ action: "delete", stickyId: id, excerpt: "loaded before attach" });
    });

    it("writes one entry per sticky in a transaction that touches two stickies", async () => {
      document.transact(() => {
        addSticky(document, { text: "one", x: 0, y: 0 });
        addSticky(document, { text: "two", x: 0, y: 0 });
      }, ada);
      const entries = await all();
      expect(entries.map((entry) => entry.excerpt).sort()).toEqual(["one", "two"]);
    });

    it("stops recording after detach", async () => {
      detach();
      document.transact(() => addSticky(document, { text: "late", x: 0, y: 0 }), ada);
      expect(await all()).toEqual([]);
    });

    it("cuts an excerpt to 80 characters, counting code points", () => {
      expect(excerptOf("x".repeat(120))).toHaveLength(80);
      expect([...excerptOf("\u{1F600}".repeat(100))]).toHaveLength(80);
      expect(excerptOf("short")).toBe("short");
    });

    it("0000065 REQ-001 AC-1: swaps each NUL for U+FFFD and keeps the 80 code point cap", () => {
      expect(excerptOf("a\u0000b")).toBe("a\uFFFDb");
      expect([...excerptOf("\u0000".repeat(100))]).toEqual(Array(80).fill("\uFFFD"));
    });
  });

  describe("req-003 AC-2 the merge window and the cap bound the table", () => {
    it("merges 40 updates over 3 s into the add, and splits after 6 s", async () => {
      let id = "";
      document.transact(() => {
        id = addSticky(document, { text: "drag me", x: 0, y: 0 }).id;
      }, ada);
      for (let step = 1; step <= 40; step++) {
        vi.advanceTimersByTime(75);
        document.transact(() => updateSticky(document, id, { x: step, text: `drag ${step}` }), ada);
      }
      const merged = await all();
      expect(merged).toHaveLength(1);
      expect(merged[0]).toMatchObject({
        action: "add",
        excerpt: "drag 40",
        at: new Date(START.getTime() + 3000).toISOString(),
      });
      expect(new Set(pushed.map((entry) => entry.id)).size).toBe(1);
      expect(pushed.at(-1)).toEqual(merged[0]);

      vi.advanceTimersByTime(6000);
      document.transact(() => updateSticky(document, id, { x: 99 }), ada);
      const split = await all();
      expect(split).toHaveLength(2);
      expect(split[0]).toMatchObject({ action: "update", excerpt: "drag 40" });
    });

    it("keeps one entry for 50 moves in 2 s", async () => {
      const id = addSticky(document, { text: "moved", x: 0, y: 0 }).id;
      for (let step = 1; step <= 50; step++) {
        vi.advanceTimersByTime(40);
        document.transact(() => updateSticky(document, id, { x: step }), ada);
      }
      const entries = await all();
      expect(entries).toHaveLength(1);
      expect(entries[0]).toMatchObject({ action: "update", excerpt: "moved" });
    });

    it("does not merge an update into another actor's entry", async () => {
      let id = "";
      document.transact(() => {
        id = addSticky(document, { text: "shared", x: 0, y: 0 }).id;
      }, summariser);
      document.transact(() => updateSticky(document, id, { x: 5 }), ada);
      const entries = await all();
      expect(entries.map((entry) => [entry.action, entry.actor.name])).toEqual([
        ["update", "ada"],
        ["add", "Summariser"],
      ]);
    });

    it("never merges a delete", async () => {
      let id = "";
      document.transact(() => {
        id = addSticky(document, { text: "gone", x: 0, y: 0 }).id;
      }, ada);
      document.transact(() => deleteSticky(document, id), ada);
      expect((await all()).map((entry) => entry.action)).toEqual(["delete", "add"]);
    });

    it("0000072 REQ-001 AC-1: an update after the same actor's delete gets its own entry", async () => {
      let id = "";
      document.transact(() => {
        id = addSticky(document, { text: "gone", x: 0, y: 0 }).id;
      }, ada);
      vi.setSystemTime(new Date(START.getTime() + 6000));
      document.transact(() => deleteSticky(document, id), ada);
      const deletedAt = new Date(START.getTime() + 6000).toISOString();
      vi.setSystemTime(new Date(START.getTime() + 6500));
      const file = parseCanvasJson(
        JSON.stringify({
          format: "eventstorming-canvas",
          version: 1,
          canvasId: CANVAS,
          exportedAt: START.toISOString(),
          stickies: [{ id, kind: "domain-event", text: "restored", x: 0, y: 0, createdAt: 0 }],
        }),
      );
      document.transact(() => importCanvas(document, file), summariser);
      vi.setSystemTime(new Date(START.getTime() + 7000));
      document.transact(() => updateSticky(document, id, { text: "edited by ada" }), ada);
      const entries = await all();
      expect(entries.map((entry) => [entry.action, entry.actor.name, entry.excerpt])).toEqual([
        ["update", "ada", "edited by ada"],
        ["add", "Summariser", "restored"],
        ["delete", "ada", "gone"],
        ["add", "ada", "gone"],
      ]);
      expect(entries[2]?.at).toBe(deletedAt);
    });

    it("keeps the newest 10,000 entries per canvas in the memory store", async () => {
      const memory = createMemoryHistoryStore();
      const base = {
        at: START,
        actor: { kind: "human" as const, id: "ada-sub", name: "ada" },
        action: "add" as const,
        stickyId: "s",
        stickyKind: "command",
      };
      await memory.append({ ...base, canvasId: "other", excerpt: "other" });
      for (let i = 0; i < HISTORY_CAP + 5; i++) {
        await memory.append({ ...base, canvasId: CANVAS, excerpt: `n${i}` });
      }
      const pages: HistoryEntry[] = [];
      let before: string | undefined;
      do {
        const page = await memory.page(CANVAS, before, 100);
        pages.push(...page.entries);
        before = page.next ?? undefined;
      } while (before);
      expect(HISTORY_CAP).toBe(10000);
      expect(pages).toHaveLength(10000);
      expect(pages[0]?.excerpt).toBe(`n${HISTORY_CAP + 4}`);
      expect(pages.at(-1)?.excerpt).toBe("n5");
      expect((await memory.page("other", undefined, 10)).entries).toHaveLength(1);
    });
  });

  describe("req-003 AC-3 a failed write never blocks the edit", () => {
    it("logs the canvas id and the error code, and the edit still reaches every client", async () => {
      const failing: HistoryStore = {
        append: () => Promise.reject(Object.assign(new Error("boom secret"), { code: "57P01" })),
        mergeLatest: () => Promise.reject(Object.assign(new Error("boom"), { code: "57P01" })),
        page: () => Promise.resolve({ entries: [], next: null }),
      };
      const broken = createHistoryRecorder({ store: failing, log: (event) => logs.push(event), onEntry: () => undefined });
      const served = new Y.Doc();
      const client = new Y.Doc();
      served.on("update", (update: Uint8Array) => Y.applyUpdate(client, update));
      const stop = broken.attach(CANVAS, served);
      served.transact(() => addSticky(served, { text: "private text", x: 0, y: 0 }), ada);
      await broken.idle();
      stop();
      expect(client.getMap("stickies").size).toBe(1);
      expect(served.getMap("stickies").size).toBe(1);
      expect(logs).toEqual([{ event: "history-write-failed", canvasId: CANVAS, code: "57P01" }]);
      expect(JSON.stringify(logs)).not.toMatch(/private text|ada|boom/);
    });

    it("logs a code of unknown for an error without one", async () => {
      const failing: HistoryStore = {
        append: () => Promise.reject(new Error("no code")),
        mergeLatest: () => Promise.reject(new Error("no code")),
        page: () => Promise.resolve({ entries: [], next: null }),
      };
      const broken = createHistoryRecorder({ store: failing, log: (event) => logs.push(event), onEntry: () => undefined });
      const served = new Y.Doc();
      const stop = broken.attach(CANVAS, served);
      served.transact(() => addSticky(served, { text: "t", x: 0, y: 0 }), ada);
      await broken.idle();
      stop();
      expect(logs).toEqual([{ event: "history-write-failed", canvasId: CANVAS, code: "unknown" }]);
    });
  });

  describe("req-003 memory store page read", () => {
    it("reads newest first by before and limit, with next", async () => {
      const memory = createMemoryHistoryStore();
      const ids: string[] = [];
      for (let i = 0; i < 5; i++) {
        const entry = await memory.append({
          canvasId: CANVAS,
          at: START,
          actor: { kind: "agent", id: "token-1", name: "Summariser" },
          action: "add",
          stickyId: `s${i}`,
          stickyKind: "command",
          excerpt: `e${i}`,
        });
        ids.push(entry.id);
      }
      const first = await memory.page(CANVAS, undefined, 2);
      expect(first.entries.map((entry) => entry.excerpt)).toEqual(["e4", "e3"]);
      expect(first.next).toBe(ids[3]);
      const second = await memory.page(CANVAS, first.next ?? undefined, 2);
      expect(second.entries.map((entry) => entry.excerpt)).toEqual(["e2", "e1"]);
      const last = await memory.page(CANVAS, second.next ?? undefined, 2);
      expect(last).toEqual({ entries: [expect.objectContaining({ excerpt: "e0" })], next: null });
      expect(await memory.page("empty", undefined, 50)).toEqual({ entries: [], next: null });
    });

    it("merges into an entry by id and returns null for an unknown id", async () => {
      const memory = createMemoryHistoryStore();
      const entry = await memory.append({
        canvasId: CANVAS,
        at: START,
        actor: { kind: "human", id: "ada-sub", name: "ada" },
        action: "add",
        stickyId: "s",
        stickyKind: "command",
        excerpt: "old",
      });
      const later = new Date(START.getTime() + 1000);
      const merged = await memory.mergeLatest(CANVAS, entry.id, { at: later, stickyKind: "command", excerpt: "new" });
      expect(merged).toEqual({ ...entry, at: later.toISOString(), excerpt: "new" });
      expect(await memory.mergeLatest(CANVAS, "999999", { at: later, stickyKind: "command", excerpt: "x" })).toBeNull();
    });

    it("0000089 REQ-001 AC-2: a merge sets the kind in the memory store (ADR-0105)", async () => {
      const memory = createMemoryHistoryStore();
      const entry = await memory.append({
        canvasId: CANVAS,
        at: START,
        actor: { kind: "human", id: "ada-sub", name: "ada" },
        action: "update",
        stickyId: "s",
        stickyKind: "command",
        excerpt: "old",
      });
      const later = new Date(START.getTime() + 300);
      const merged = await memory.mergeLatest(CANVAS, entry.id, { at: later, stickyKind: "policy", excerpt: "new" });
      expect(merged).toEqual({ ...entry, at: later.toISOString(), stickyKind: "policy", excerpt: "new" });
      expect((await memory.page(CANVAS, undefined, 10)).entries).toEqual([merged]);
    });
  });

  describe("0000089 REQ-001 history merge kind (ADR-0105)", () => {
    it("AC-1: a kind change within 5 s gives the merged entry the later kind", async () => {
      let id = "";
      document.transact(() => {
        id = addSticky(document, { kind: "domain-event", text: "A", x: 0, y: 0 }).id;
      }, ada);
      await all();
      vi.advanceTimersByTime(300);
      document.transact(() => updateSticky(document, id, { kind: "command", text: "A2" }), ada);
      expect(await all()).toEqual([expect.objectContaining({ action: "add", stickyKind: "command", excerpt: "A2" })]);

      vi.advanceTimersByTime(300);
      document.transact(() => updateSticky(document, id, { kind: "policy" }), ada);
      const entries = await all();
      expect(entries).toEqual([expect.objectContaining({ action: "add", stickyKind: "policy", excerpt: "A2" })]);
      expect(pushed.at(-1)).toEqual(entries[0]);
    });
  });
});
