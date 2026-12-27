import {
  MAX_STICKY_NOTE_LENGTH,
  STICKY_KINDS,
  addSticky,
  listStickies,
  updateSticky,
} from "@event-storming/board-model";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import { NOTE_MARKER_LABEL, noteMarkerRect } from "../src/StickyScene";
import { STICKY_STYLES, outlinePoints } from "../src/stickyStyles";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the page gets an empty stub. The geometry helper stays real.
vi.mock("../src/StickyScene", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../src/StickyScene")>();
  return {
    ...actual,
    StickyScene: () => null,
    default: () => null,
  };
});

function createSession(readOnly = false): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access: { state: "granted", readOnly },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

function stickyItem(name: string): HTMLElement {
  const list = screen.getByRole("list", { name: "Stickies" });
  const item = within(list)
    .getAllByRole("listitem")
    .find((entry) => entry.querySelector(".sticky-label")?.textContent?.includes(name));
  if (!item) {
    throw new Error(`No list item for ${name}`);
  }
  return item;
}

function noteLine(item: HTMLElement): string | null {
  return item.querySelector(".sticky-note")?.textContent ?? null;
}

function editForm(): HTMLElement {
  return screen.getByRole("form", { name: "Edit sticky" });
}

afterEach(() => {
  cleanup();
});

describe("0000010 req-003-technology-notes", () => {
  it("AC-1: an editor adds a note, and the list item reads it after the text", () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    render(<CanvasPage canvasId="note-canvas" session={session} />);
    openStickies();

    expect(noteLine(stickyItem("Order placed"))).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    const note = within(editForm()).getByLabelText<HTMLTextAreaElement>("Technology note");
    expect(note.tagName).toBe("TEXTAREA");
    expect(note.value).toBe("");
    expect(note.maxLength).toBe(MAX_STICKY_NOTE_LENGTH);
    fireEvent.change(note, { target: { value: "Runs on Kafka" } });
    fireEvent.click(within(editForm()).getByRole("button", { name: "Save" }));

    expect(listStickies(session.doc)[0]).toMatchObject({ id: sticky.id, note: "Runs on Kafka" });
    const item = stickyItem("Order placed");
    expect(item.textContent).toMatch(/Order placed.*Technology note: Runs on Kafka/);
    expect(item.querySelector(".sticky-label")?.textContent).toBe("Domain event: Order placed");
    expect(noteLine(item)).toBe("Technology note: Runs on Kafka");
  });

  it("AC-1: saving an empty note removes the note key and the line", () => {
    const session = createSession();
    const sticky = addSticky(session.doc, {
      text: "Order placed",
      kind: "domain-event",
      note: "Runs on Kafka",
      x: 0,
      y: 0,
    });
    render(<CanvasPage canvasId="clear-canvas" session={session} />);
    openStickies();

    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    const note = within(editForm()).getByLabelText<HTMLTextAreaElement>("Technology note");
    expect(note.value).toBe("Runs on Kafka");
    fireEvent.change(note, { target: { value: "" } });
    fireEvent.click(within(editForm()).getByRole("button", { name: "Save" }));

    expect(session.doc.getMap<Y.Map<unknown>>("stickies").get(sticky.id)?.has("note")).toBe(false);
    expect(noteLine(stickyItem("Order placed"))).toBeNull();
  });

  it("AC-1: a form saved without a note change leaves the note alone", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", note: "Runs on Kafka", x: 0, y: 0 });
    render(<CanvasPage canvasId="keep-canvas" session={session} />);
    openStickies();

    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    fireEvent.change(within(editForm()).getByLabelText("Text"), { target: { value: "Order paid" } });
    fireEvent.click(within(editForm()).getByRole("button", { name: "Save" }));

    expect(listStickies(session.doc)[0]).toMatchObject({ text: "Order paid", note: "Runs on Kafka" });
  });

  it("AC-1: a remote note reaches a viewer's list live, as text", () => {
    const session = createSession(true);
    const sticky = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    render(<CanvasPage canvasId="viewer-canvas" session={session} />);
    openStickies();

    act(() => {
      updateSticky(session.doc, sticky.id, { note: "<b>x</b>" });
    });
    const item = stickyItem("Order placed");
    expect(noteLine(item)).toBe("Technology note: <b>x</b>");
    expect(item.querySelector("b")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Edit / })).toBeNull();
  });
});

describe("0000010 req-003 note marker geometry", () => {
  it("AC-1: the marker reads T and sits in the top-right corner inside each shape", () => {
    expect(NOTE_MARKER_LABEL).toBe("T");
    for (const kind of STICKY_KINDS) {
      const style = STICKY_STYLES[kind];
      const rect = noteMarkerRect(style);
      const radians = (style.rotation * Math.PI) / 180;
      const boxWidth =
        style.width * Math.abs(Math.cos(radians)) + style.height * Math.abs(Math.sin(radians));
      const boxHeight =
        style.width * Math.abs(Math.sin(radians)) + style.height * Math.abs(Math.cos(radians));
      // Right half and top half of the bounding box.
      expect(rect.x).toBeGreaterThan(boxWidth / 2);
      expect(rect.y + rect.height).toBeLessThan(boxHeight / 2);
      // Each corner of the marker lies inside the turned shape.
      const corners = [
        { x: rect.x, y: rect.y },
        { x: rect.x + rect.width, y: rect.y },
        { x: rect.x, y: rect.y + rect.height },
        { x: rect.x + rect.width, y: rect.y + rect.height },
      ];
      for (const corner of corners) {
        const dx = corner.x - boxWidth / 2;
        const dy = corner.y - boxHeight / 2;
        const localX = dx * Math.cos(-radians) - dy * Math.sin(-radians);
        const localY = dx * Math.sin(-radians) + dy * Math.cos(-radians);
        expect(Math.abs(localX)).toBeLessThanOrEqual(style.width / 2);
        expect(Math.abs(localY)).toBeLessThanOrEqual(style.height / 2);
      }
    }
  });
});

/** Tells whether a point lies inside or on the edge of a polygon of flat points. */
function insidePolygon(points: number[], x: number, y: number): boolean {
  const count = points.length / 2;
  let sign = 0;
  for (let index = 0; index < count; index += 1) {
    const ax = points[index * 2]!;
    const ay = points[index * 2 + 1]!;
    const bx = points[((index + 1) % count) * 2]!;
    const by = points[((index + 1) % count) * 2 + 1]!;
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(cross) < 1e-9) {
      continue;
    }
    const side = Math.sign(cross);
    if (sign !== 0 && side !== sign) {
      return false;
    }
    sign = side;
  }
  return true;
}

describe("0000011 REQ-004 note marker inside each outline", () => {
  it("AC-1: every marker corner lies inside the outline of its kind", () => {
    for (const kind of STICKY_KINDS) {
      const style = STICKY_STYLES[kind];
      const polygon = outlinePoints(style);
      const rect = noteMarkerRect(style);
      const radians = (style.rotation * Math.PI) / 180;
      const boxWidth =
        style.width * Math.abs(Math.cos(radians)) + style.height * Math.abs(Math.sin(radians));
      const boxHeight =
        style.width * Math.abs(Math.sin(radians)) + style.height * Math.abs(Math.cos(radians));
      const corners = [
        { x: rect.x, y: rect.y },
        { x: rect.x + rect.width, y: rect.y },
        { x: rect.x, y: rect.y + rect.height },
        { x: rect.x + rect.width, y: rect.y + rect.height },
      ];
      for (const corner of corners) {
        // Turn each corner back into the shape's own pixels before the turn.
        const dx = corner.x - boxWidth / 2;
        const dy = corner.y - boxHeight / 2;
        const localX = dx * Math.cos(-radians) - dy * Math.sin(-radians) + style.width / 2;
        const localY = dx * Math.sin(-radians) + dy * Math.cos(-radians) + style.height / 2;
        expect(insidePolygon(polygon, localX, localY), `${kind} at ${localX}, ${localY}`).toBe(
          true,
        );
      }
    }
  });
});
