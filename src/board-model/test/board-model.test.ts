import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { MAX_COORDINATE, addSticky, compareStickies, getSticky, listStickies, nextCreatedAt, updateSticky, type Sticky } from "../src/index";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function captureUpdates(doc: Y.Doc): Uint8Array[] {
  const updates: Uint8Array[] = [];
  doc.on("update", (update: Uint8Array) => {
    updates.push(update);
  });
  return updates;
}

describe("req-001-board-model", () => {
  it("AC-1: a new document lists no stickies", () => {
    const doc = new Y.Doc();
    expect(listStickies(doc)).toEqual([]);
  });

  it("AC-2: adding 'Order placed' at (10, 20) lists one sticky with a UUID id", () => {
    const doc = new Y.Doc();
    const added = addSticky(doc, { text: "Order placed", x: 10, y: 20 });
    const list = listStickies(doc);

    expect(list).toHaveLength(1);
    const sticky = list[0] as Sticky;
    expect(sticky.text).toBe("Order placed");
    expect(sticky.x).toBe(10);
    expect(sticky.y).toBe(20);
    expect(sticky.id).toMatch(UUID_V4);
    expect(typeof sticky.createdAt).toBe("number");
    expect(sticky).toEqual(added);
  });

  it("AC-3: two documents converge when each applies the other's updates in reverse order", () => {
    const docA = new Y.Doc();
    const docB = new Y.Doc();
    const updatesA = captureUpdates(docA);
    const updatesB = captureUpdates(docB);

    addSticky(docA, { text: "A1", x: 1, y: 1 });
    addSticky(docA, { text: "A2", x: 2, y: 2 });
    addSticky(docB, { text: "B1", x: 3, y: 3 });
    addSticky(docB, { text: "B2", x: 4, y: 4 });

    expect(updatesA.length).toBeGreaterThanOrEqual(2);
    expect(updatesB.length).toBeGreaterThanOrEqual(2);

    for (const update of [...updatesB].reverse()) Y.applyUpdate(docA, update);
    for (const update of [...updatesA].reverse()) Y.applyUpdate(docB, update);

    const listA = listStickies(docA);
    const listB = listStickies(docB);
    expect(listA).toHaveLength(4);
    expect(listB).toEqual(listA);
    expect(new Set(listA.map((s) => s.text))).toEqual(
      new Set(["A1", "A2", "B1", "B2"]),
    );

    // Full-state exchange also converges to the same canvas.
    const merged = new Y.Doc();
    Y.applyUpdate(merged, Y.encodeStateAsUpdate(docA));
    Y.applyUpdate(merged, Y.encodeStateAsUpdate(docB));
    expect(listStickies(merged)).toEqual(listA);
  });

  it("validation: text of 501 characters throws RangeError and writes nothing", () => {
    const doc = new Y.Doc();
    expect(() => addSticky(doc, { text: "a".repeat(501), x: 0, y: 0 })).toThrow(
      RangeError,
    );
    expect(listStickies(doc)).toEqual([]);
    expect(() => addSticky(doc, { text: "a".repeat(500), x: 0, y: 0 })).not.toThrow();
  });

  it("validation: non-finite coordinates throw RangeError and write nothing", () => {
    const doc = new Y.Doc();
    expect(() => addSticky(doc, { text: "x", x: Number.NaN, y: 0 })).toThrow(
      RangeError,
    );
    expect(() =>
      addSticky(doc, { text: "x", x: Number.POSITIVE_INFINITY, y: 0 }),
    ).toThrow(RangeError);
    expect(() => addSticky(doc, { text: "x", x: 0, y: Number.NaN })).toThrow(
      RangeError,
    );
    expect(() =>
      addSticky(doc, { text: "x", x: 0, y: Number.NEGATIVE_INFINITY }),
    ).toThrow(RangeError);
    expect(listStickies(doc)).toEqual([]);
  });

  it("ordering: listStickies sorts by createdAt, then by id", () => {
    const doc = new Y.Doc();
    const stickies = [
      { id: "c-id", createdAt: 200 },
      { id: "b-id", createdAt: 100 },
      { id: "a-id", createdAt: 100 },
      { id: "d-id", createdAt: 50 },
    ];
    const map = doc.getMap<Y.Map<unknown>>("stickies");
    doc.transact(() => {
      for (const s of stickies) {
        const m = new Y.Map<unknown>();
        m.set("id", s.id);
        m.set("text", s.id);
        m.set("x", 0);
        m.set("y", 0);
        m.set("createdAt", s.createdAt);
        map.set(s.id, m);
      }
    });

    expect(listStickies(doc).map((s) => s.id)).toEqual([
      "d-id",
      "a-id",
      "b-id",
      "c-id",
    ]);
  });
});

describe("0000064 REQ-001 coordinate range (ADR-0080)", () => {
  it("AC-1: add and update refuse a coordinate past MAX_COORDINATE and write nothing", () => {
    expect(MAX_COORDINATE).toBe(1e8);
    const doc = new Y.Doc();
    const edge = addSticky(doc, { text: "edge", x: 1e8, y: -1e8 });
    expect(edge).toMatchObject({ x: 1e8, y: -1e8 });
    const updates = captureUpdates(doc);
    expect(() => addSticky(doc, { text: "far", x: 1e8 + 1, y: 0 })).toThrow(RangeError);
    expect(() => addSticky(doc, { text: "far", x: 0, y: -1e8 - 1 })).toThrow(RangeError);
    expect(() => updateSticky(doc, edge.id, { x: 1e9 })).toThrow(RangeError);
    expect(updates).toHaveLength(0);
    expect(listStickies(doc)).toEqual([edge]);
  });
});

describe("0000143 REQ-001 creation order (ADR-0160)", () => {
  it("AC-1: stickies made in one millisecond list in the order someone made them", () => {
    const doc = new Y.Doc();
    const texts = Array.from({ length: 200 }, (_, i) => `note ${i}`);
    for (const text of texts) addSticky(doc, { text, x: 0, y: 0 });
    expect(listStickies(doc).map((s) => s.text)).toEqual(texts);
  });

  it("AC-1: each time passes the last one, and follows a clock that moved back", () => {
    const base = Date.now() + 60_000;
    expect(nextCreatedAt(base)).toBe(base);
    expect(nextCreatedAt(base)).toBe(base + 1);
    expect(nextCreatedAt(base - 5)).toBe(base + 2);
    expect(nextCreatedAt(base + 50)).toBe(base + 50);
    expect(nextCreatedAt(base - 60_000)).toBe(base - 60_000);
  });
});

describe("getSticky (ADR-0186)", () => {
  it("reads one sticky as listStickies does, and gives undefined for an unknown id", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order placed", x: 1, y: 2, note: "Kafka" });
    expect(getSticky(doc, sticky.id)).toEqual(listStickies(doc)[0]);
    expect(getSticky(doc, "missing")).toBeUndefined();
  });

  it("sorts with compareStickies into the list order", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "a", x: 0, y: 0 });
    addSticky(doc, { text: "b", x: 0, y: 0 });
    const list = listStickies(doc);
    expect([...list].reverse().sort(compareStickies)).toEqual(list);
  });
});
