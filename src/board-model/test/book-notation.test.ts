// 0000171: the book's opportunity and value kinds (ADR-0188).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  PHASE_KINDS,
  STICKY_KINDS,
  addSticky,
  exportCanvas,
  importCanvas,
  isStickyKind,
  listStickies,
  parseStickyInput,
} from "../src/index";

const BOOK_KINDS = ["opportunity", "value-created", "value-destroyed"] as const;

describe("0000171 REQ-001 book kinds", () => {
  it("AC-1: each book kind is a sticky kind", () => {
    for (const kind of BOOK_KINDS) expect(isStickyKind(kind)).toBe(true);
  });

  it("AC-2: Big Picture and Process Modelling offer every book kind", () => {
    for (const phase of ["big-picture", "process-modelling", "software-design"] as const) {
      expect(PHASE_KINDS[phase]).toEqual(expect.arrayContaining([...BOOK_KINDS]));
    }
  });

  it("AC-3: a book kind survives an add, the create body check, and a JSON round trip", () => {
    const doc = new Y.Doc();
    for (const [index, kind] of BOOK_KINDS.entries()) {
      expect(parseStickyInput({ text: "Fast refunds", kind, x: index, y: 0 }).kind).toBe(kind);
      addSticky(doc, { text: "Fast refunds", kind, x: index * 200, y: 0 });
    }
    const copy = new Y.Doc();
    importCanvas(copy, exportCanvas(doc, "book-notation"));
    expect(listStickies(copy).map((sticky) => sticky.kind).sort()).toEqual([...BOOK_KINDS].sort());
  });

  it("AC-3: the OpenAPI StickyKind enum lists every kind in order", () => {
    const spec = readFileSync(new URL("../../sync-server/docs/openapi.yaml", import.meta.url), "utf8");
    const line = /StickyKind:\n\s+type: string\n\s+enum: \[([^\]]+)\]/.exec(spec);
    expect(line?.[1]?.split(",").map((kind) => kind.trim())).toEqual([...STICKY_KINDS]);
  });
});
