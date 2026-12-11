// 0000024 REQ-001: the in-memory chat store with caps and a send limit (ADR-0035).
import { describe, expect, it } from "vitest";
import {
  CHAT_MAX_AGE_MS,
  CHAT_RATE_LIMIT,
  CHAT_RATE_WINDOW_MS,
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
