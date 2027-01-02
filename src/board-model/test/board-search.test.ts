import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import {
  MAX_SEARCH_QUERY,
  SEARCH_SOURCES,
  addConnector,
  addFrame,
  addItem,
  addLane,
  addSticky,
  foldText,
  searchBoard,
  type SearchSource,
} from "../src/index";

describe("0000243 REQ-004 board search (ADR-0249)", () => {
  it("finds stickies, items, and frames, top to bottom, ignoring case", () => {
    const doc = new Y.Doc();
    const frame = addFrame(doc, { name: "Ordering", x: 0, y: 0, width: 800, height: 600 });
    const shape = addItem(doc, { type: "shape", shape: "rectangle", text: "order form", x: 50, y: 400 });
    const sticky = addSticky(doc, { text: "Order placed", x: 300, y: 100 });
    addSticky(doc, { text: "Payment taken", x: 0, y: 50 });
    const result = searchBoard(doc, { query: "ORDER" });
    expect(result.total).toBe(3);
    expect(result.matches.map((match) => match.id)).toEqual([frame.id, sticky.id, shape.id]);
    expect(result.matches[1]).toMatchObject({ kind: "sticky", field: "text", text: "Order placed" });
  });

  it("ignores accents, and reads notes, lanes, connector labels, and tags", () => {
    const doc = new Y.Doc();
    const cafe = addSticky(doc, { text: "Café opened", x: 0, y: 0 });
    const noted = addSticky(doc, { text: "Paid", note: "Stripe webhook", x: 0, y: 300 });
    const lane = addLane(doc, { name: "Barista", y: 500, height: 200 });
    const tagged = addItem(doc, { type: "sticky", x: 0, y: 900, tags: ["stripe"] });
    addConnector(doc, { from: cafe.id, to: noted.id, label: "then stripe" });
    expect(searchBoard(doc, { query: "cafe" }).matches.map((match) => match.id)).toEqual([cafe.id]);
    const stripe = searchBoard(doc, { query: "stripe" }).matches;
    expect(stripe.map((match) => match.field).sort()).toEqual(["label", "note", "tag"]);
    expect(stripe.find((match) => match.id === tagged.id)?.field).toBe("tag");
    expect(searchBoard(doc, { query: "barista" }).matches[0]).toMatchObject({ kind: "lane", id: lane.id });
    expect(foldText("ÉLAN")).toBe("elan");
  });

  it("filters by tag, and lists every holder of a tag with no query", () => {
    const doc = new Y.Doc();
    const a = addSticky(doc, { text: "risk one", x: 0, y: 0, tags: ["Risk"] });
    addSticky(doc, { text: "risk two", x: 0, y: 200 });
    const b = addItem(doc, { type: "text", text: "plain", x: 0, y: 400, tags: ["risk"] });
    expect(searchBoard(doc, { query: "one", tag: "risk" }).matches.map((match) => match.id)).toEqual([a.id]);
    expect(searchBoard(doc, { tag: "RISK" }).matches.map((match) => match.id)).toEqual([a.id, b.id]);
    expect(searchBoard(doc, {}).total).toBe(0);
  });

  it("caps the page, keeps the total, and refuses a long query", () => {
    const doc = new Y.Doc();
    for (let index = 0; index < 30; index++) addSticky(doc, { text: `event ${index}`, x: 0, y: index * 10 });
    const page = searchBoard(doc, { query: "event", limit: 5 });
    expect(page.matches).toHaveLength(5);
    expect(page.total).toBe(30);
    expect(() => searchBoard(doc, { query: "x".repeat(MAX_SEARCH_QUERY + 1) })).toThrow(RangeError);
  });

  it("takes a new source, as comments will add one", () => {
    const doc = new Y.Doc();
    const source: SearchSource = () => [{ kind: "comment", id: "c1", field: "text", text: "needle here", box: { x: 0, y: 0, width: 1, height: 1 } }];
    SEARCH_SOURCES.push(source);
    try {
      expect(searchBoard(doc, { query: "needle" }).matches[0]).toMatchObject({ kind: "comment", id: "c1" });
    } finally {
      SEARCH_SOURCES.splice(SEARCH_SOURCES.indexOf(source), 1);
    }
  });

  it("searches 20,000 stickies in under 50 milliseconds", () => {
    const doc = new Y.Doc();
    doc.transact(() => {
      for (let index = 0; index < 20_000; index++) addSticky(doc, { text: `sticky number ${index}`, x: index % 100, y: index });
    });
    searchBoard(doc, { query: "number 1999" });
    const start = performance.now();
    const result = searchBoard(doc, { query: "number 1999" });
    expect(performance.now() - start).toBeLessThan(50);
    expect(result.total).toBe(11);
  });
});
