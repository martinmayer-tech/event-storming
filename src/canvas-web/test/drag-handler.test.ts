import {
  addSticky,
  deleteSticky,
  listStickies,
  updateSticky,
} from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import * as Y from "yjs";
import { createDragHandler, type Point } from "../src/dragHandler";

/** A canvas document that counts each update it records. */
function countedDoc(): { doc: Y.Doc; updates: () => number } {
  const doc = new Y.Doc();
  let count = 0;
  doc.on("update", () => {
    count += 1;
  });
  return { doc, updates: () => count };
}

function writeTo(doc: Y.Doc) {
  return (id: string, position: Point) => {
    updateSticky(doc, id, position);
  };
}

describe("req-003-edit-move-delete", () => {
  it("AC-2: a drag through three points writes once at its end", () => {
    const { doc, updates } = countedDoc();
    const sticky = addSticky(doc, { text: "Order placed", x: 40, y: 40 });
    const before = updates();
    const drag = createDragHandler(writeTo(doc));

    drag.start(sticky.id, { x: 40, y: 40 }, { x: 50, y: 50 });
    drag.move({ x: 100, y: 80 });
    drag.move({ x: 200, y: 150 });
    drag.move({ x: 280, y: 190 });
    drag.end({ x: 310, y: 210 });

    expect(updates() - before).toBe(1);
    const [moved] = listStickies(doc);
    expect({ x: moved?.x, y: moved?.y }).toEqual({ x: 300, y: 200 });
  });

  it("a move keeps the grab offset and writes nothing", () => {
    const { doc, updates } = countedDoc();
    const sticky = addSticky(doc, { text: "Order placed", x: 40, y: 40 });
    const before = updates();
    const drag = createDragHandler(writeTo(doc));

    drag.start(sticky.id, { x: 40, y: 40 }, { x: 50, y: 60 });
    const position = drag.move({ x: 100, y: 100 });

    expect(position).toEqual({ id: sticky.id, x: 90, y: 80 });
    expect(updates() - before).toBe(0);
  });

  it("a drag whose sticky no longer exists writes nothing", () => {
    const { doc, updates } = countedDoc();
    const sticky = addSticky(doc, { text: "Order placed", x: 40, y: 40 });
    const drag = createDragHandler(writeTo(doc));

    drag.start(sticky.id, { x: 40, y: 40 }, { x: 50, y: 50 });
    drag.move({ x: 150, y: 150 });
    deleteSticky(doc, sticky.id);
    const before = updates();
    drag.end({ x: 310, y: 210 });

    expect(updates() - before).toBe(0);
    expect(listStickies(doc)).toEqual([]);
  });

  it("pointer moves and ups with no drag write nothing", () => {
    const written: Array<[string, Point]> = [];
    const drag = createDragHandler((id, position) => {
      written.push([id, position]);
    });

    expect(drag.move({ x: 10, y: 10 })).toBeNull();
    drag.end({ x: 20, y: 20 });

    expect(written).toEqual([]);
    expect(drag.activeId()).toBeNull();
  });

  it("a second pointer up after a drag writes nothing more", () => {
    const written: Array<[string, Point]> = [];
    const drag = createDragHandler((id, position) => {
      written.push([id, position]);
    });

    drag.start("sticky-1", { x: 0, y: 0 }, { x: 0, y: 0 });
    expect(drag.activeId()).toBe("sticky-1");
    drag.end({ x: 30, y: 40 });
    drag.end({ x: 60, y: 80 });

    expect(written).toEqual([["sticky-1", { x: 30, y: 40 }]]);
    expect(drag.activeId()).toBeNull();
  });
});
