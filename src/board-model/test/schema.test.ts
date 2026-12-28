import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  MAX_COORDINATE,
  MAX_STICKY_TEXT_LENGTH,
  STICKY_KINDS,
  StickyInputError,
  addSticky,
  checkChangedStickies,
  checkRoots,
  checkStickyValue,
  parseStickyInput,
  parseStickyPatch,
} from "../src/index";

const ID_A = "11111111-1111-4111-8111-111111111111";
const ID_B = "22222222-2222-4222-8222-222222222222";

/** Builds a sticky map inside a document, so the map reads like stored data. */
function stickyMap(
  fields: Record<string, unknown> = {},
  omit: string[] = [],
): Y.Map<unknown> {
  const base: Record<string, unknown> = {
    id: ID_A,
    kind: "command",
    text: "Place order",
    x: 1,
    y: 2,
    createdAt: 100,
    ...fields,
  };
  for (const field of omit) {
    delete base[field];
  }
  const doc = new Y.Doc();
  const map = new Y.Map<unknown>(Object.entries(base));
  doc.getMap<Y.Map<unknown>>("stickies").set(String(base.id ?? ID_A), map);
  return map;
}

function expectInputError(run: () => unknown, reason: RegExp): void {
  let caught: unknown;
  try {
    run();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(StickyInputError);
  expect((caught as StickyInputError).reason).toMatch(reason);
}

describe("req-004 schema check: checkStickyValue (U1)", () => {
  it("accepts a valid sticky map", () => {
    expect(checkStickyValue(ID_A, stickyMap())).toBeNull();
  });

  it("accepts each of the eleven kinds", () => {
    for (const kind of STICKY_KINDS) {
      expect(checkStickyValue(ID_A, stickyMap({ kind }))).toBeNull();
    }
  });

  it("accepts a map with no kind, which reads as domain-event (ADR-0007)", () => {
    expect(checkStickyValue(ID_A, stickyMap({}, ["kind"]))).toBeNull();
  });

  it("accepts text of exactly 500 characters and a createdAt of 0", () => {
    const value = stickyMap({
      text: "a".repeat(MAX_STICKY_TEXT_LENGTH),
      createdAt: 0,
    });
    expect(checkStickyValue(ID_A, value)).toBeNull();
  });

  it("refuses a map with a field outside the schema (security finding S-005)", () => {
    expect(checkStickyValue(ID_A, stickyMap({ colour: "red" }))).toMatch(/field colour/);
    expect(checkStickyValue(ID_A, stickyMap({ blob: "a".repeat(100_000) }))).toMatch(/field blob/);
  });

  it("refuses text over 500 characters", () => {
    const value = stickyMap({ text: "a".repeat(MAX_STICKY_TEXT_LENGTH + 1) });
    expect(checkStickyValue(ID_A, value)).toMatch(/text/);
  });

  it("refuses text that is not a string, or a deleted text field", () => {
    expect(checkStickyValue(ID_A, stickyMap({ text: 42 }))).toMatch(/text/);
    expect(checkStickyValue(ID_A, stickyMap({}, ["text"]))).toMatch(/text/);
  });

  it("refuses a non-finite x or y", () => {
    for (const bad of [Infinity, -Infinity, Number.NaN, "1", null]) {
      expect(checkStickyValue(ID_A, stickyMap({ x: bad }))).toMatch(/x/);
      expect(checkStickyValue(ID_A, stickyMap({ y: bad }))).toMatch(/y/);
    }
    expect(checkStickyValue(ID_A, stickyMap({}, ["y"]))).toMatch(/y/);
  });

  it("refuses an unknown kind", () => {
    expect(checkStickyValue(ID_A, stickyMap({ kind: "banana" }))).toMatch(
      /kind/,
    );
    expect(checkStickyValue(ID_A, stickyMap({ kind: null }))).toMatch(/kind/);
  });

  it("refuses an id that differs from its key", () => {
    expect(checkStickyValue(ID_B, stickyMap())).toMatch(/id/);
    expect(checkStickyValue(ID_A, stickyMap({}, ["id"]))).toMatch(/id/);
  });

  it("refuses a key that is not a UUID", () => {
    expect(
      checkStickyValue("not-a-uuid", stickyMap({ id: "not-a-uuid" })),
    ).toMatch(/UUID/);
  });

  it("refuses a negative or non-finite createdAt", () => {
    for (const bad of [-1, Infinity, Number.NaN, "100"]) {
      expect(checkStickyValue(ID_A, stickyMap({ createdAt: bad }))).toMatch(
        /createdAt/,
      );
    }
    expect(checkStickyValue(ID_A, stickyMap({}, ["createdAt"]))).toMatch(
      /createdAt/,
    );
  });

  it("refuses a value that is not a map", () => {
    const plain = {
      id: ID_A,
      kind: "command",
      text: "x",
      x: 0,
      y: 0,
      createdAt: 0,
    };
    for (const value of [plain, "text", null, undefined, new Y.Array()]) {
      expect(checkStickyValue(ID_A, value)).toMatch(/map/);
    }
  });
});

describe("req-004 schema check: checkChangedStickies and checkRoots (U1)", () => {
  it("accepts a sticky written by addSticky", () => {
    const doc = new Y.Doc();
    const sticky = addSticky(doc, { text: "Order placed", x: 0, y: 0 });
    expect(checkRoots(doc)).toBeNull();
    expect(checkChangedStickies(doc, [sticky.id])).toBeNull();
  });

  it("reads only the given keys and leaves other bad data alone", () => {
    const doc = new Y.Doc();
    const stickies = doc.getMap<Y.Map<unknown>>("stickies");
    const bad = stickyMap({ text: "a".repeat(600) });
    stickies.set(ID_A, bad.clone());
    const good = addSticky(doc, { text: "fine", x: 0, y: 0 });

    expect(checkChangedStickies(doc, [good.id])).toBeNull();
    expect(checkChangedStickies(doc, [ID_A])).toMatch(/text/);
    expect(checkChangedStickies(doc, [good.id, ID_A])).toMatch(/text/);
  });

  it("passes a key that is now absent, since a deleted sticky passes", () => {
    const doc = new Y.Doc();
    expect(checkChangedStickies(doc, [ID_A])).toBeNull();
  });

  it("refuses a root other than stickies", () => {
    const doc = new Y.Doc();
    doc.getMap("stickies");
    expect(checkRoots(doc)).toBeNull();
    doc.getMap("extra").set("k", 1);
    expect(checkRoots(doc)).toMatch(/extra/);
    expect(checkChangedStickies(doc, [])).toMatch(/extra/);
  });

  it("refuses an extra root that arrives through applyUpdate", () => {
    const forged = new Y.Doc();
    forged.getMap("extra").set("k", 1);
    const shadow = new Y.Doc();
    shadow.getMap("stickies");
    Y.applyUpdate(shadow, Y.encodeStateAsUpdate(forged));
    expect(checkRoots(shadow)).toMatch(/extra/);
  });

  it("allows a canvas root beside stickies", () => {
    const doc = new Y.Doc();
    doc.getMap("stickies");
    doc.getMap("canvas").set("phase", "software-design");
    expect(checkRoots(doc)).toBeNull();
    expect(checkRoots(doc, ["stickies", "canvas"])).toBeNull();
    expect(checkChangedStickies(doc, [], ["canvas"])).toBeNull();
    doc.getMap("extra").set("k", 1);
    expect(checkRoots(doc)).toMatch(/extra/);
  });

  it("refuses a canvas root with a bad phase or another key", () => {
    const bad = new Y.Doc();
    bad.getMap("canvas").set("phase", "storming");
    expect(checkChangedStickies(bad, [], ["canvas"])).toMatch(/phase/);
    const extra = new Y.Doc();
    extra.getMap("canvas").set("colour", "red");
    expect(checkChangedStickies(extra, [])).toMatch(/colour/);
  });

  it("checks only the given root names when the caller passes them", () => {
    const doc = new Y.Doc();
    doc.getMap("extra").set("k", 1);
    expect(checkChangedStickies(doc, [], ["stickies"])).toBeNull();
    expect(checkChangedStickies(doc, [], ["stickies", "extra"])).toMatch(
      /extra/,
    );
  });
});

describe("req-002 rest input: parseStickyInput (U1)", () => {
  it("accepts a body with text, x, and y", () => {
    expect(parseStickyInput({ text: "Order placed", x: 1, y: -2 })).toEqual({
      text: "Order placed",
      x: 1,
      y: -2,
    });
  });

  it("accepts a body with a kind", () => {
    expect(
      parseStickyInput({ text: "Place order", kind: "command", x: 0, y: 0 }),
    ).toEqual({ text: "Place order", kind: "command", x: 0, y: 0 });
  });

  it("refuses a body that is not an object", () => {
    for (const body of [null, "text", 5, [], undefined]) {
      expectInputError(() => parseStickyInput(body), /object/);
    }
  });

  it("refuses an extra key", () => {
    expectInputError(
      () => parseStickyInput({ text: "a", x: 0, y: 0, id: ID_A }),
      /unknown field id/,
    );
    expectInputError(
      () => parseStickyInput({ text: "a", x: 0, y: 0, createdAt: 1 }),
      /unknown field createdAt/,
    );
  });

  it("refuses a missing or bad text", () => {
    expectInputError(() => parseStickyInput({ x: 0, y: 0 }), /text/);
    expectInputError(() => parseStickyInput({ text: 1, x: 0, y: 0 }), /text/);
    expectInputError(
      () =>
        parseStickyInput({
          text: "a".repeat(MAX_STICKY_TEXT_LENGTH + 1),
          x: 0,
          y: 0,
        }),
      /text/,
    );
  });

  it("refuses a missing or bad coordinate", () => {
    expectInputError(() => parseStickyInput({ text: "a", y: 0 }), /x/);
    expectInputError(() => parseStickyInput({ text: "a", x: 0, y: "1" }), /y/);
    expectInputError(
      () => parseStickyInput({ text: "a", x: Infinity, y: 0 }),
      /x/,
    );
  });

  it("refuses an unknown or null kind", () => {
    expectInputError(
      () => parseStickyInput({ text: "a", kind: "banana", x: 0, y: 0 }),
      /kind/,
    );
    expectInputError(
      () => parseStickyInput({ text: "a", kind: null, x: 0, y: 0 }),
      /kind/,
    );
  });
});

describe("req-002 rest input: parseStickyPatch (U1)", () => {
  it("accepts any non-empty subset of text, kind, x, and y", () => {
    expect(parseStickyPatch({ x: 5 })).toEqual({ x: 5 });
    expect(parseStickyPatch({ text: "b", kind: "hotspot" })).toEqual({
      text: "b",
      kind: "hotspot",
    });
    expect(parseStickyPatch({ text: "", kind: "actor", x: 1, y: 2 })).toEqual({
      text: "",
      kind: "actor",
      x: 1,
      y: 2,
    });
  });

  it("refuses an empty body or one that is not an object", () => {
    expectInputError(() => parseStickyPatch({}), /empty/);
    expectInputError(() => parseStickyPatch(null), /object/);
    expectInputError(() => parseStickyPatch([1]), /object/);
  });

  it("refuses an extra key", () => {
    expectInputError(
      () => parseStickyPatch({ x: 1, id: ID_A }),
      /unknown field id/,
    );
  });

  it("refuses a bad field", () => {
    expectInputError(
      () => parseStickyPatch({ text: "a".repeat(MAX_STICKY_TEXT_LENGTH + 1) }),
      /text/,
    );
    expectInputError(() => parseStickyPatch({ kind: "banana" }), /kind/);
    expectInputError(() => parseStickyPatch({ x: Number.NaN }), /x/);
    expectInputError(() => parseStickyPatch({ y: null }), /y/);
  });
});

describe("0000064 REQ-001 coordinate range in the body parsers (ADR-0080)", () => {
  it("AC-2: the parsers refuse a coordinate past MAX_COORDINATE", () => {
    expect(parseStickyInput({ text: "a", x: MAX_COORDINATE, y: -MAX_COORDINATE })).toMatchObject({ x: 1e8, y: -1e8 });
    expectInputError(() => parseStickyInput({ text: "a", x: 0, y: -1e8 - 1 }), /y is outside/);
    expectInputError(() => parseStickyPatch({ x: 1e9 }), /x is outside/);
  });

  it("the stored-document check still accepts a far sticky, so older canvases keep syncing", () => {
    expect(checkStickyValue(ID_A, stickyMap({ x: 1e12 }))).toBeNull();
  });
});

describe("0000091 REQ-001 sticky lone surrogate (ADR-0107)", () => {
  it("AC-1: parseStickyInput and parseStickyPatch refuse a lone surrogate in text or a note", () => {
    expectInputError(() => parseStickyInput({ text: "a\uD800b", x: 0, y: 0 }), /surrogate/);
    expectInputError(() => parseStickyInput({ text: "a", note: "\uDC00", x: 0, y: 0 }), /surrogate/);
    expectInputError(() => parseStickyPatch({ text: "\uDC00x" }), /surrogate/);
    expectInputError(() => parseStickyPatch({ note: "x\uD83D" }), /surrogate/);
  });

  it("AC-1: a surrogate pair stays valid", () => {
    expect(parseStickyInput({ text: "Paid \u{1F600}", note: "\u{1F4A1}", x: 0, y: 0 })).toMatchObject({
      text: "Paid \u{1F600}",
      note: "\u{1F4A1}",
    });
    expect(parseStickyPatch({ text: "\u{1F600}" })).toEqual({ text: "\u{1F600}" });
  });
});

/** Writes one item that holds several values, as only a forged update can (ADR-0127). */
function forgeItem(map: Y.Map<unknown>, key: string, content: Y.ContentAny | Y.ContentString): void {
  const doc = map.doc;
  if (doc === null) throw new Error("the map has no document");
  doc.transact((tr) => {
    const left = map._map.get(key) ?? null;
    const id = Y.createID(doc.clientID, Y.getState(doc.store, doc.clientID));
    new Y.Item(id, left, left?.lastId ?? null, null, null, map, key, content).integrate(tr, 0);
  });
}

describe("0000111 REQ-001 multi-value map items (ADR-0127)", () => {
  const big = "X".repeat(100_000);

  it("AC-1: refuses a sticky field whose item holds several values", () => {
    const any = stickyMap();
    forgeItem(any, "text", new Y.ContentAny([big, "ok"]));
    expect(any.get("text")).toBe("ok");
    expect(checkStickyValue(ID_A, any)).toBe("field text holds more than one value");

    const chars = stickyMap();
    forgeItem(chars, "note", new Y.ContentString(`${big}k`));
    expect(checkStickyValue(ID_A, chars)).toBe("field note holds more than one value");
  });

  it("AC-1: refuses a stickies entry or canvas key whose item holds several values", () => {
    const doc = new Y.Doc();
    forgeItem(doc.getMap("stickies"), ID_B, new Y.ContentAny([big, "ok"]));
    expect(checkChangedStickies(doc, [ID_B])).toBe("sticky entry holds more than one value");

    const phased = new Y.Doc();
    forgeItem(phased.getMap("canvas"), "phase", new Y.ContentAny([big, "software-design"]));
    expect(checkChangedStickies(phased, [], ["canvas"])).toBe("canvas key phase holds more than one value");
  });

  it("AC-1: a value written through Y.Map.set still passes", () => {
    const map = stickyMap();
    map.set("text", "Pay order");
    expect(checkStickyValue(ID_A, map)).toBeNull();
  });
});

/** Writes one item with no key into a map, as only a forged update can (ADR-0129). */
function forgeListItem(map: Y.Map<unknown>, content: Y.ContentAny | Y.ContentString | Y.ContentBinary): void {
  const doc = map.doc;
  if (doc === null) throw new Error("the map has no document");
  doc.transact((tr) => {
    const id = Y.createID(doc.clientID, Y.getState(doc.store, doc.clientID));
    new Y.Item(id, null, null, map._start, map._start?.id ?? null, map, null, content).integrate(tr, 0);
  });
}

describe("0000113 REQ-001 list content in a sticky map (ADR-0129)", () => {
  const big = "X".repeat(100_000);

  it("AC-1: refuses a sticky map that holds live list content", () => {
    for (const content of [
      new Y.ContentString(big),
      new Y.ContentAny([big]),
      new Y.ContentBinary(new Uint8Array(100_000)),
    ]) {
      const map = stickyMap();
      forgeListItem(map, content);
      expect(map.get("text")).toBe("Place order");
      expect(checkStickyValue(ID_A, map)).toBe("sticky holds list content");
    }
  });

  it("AC-1: a sticky whose list item is deleted passes", () => {
    const map = stickyMap();
    forgeListItem(map, new Y.ContentAny(["x"]));
    const doc = map.doc;
    if (doc === null || map._start === null) throw new Error("no list item");
    const item = map._start;
    doc.transact((tr) => item.delete(tr));
    expect(checkStickyValue(ID_A, map)).toBeNull();
  });
});
