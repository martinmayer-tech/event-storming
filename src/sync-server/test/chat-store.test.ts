// 0000024 REQ-001: the in-memory chat store with caps and a send limit (ADR-0035).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CHAT_MAX_AGE_MS,
  CHAT_RATE_LIMIT,
  CHAT_RATE_WINDOW_MS,
  CHAT_SWEEP_MS,
  MAX_CHAT_MESSAGES,
  createChatStore,
  type ChatActor,
} from "../src/chat";

const ANA: ChatActor = { kind: "human", id: "sub-ana", name: "ana" };
const BEN: ChatActor = { kind: "human", id: "sub-ben", name: "ben" };
const BOT: ChatActor = { kind: "agent", id: "token-1", name: "Helper" };

function clock(start = Date.parse("2026-12-11T10:00:00Z")) {
  let t = start;
  return { now: () => t, advance: (ms: number) => (t += ms) };
}

describe("0000024 REQ-001 chat store (ADR-0035)", () => {
  it("holds the agreed limits", () => {
    expect(MAX_CHAT_MESSAGES).toBe(200);
    expect(CHAT_MAX_AGE_MS).toBe(24 * 60 * 60 * 1000);
    expect(CHAT_RATE_LIMIT).toBe(10);
    expect(CHAT_RATE_WINDOW_MS).toBe(10_000);
  });

  it("AC-1: an empty canvas lists nothing with cursor 0", () => {
    const store = createChatStore();
    expect(store.list("empty", 0)).toEqual({ messages: [], cursor: 0 });
    expect(store.list("empty", 0, { x: 0, y: 0 })).toEqual({ messages: [], cursor: 0 });
  });

  it("AC-2: messages keep order, the 200 cap, the age cap, and the near filter", () => {
    const c = clock();
    const store = createChatStore({ now: c.now });
    const first = store.add("c1", ANA, { text: " hi ", x: 10, y: 20 });
    expect(first).toEqual({
      ok: true,
      message: { seq: 1, at: "2026-12-11T10:00:00.000Z", actor: ANA, text: "hi", x: 10, y: 20 },
    });

    const actors = [ANA, BEN, BOT];
    for (let i = 2; i <= 205; i += 1) {
      c.advance(2_000);
      const far = i % 2 === 0;
      const result = store.add("c1", actors[i % 3] as ChatActor, { text: `m${i}`, x: far ? 5_000 : 300, y: 400 });
      expect(result.ok, `message ${i}`).toBe(true);
    }
    const all = store.list("c1", 0);
    expect(all.messages).toHaveLength(200);
    expect(all.cursor).toBe(205);
    expect(all.messages.map((m) => m.seq)).toEqual(Array.from({ length: 200 }, (_, i) => i + 6));

    const near = store.list("c1", 200, { x: 0, y: 0 });
    expect(near.messages.map((m) => m.seq)).toEqual([201, 203, 205]);
    expect(near.cursor).toBe(205);

    // Another canvas keeps its own sequence.
    const other = store.add("c2", ANA, { text: "x", x: 0, y: 0 });
    expect(other.ok && other.message.seq).toBe(1);

    // After 24 hours with no message, the list empties but the cursor stays.
    c.advance(CHAT_MAX_AGE_MS + 1);
    expect(store.list("c1", 0)).toEqual({ messages: [], cursor: 205 });
    const next = store.add("c1", ANA, { text: "later", x: 0, y: 0 });
    expect(next.ok && next.message.seq).toBe(206);
  });

  it("AC-2: an after above the latest seq counts as 0", () => {
    const store = createChatStore();
    store.add("c1", ANA, { text: "one", x: 0, y: 0 });
    expect(store.list("c1", 9_999).messages.map((m) => m.text)).toEqual(["one"]);
  });

  it("AC-3: bad input and floods fail and store nothing", () => {
    const c = clock();
    const store = createChatStore({ now: c.now });
    const bad = [
      { text: "", x: 0, y: 0 },
      { text: "a".repeat(501), x: 0, y: 0 },
      { text: "nul\u0000", x: 0, y: 0 },
      { text: "far", x: 1e11, y: 0 },
      { text: "nan", x: Number.NaN, y: 0 },
    ];
    for (const input of bad) {
      expect(store.add("c1", ANA, input), JSON.stringify(input)).toEqual({ ok: false, error: "invalid-body" });
    }
    for (let i = 0; i < 10; i += 1) {
      c.advance(100);
      expect(store.add("c1", ANA, { text: `ok ${i}`, x: 0, y: 0 }).ok).toBe(true);
    }
    expect(store.add("c1", ANA, { text: "flood", x: 0, y: 0 })).toEqual({ ok: false, error: "rate-limited" });
    // Another actor and another canvas keep their own windows.
    expect(store.add("c1", BEN, { text: "ben", x: 0, y: 0 }).ok).toBe(true);
    expect(store.add("c2", ANA, { text: "elsewhere", x: 0, y: 0 }).ok).toBe(true);
    // The window slides: 10 s after the first send, one more fits.
    c.advance(CHAT_RATE_WINDOW_MS - 900);
    expect(store.add("c1", ANA, { text: "again", x: 0, y: 0 }).ok).toBe(true);

    const texts = store.list("c1", 0).messages.map((m) => m.text);
    expect(texts).not.toContain("flood");
    expect(texts).toHaveLength(12);
  });
});

describe("0000040 REQ-001 chat store pruning (ADR-0054)", () => {
  it("sweeps at most once a minute", () => {
    expect(CHAT_SWEEP_MS).toBe(60_000);
  });

  it("AC-1: expired canvases leave the store after one sweep", () => {
    const c = clock();
    const store = createChatStore({ now: c.now });
    for (let i = 0; i < 1000; i += 1) {
      expect(store.add(`c${i}`, ANA, { text: "hi", x: 0, y: 0 }).ok).toBe(true);
    }
    expect(store.size().canvases).toBe(1000);
    c.advance(CHAT_MAX_AGE_MS - 1);
    store.list("c0", 0);
    expect(store.size().canvases).toBe(1000);
    c.advance(CHAT_SWEEP_MS);
    // Any call sweeps every canvas, and the call itself makes no new entry.
    // The cursor of an unknown canvas is the sequence floor, so it never goes back.
    expect(store.list("other", 0)).toEqual({ messages: [], cursor: 1 });
    expect(store.size().canvases).toBe(0);
  });

  it("AC-1: a canvas with a live message stays", () => {
    const c = clock();
    const store = createChatStore({ now: c.now });
    store.add("old", ANA, { text: "old", x: 0, y: 0 });
    c.advance(CHAT_MAX_AGE_MS - CHAT_SWEEP_MS);
    store.add("new", ANA, { text: "new", x: 0, y: 0 });
    c.advance(CHAT_SWEEP_MS * 2);
    store.list("new", 0);
    expect(store.size().canvases).toBe(1);
    expect(store.list("new", 0).messages.map((m) => m.text)).toEqual(["new"]);
  });

  it("AC-2: idle senders leave the store, and the limit still holds", () => {
    const c = clock();
    const store = createChatStore({ now: c.now });
    for (const canvasId of ["a", "b", "c"]) {
      store.add(canvasId, ANA, { text: "x", x: 0, y: 0 });
      store.add(canvasId, BOT, { text: "y", x: 0, y: 0 });
    }
    expect(store.size().senders).toBe(6);
    c.advance(CHAT_RATE_WINDOW_MS);
    expect(store.add("a", BEN, { text: "z", x: 0, y: 0 }).ok).toBe(true);
    expect(store.size().senders).toBe(1);
    for (let i = 0; i < CHAT_RATE_LIMIT - 1; i += 1) store.add("a", BEN, { text: `z${i}`, x: 0, y: 0 });
    expect(store.add("a", BEN, { text: "flood", x: 0, y: 0 })).toEqual({ ok: false, error: "rate-limited" });
  });

  it("AC-3: a reader cursor finds new messages after its canvas drops", () => {
    const c = clock();
    const store = createChatStore({ now: c.now });
    for (let i = 0; i < 5; i += 1) store.add("c1", ANA, { text: `m${i}`, x: 0, y: 0 });
    const cursor = store.list("c1", 0).cursor;
    expect(cursor).toBe(5);
    c.advance(CHAT_MAX_AGE_MS + CHAT_SWEEP_MS);
    store.list("c2", 0);
    expect(store.size().canvases).toBe(0);
    const next = store.add("c1", BEN, { text: "back", x: 0, y: 0 });
    expect(next.ok && next.message.seq).toBeGreaterThan(cursor);
    expect(store.list("c1", cursor).messages.map((m) => m.text)).toEqual(["back"]);
  });
});

// 0000116 REQ-001: the spec states the sequence floor that the store keeps (ADR-0054, ADR-0132).
describe("0000116 REQ-001 chat sequence floor in the spec (ADR-0132)", () => {
  const spec = readFileSync(fileURLToPath(new URL("../docs/openapi.yaml", import.meta.url)), "utf8");

  /** The description of one property in one schema of the spec. */
  function description(schema: string, property: string): string {
    const body = spec.slice(spec.indexOf(`\n    ${schema}:\n`) + 1);
    const block = body.slice(0, body.search(/\n {4}\S/));
    const match = new RegExp(`\\n {8}${property}:\\n {10}description: (.*)`).exec(block);
    const text = match?.[1];
    if (text === undefined) throw new Error(`no ${schema}.${property} description`);
    return text;
  }

  it("AC-1: an unused canvas answers the floor, and its first seq sits above it", () => {
    const c = clock();
    const store = createChatStore({ now: c.now });
    for (let i = 0; i < 5; i += 1) store.add("canvas-a", ANA, { text: `m${i}`, x: 0, y: 0 });
    c.advance(CHAT_MAX_AGE_MS + CHAT_SWEEP_MS);
    expect(store.list("canvas-b", 0)).toEqual({ messages: [], cursor: 5 });
    const sent = store.add("canvas-b", ANA, { text: "first", x: 0, y: 0 });
    expect(sent.ok && sent.message.seq).toBe(6);

    const seq = description("ChatMessage", "seq");
    const cursor = description("ChatPage", "cursor");
    for (const text of [seq, cursor]) expect(text).toContain("ADR-0054");
    expect(seq).not.toContain("from 1");
    expect(cursor).not.toContain("or 0 with no message");
  });
});
