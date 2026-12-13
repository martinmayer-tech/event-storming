import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  CANVAS_FORMAT,
  CANVAS_FORMAT_VERSION,
  CanvasJsonError,
  MAX_CANVAS_FILE_CHARS,
  MAX_STICKY_TEXT_LENGTH,
  addSticky,
  exportCanvas,
  importCanvas,
  IMPORT_BATCH_SIZE,
  listStickies,
  parseCanvasJson,
  serialiseCanvas,
  stickiesOf,
  updateSticky,
  type CanvasJson,
} from "../src/index";

const ID_A = "11111111-1111-4111-8111-111111111111";
const ID_B = "22222222-2222-4222-8222-222222222222";
const NOW = new Date("2026-12-09T05:00:00.000Z");

function sticky(id: string, overrides: Record<string, unknown> = {}) {
  return {
    id,
    kind: "command",
    text: "Place order",
    x: 1,
    y: 2,
    createdAt: 100,
    ...overrides,
  };
}

function file(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: CANVAS_FORMAT,
    version: CANVAS_FORMAT_VERSION,
    canvasId: "workshop-1",
    exportedAt: NOW.toISOString(),
    stickies: [sticky(ID_A), sticky(ID_B, { createdAt: 200 })],
    ...overrides,
  };
}

function parseObject(value: unknown): CanvasJson {
  return parseCanvasJson(JSON.stringify(value));
}

function expectRejected(text: unknown, reason: RegExp): void {
  let caught: unknown;
  try {
    parseCanvasJson(text as string);
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(CanvasJsonError);
  expect((caught as CanvasJsonError).message).toMatch(reason);
}

describe("req-003 json export", () => {
  it("AC-1: lists stickies in listStickies order with exactly six keys", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "a", kind: "actor", x: 1, y: 2 });
    addSticky(doc, { text: "b", kind: "policy", x: 3, y: 4 });
    addSticky(doc, { text: "c", x: 5, y: 6 });

    const data = exportCanvas(doc, "workshop-1", NOW);

    expect(data.stickies).toEqual(listStickies(doc));
    expect(data.stickies).toHaveLength(3);
    for (const entry of data.stickies) {
      expect(Object.keys(entry)).toEqual([
        "id",
        "kind",
        "text",
        "x",
        "y",
        "createdAt",
      ]);
    }
  });

  it("AC-2: carries the format header, canvas id and ISO timestamp", () => {
    const data = exportCanvas(new Y.Doc(), "workshop-1", NOW);
    expect(data.format).toBe("eventstorming-canvas");
    expect(data.version).toBe(2);
    expect(data.canvasId).toBe("workshop-1");
    expect(data.exportedAt).toBe("2026-12-09T05:00:00.000Z");
  });

  it("defaults the timestamp to the current time", () => {
    const data = exportCanvas(new Y.Doc(), "workshop-1");
    expect(Number.isNaN(Date.parse(data.exportedAt))).toBe(false);
  });

  it("AC-3: an empty canvas exports an empty list", () => {
    expect(exportCanvas(new Y.Doc(), "c", NOW).stickies).toEqual([]);
  });

  it("never writes to the document", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "a", x: 0, y: 0 });
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    exportCanvas(doc, "c", NOW);
    expect(updates).toBe(0);
  });

  it("serialises with a 2-space indent and a trailing newline", () => {
    const data = exportCanvas(new Y.Doc(), "c", NOW);
    const text = serialiseCanvas(data);
    expect(text).toBe(`${JSON.stringify(data, null, 2)}\n`);
    expect(text).toContain('  "format": "eventstorming-canvas"');
  });

  it("serialised output round-trips through parse", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "a", kind: "aggregate", x: 1.5, y: -2 });
    const data = exportCanvas(doc, "workshop-1", NOW);
    expect(parseCanvasJson(serialiseCanvas(data))).toEqual(data);
  });
});

describe("req-004 json import: parse validation", () => {
  it("accepts a valid file", () => {
    expect(parseObject(file()).stickies).toHaveLength(2);
  });

  it("rejects text over the 5 MB limit", () => {
    expectRejected("x".repeat(MAX_CANVAS_FILE_CHARS + 1), /too large/);
  });

  it("accepts text exactly at the limit until JSON parsing", () => {
    expectRejected(" ".repeat(MAX_CANVAS_FILE_CHARS), /not valid JSON/);
  });

  it("rejects non-string input", () => {
    expectRejected(42, /not valid JSON/);
  });

  it("rejects invalid JSON", () => {
    expectRejected("{nope", /not valid JSON/);
  });

  it.each([["null"], ["[]"], ['"text"'], ["7"]])(
    "rejects top level %s",
    (text) => {
      expectRejected(text, /not an object/);
    },
  );

  it("rejects a wrong format", () => {
    expectRejected(
      JSON.stringify(file({ format: "other" })),
      /unsupported format or version/,
    );
  });

  it("rejects a wrong version", () => {
    expectRejected(
      JSON.stringify(file({ version: 3 })),
      /unsupported format or version/,
    );
  });

  it.each([[7], [""], ["Upper"], ["has space"], ["a".repeat(65)]])(
    "rejects canvasId %j",
    (canvasId) => {
      expectRejected(JSON.stringify(file({ canvasId })), /canvasId/);
    },
  );

  it("rejects a non-string exportedAt", () => {
    expectRejected(JSON.stringify(file({ exportedAt: 5 })), /exportedAt/);
  });

  it("rejects a non-array stickies value", () => {
    expectRejected(JSON.stringify(file({ stickies: {} })), /stickies/);
  });

  it("0000096 REQ-001 AC-1: an export of 10,001 stickies imports again into an empty canvas (ADR-0112)", () => {
    const doc = new Y.Doc();
    for (let index = 0; index < 10001; index += 1) addSticky(doc, { text: `s${index}`, kind: "domain-event", x: index, y: 0 });
    const text = serialiseCanvas(exportCanvas(doc, "large", NOW));
    const target = new Y.Doc();
    expect(importCanvas(target, parseCanvasJson(text))).toEqual({ added: 10001, skipped: 0 });
    expect(listStickies(target)).toHaveLength(10001);
  });

  it("accepts exactly 10,000 distinct stickies", () => {
    const stickies = Array.from({ length: 10000 }, (_, index) =>
      sticky(
        `00000000-0000-4000-8000-${index.toString(16).padStart(12, "0")}`,
      ),
    );
    expect(parseObject(file({ stickies })).stickies).toHaveLength(10000);
  });

  it("rejects a sticky that is not an object", () => {
    expectRejected(
      JSON.stringify(file({ stickies: [null] })),
      /sticky 1 is not an object/,
    );
  });

  it.each([["not-a-uuid"], [5], ["11111111-1111-4111-8111-11111111111g"]])(
    "rejects sticky id %j",
    (id) => {
      expectRejected(
        JSON.stringify(file({ stickies: [sticky(ID_A), sticky(id as string)] })),
        /sticky 2 has an invalid id/,
      );
    },
  );

  it("accepts an upper-case UUID", () => {
    const data = parseObject(
      file({ stickies: [sticky(ID_A.replace(/1/g, "A"))] }),
    );
    expect(data.stickies).toHaveLength(1);
  });

  it("rejects a duplicate sticky id", () => {
    expectRejected(
      JSON.stringify(file({ stickies: [sticky(ID_A), sticky(ID_A)] })),
      /duplicate sticky id/,
    );
  });

  it("rejects an unknown kind", () => {
    expectRejected(
      JSON.stringify(
        file({
          stickies: [sticky(ID_A), sticky(ID_B), sticky(ID_B, { kind: "x" })]
            .slice(0, 2)
            .concat([
              sticky("33333333-3333-4333-8333-333333333333", { kind: "x" }),
            ]),
        }),
      ),
      /sticky 3 has an unknown kind/,
    );
  });

  it("rejects non-string text", () => {
    expectRejected(
      JSON.stringify(file({ stickies: [sticky(ID_A, { text: 5 })] })),
      /sticky 1 has invalid text/,
    );
  });

  it("rejects text over the sticky limit and accepts the limit", () => {
    const long = "x".repeat(MAX_STICKY_TEXT_LENGTH + 1);
    expectRejected(
      JSON.stringify(file({ stickies: [sticky(ID_A, { text: long })] })),
      /sticky 1 has invalid text/,
    );
    const ok = "x".repeat(MAX_STICKY_TEXT_LENGTH);
    expect(
      parseObject(file({ stickies: [sticky(ID_A, { text: ok })] })).stickies,
    ).toHaveLength(1);
  });

  it.each([["x"], ["y"]])("rejects a non-finite %s", (axis) => {
    expectRejected(
      JSON.stringify(file({ stickies: [sticky(ID_A, { [axis]: "1" })] })),
      /invalid coordinates/,
    );
    // JSON.stringify turns Infinity into null, which is not finite either.
    expectRejected(
      JSON.stringify(file({ stickies: [sticky(ID_A, { [axis]: Infinity })] })),
      /invalid coordinates/,
    );
  });

  it("0000064 REQ-001 AC-3: rejects a coordinate past MAX_COORDINATE (ADR-0080)", () => {
    expectRejected(JSON.stringify(file({ stickies: [sticky(ID_A, { x: 1e9 })] })), /invalid coordinates/);
    expect(parseObject(file({ stickies: [sticky(ID_A, { x: 1e8, y: -1e8 })] })).stickies).toHaveLength(1);
  });

  it("0000066 REQ-001: an export of a stored far sticky clamps it and imports again in full (ADR-0082)", () => {
    const doc = new Y.Doc();
    // The stored-document check keeps a far sticky from before ADR-0080.
    stickiesOf(doc).set(
      ID_A,
      new Y.Map<unknown>(Object.entries({ id: ID_A, kind: "hotspot", text: "far", x: 2e8, y: -3e8, createdAt: 1 })),
    );
    addSticky(doc, { text: "near", x: 5, y: 6 });

    const data = exportCanvas(doc, "c1");
    expect(data.stickies.find((entry) => entry.id === ID_A)).toMatchObject({ x: 1e8, y: -1e8 });
    expect(stickiesOf(doc).get(ID_A)?.get("x")).toBe(2e8);
    expect(stickiesOf(doc).get(ID_A)?.get("y")).toBe(-3e8);

    const target = new Y.Doc();
    expect(importCanvas(target, parseCanvasJson(serialiseCanvas(data)))).toEqual({ added: 2, skipped: 0 });
    expect(listStickies(target).map(({ text, x, y }) => [text, x, y]).sort()).toEqual([
      ["far", 1e8, -1e8],
      ["near", 5, 6],
    ]);
  });

  it.each([[-1], ["5"], [null]])("rejects createdAt %j", (createdAt) => {
    expectRejected(
      JSON.stringify(file({ stickies: [sticky(ID_A, { createdAt })] })),
      /invalid createdAt/,
    );
  });

  it("drops extra keys and returns a fresh object", () => {
    const source = file({
      extra: true,
      stickies: [sticky(ID_A, { colour: "red" })],
    });
    const data = parseObject(source);
    expect(Object.keys(data)).toEqual([
      "format",
      "version",
      "canvasId",
      "exportedAt",
      "stickies",
    ]);
    expect(Object.keys(data.stickies[0] as object)).toEqual([
      "id",
      "kind",
      "text",
      "x",
      "y",
      "createdAt",
    ]);
  });

  it("does not touch any document", () => {
    const doc = new Y.Doc();
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    parseObject(file());
    expect(updates).toBe(0);
    expect(listStickies(doc)).toEqual([]);
  });
});

describe("req-004 json import: merge", () => {
  const data = (): CanvasJson => parseObject(file());

  it("AC-1: adds absent stickies and keeps id and createdAt", () => {
    const doc = new Y.Doc();
    const result = importCanvas(doc, data());
    expect(result).toEqual({ added: 2, skipped: 0 });
    expect(listStickies(doc)).toEqual(data().stickies);
  });

  it("skips present ids and keeps a pre-edited sticky", () => {
    const doc = new Y.Doc();
    importCanvas(doc, data());
    updateSticky(doc, ID_A, { text: "edited" });
    const result = importCanvas(doc, data());
    expect(result).toEqual({ added: 0, skipped: 2 });
    expect(listStickies(doc).find((s) => s.id === ID_A)?.text).toBe("edited");
  });

  it("AC-2: a repeat import adds 0", () => {
    const doc = new Y.Doc();
    importCanvas(doc, data());
    expect(importCanvas(doc, data()).added).toBe(0);
  });

  it("merges into a canvas that holds another sticky", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "own", x: 0, y: 0 });
    expect(importCanvas(doc, data())).toEqual({ added: 2, skipped: 0 });
    expect(listStickies(doc)).toHaveLength(3);
  });

  it("runs in one transaction", () => {
    const doc = new Y.Doc();
    let updates = 0;
    doc.on("update", () => {
      updates += 1;
    });
    importCanvas(doc, data());
    expect(updates).toBe(1);
  });

  it("keeps every update under the 1 MiB server message cap for a worst-case file", () => {
    const text = "\u20ac".repeat(300);
    const stickies = Array.from({ length: 10000 }, (_, i) => ({
      id: `00000000-0000-4000-8000-${i.toString(16).padStart(12, "0")}`,
      kind: "domain-event",
      text,
      x: i,
      y: i,
      createdAt: i,
    }));
    const big = parseCanvasJson(JSON.stringify(file({ stickies })));
    const doc = new Y.Doc();
    const sizes: number[] = [];
    doc.on("update", (update: Uint8Array) => {
      sizes.push(update.byteLength);
    });
    expect(importCanvas(doc, big)).toEqual({ added: 10000, skipped: 0 });
    expect(sizes.length).toBe(Math.ceil(10000 / IMPORT_BATCH_SIZE));
    expect(Math.max(...sizes)).toBeLessThan(1024 * 1024);
  });

  it("syncs imported stickies to a second document", () => {
    const docA = new Y.Doc();
    const docB = new Y.Doc();
    importCanvas(docA, data());
    Y.applyUpdate(docB, Y.encodeStateAsUpdate(docA));
    expect(listStickies(docB)).toEqual(listStickies(docA));
    expect(listStickies(docB)).toHaveLength(2);
  });
});

describe("0000061 REQ-001 import id case (ADR-0077)", () => {
  const UPPER = "0B0E5C1D-AAAA-4BBB-8CCC-DDDDEEEEFFFF";
  const LOWER = UPPER.toLowerCase();

  it("AC-1: an upper-case id parses and imports in lower case", () => {
    const data = parseObject(file({ stickies: [sticky(UPPER)] }));
    expect(data.stickies[0]?.id).toBe(LOWER);
    const doc = new Y.Doc();
    importCanvas(doc, data);
    expect([...stickiesOf(doc).keys()]).toEqual([LOWER]);
  });

  it("AC-2: two cases of one id in a file fail as a duplicate", () => {
    expectRejected(JSON.stringify(file({ stickies: [sticky(UPPER), sticky(LOWER)] })), /duplicate sticky id/);
  });

  it("AC-2: a canvas that holds an upper-case key skips the lower-case id", () => {
    const doc = new Y.Doc();
    stickiesOf(doc).set(UPPER, new Y.Map<unknown>(Object.entries({ ...sticky(UPPER), id: UPPER })));
    const result = importCanvas(doc, parseObject(file({ stickies: [sticky(LOWER)] })));
    expect(result).toEqual({ added: 0, skipped: 1 });
    expect(stickiesOf(doc).size).toBe(1);
  });
});

describe("0000088 REQ-001 export case-variant ids (ADR-0104)", () => {
  const UPPER = "0B0E5C1D-AAAA-4BBB-8CCC-DDDDEEEEFFFF";
  const LOWER = UPPER.toLowerCase();

  function storeRaw(doc: Y.Doc, id: string, text: string): void {
    stickiesOf(doc).set(id, new Y.Map<unknown>(Object.entries({ ...sticky(id), text })));
  }

  it("AC-1: a case-variant pair exports the first sticky and imports again", () => {
    const doc = new Y.Doc();
    storeRaw(doc, UPPER, "upper");
    storeRaw(doc, LOWER, "lower");
    const first = listStickies(doc)[0];
    const data = exportCanvas(doc, "workshop-1", NOW);
    expect(data.stickies.map((entry) => entry.id)).toEqual([first?.id]);

    const parsed = parseCanvasJson(serialiseCanvas(data));
    const target = new Y.Doc();
    expect(importCanvas(target, parsed)).toEqual({ added: 1, skipped: 0 });
    expect(listStickies(target)[0]?.text).toBe(first?.text);
  });

  it("AC-2: ids that differ beyond case all export", () => {
    const doc = new Y.Doc();
    storeRaw(doc, ID_A, "a");
    storeRaw(doc, ID_B, "b");
    storeRaw(doc, UPPER, "upper");
    expect(exportCanvas(doc, "workshop-1", NOW).stickies).toHaveLength(3);
  });
});

describe("0000091 REQ-001 import lone surrogate (ADR-0107)", () => {
  it("AC-2: a lone surrogate in text or a note fails the file, and an emoji parses", () => {
    expectRejected(JSON.stringify(file({ stickies: [sticky(ID_A, { text: "a\uD800" })] })), /invalid text/);
    expectRejected(JSON.stringify(file({ stickies: [sticky(ID_A, { note: "\uDC00b" })] })), /invalid note/);
    const data = parseObject(file({ stickies: [sticky(ID_A, { text: "\u{1F600}", note: "\u{1F4A1}" })] }));
    expect(data.stickies[0]).toMatchObject({ text: "\u{1F600}", note: "\u{1F4A1}" });
  });
});
