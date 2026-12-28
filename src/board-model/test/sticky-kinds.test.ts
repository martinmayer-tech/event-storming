import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  addSticky,
  deleteSticky,
  listStickies,
  STICKY_KINDS,
  updateSticky,
} from "../src/index";

function captureUpdates(doc: Y.Doc): Uint8Array[] {
  const updates: Uint8Array[] = [];
  doc.on("update", (update: Uint8Array) => {
    updates.push(update);
  });
  return updates;
}

/** Writes a sticky the way release 0.1.0 did, with no kind field. */
function addLegacySticky(doc: Y.Doc, id: string, text: string): void {
  const sticky = new Y.Map<unknown>();
  sticky.set("id", id);
  sticky.set("text", text);
  sticky.set("x", 0);
  sticky.set("y", 0);
  sticky.set("createdAt", 1);
  doc.getMap<Y.Map<unknown>>("stickies").set(id, sticky);
}

function syncBothWays(docA: Y.Doc, docB: Y.Doc): void {
  const stateA = Y.encodeStateAsUpdate(docA);
  const stateB = Y.encodeStateAsUpdate(docB);
  Y.applyUpdate(docA, stateB);
  Y.applyUpdate(docB, stateA);
}

describe("req-001-sticky-kinds", () => {
  it("STICKY_KINDS lists the thirteen kind ids in legend order, with label and glossary last", () => {
    expect(STICKY_KINDS).toEqual([
      "domain-event",
      "command",
      "actor",
      "policy",
      "read-model",
      "external-system",
      "aggregate",
      "hotspot",
      "opportunity",
      "value-created",
      "value-destroyed",
      "label",
      "glossary",
    ]);
  });

  it("AC-1: an old sticky reads domain-event and a new command reads command", () => {
    const doc = new Y.Doc();
    addLegacySticky(doc, "old-id", "Old sticky");

    const added = addSticky(doc, {
      text: "Place order",
      kind: "command",
      x: 10,
      y: 20,
    });
    const list = listStickies(doc);

    expect(list).toHaveLength(2);
    expect(list.find((s) => s.id === "old-id")?.kind).toBe("domain-event");
    expect(list.find((s) => s.text === "Place order")?.kind).toBe("command");
    expect(added.kind).toBe("command");
  });

  it("addSticky with no kind writes domain-event", () => {
    const doc = new Y.Doc();
    const added = addSticky(doc, { text: "Order placed", x: 0, y: 0 });

    expect(added.kind).toBe("domain-event");
    const raw = doc.getMap<Y.Map<unknown>>("stickies").get(added.id);
    expect(raw?.get("kind")).toBe("domain-event");
  });

  it("AC-2: update writes only the changed fields in one transaction", () => {
    const doc = new Y.Doc();
    const added = addSticky(doc, { text: "Order placed", x: 10, y: 20 });
    const updates = captureUpdates(doc);

    expect(updateSticky(doc, added.id, { kind: "policy", x: 50 })).toBe(true);

    expect(updates).toHaveLength(1);
    expect(listStickies(doc)).toEqual([
      { ...added, kind: "policy", x: 50, y: 20 },
    ]);
  });

  it("AC-2: an update with unchanged values writes nothing", () => {
    const doc = new Y.Doc();
    const added = addSticky(doc, { text: "Order placed", x: 10, y: 20 });
    const updates = captureUpdates(doc);

    expect(
      updateSticky(doc, added.id, { text: "Order placed", x: 10, y: 20 }),
    ).toBe(true);

    expect(updates).toHaveLength(0);
  });

  it("AC-2: an update with the kind 'note' throws RangeError and writes nothing", () => {
    const doc = new Y.Doc();
    const added = addSticky(doc, { text: "Order placed", x: 10, y: 20 });
    const updates = captureUpdates(doc);

    expect(() =>
      updateSticky(doc, added.id, { kind: "note" as never, x: 50 }),
    ).toThrow(RangeError);

    expect(updates).toHaveLength(0);
    expect(listStickies(doc)).toEqual([added]);
  });

  it("updateSticky rejects long text and non-finite coordinates and writes nothing", () => {
    const doc = new Y.Doc();
    const added = addSticky(doc, { text: "Order placed", x: 10, y: 20 });
    const updates = captureUpdates(doc);

    expect(() =>
      updateSticky(doc, added.id, { text: "a".repeat(501) }),
    ).toThrow(RangeError);
    expect(() => updateSticky(doc, added.id, { x: Number.NaN })).toThrow(
      RangeError,
    );
    expect(() =>
      updateSticky(doc, added.id, { y: Number.POSITIVE_INFINITY }),
    ).toThrow(RangeError);

    expect(updates).toHaveLength(0);
    expect(listStickies(doc)).toEqual([added]);
  });

  it("addSticky rejects an unknown kind and writes nothing", () => {
    const doc = new Y.Doc();

    expect(() =>
      addSticky(doc, { text: "x", kind: "note" as never, x: 0, y: 0 }),
    ).toThrow(RangeError);

    expect(listStickies(doc)).toEqual([]);
  });

  it("updateSticky returns false for an unknown id and writes nothing", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Order placed", x: 10, y: 20 });
    const updates = captureUpdates(doc);

    expect(updateSticky(doc, "missing-id", { text: "Gone" })).toBe(false);

    expect(updates).toHaveLength(0);
  });

  it("deleteSticky removes the sticky and returns true, then false", () => {
    const doc = new Y.Doc();
    const kept = addSticky(doc, { text: "Kept", x: 0, y: 0 });
    const removed = addSticky(doc, { text: "Removed", x: 0, y: 0 });

    expect(deleteSticky(doc, removed.id)).toBe(true);
    expect(listStickies(doc)).toEqual([kept]);
    expect(deleteSticky(doc, removed.id)).toBe(false);
  });

  it("AC-3: a delete wins over a concurrent edit in both documents", () => {
    const docA = new Y.Doc();
    const docB = new Y.Doc();
    const added = addSticky(docA, { text: "Order placed", x: 10, y: 20 });
    syncBothWays(docA, docB);
    expect(listStickies(docB)).toEqual([added]);

    expect(deleteSticky(docA, added.id)).toBe(true);
    expect(updateSticky(docB, added.id, { text: "Order shipped" })).toBe(true);
    syncBothWays(docA, docB);

    expect(listStickies(docA)).toEqual([]);
    expect(listStickies(docB)).toEqual([]);
    for (const doc of [docA, docB]) {
      expect(updateSticky(doc, added.id, { text: "Again" })).toBe(false);
      expect(deleteSticky(doc, added.id)).toBe(false);
    }
  });
});
