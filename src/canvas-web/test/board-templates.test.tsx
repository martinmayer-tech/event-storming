// 0000176 U5: a new board can start from a template, and the home page offers the templates (ADR-0193).
import {
  BOARD_TEMPLATES,
  addLane,
  addSticky,
  boardTemplate,
  framesOf,
  lanesOf,
  listStickies,
  stickiesOf,
} from "@event-storming/board-model";
import { act, cleanup, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";
import type { CanvasListApi } from "../src/canvasListApi";
import { HomePage } from "../src/HomePage";
import { templateFromSearch, useTemplateSeed } from "../src/templateSeed";

afterEach(() => {
  cleanup();
});

function emptyApi(): CanvasListApi {
  return { list: () => Promise.resolve([]), rename: (_id, name) => Promise.resolve(name) };
}

function counts(doc: Y.Doc): { stickies: number; lanes: number; frames: number } {
  return { stickies: listStickies(doc).length, lanes: lanesOf(doc).size, frames: framesOf(doc).size };
}

function expected(id: string): { stickies: number; lanes: number; frames: number } {
  const template = boardTemplate(id);
  if (!template) throw new Error(`no template ${id}`);
  return { stickies: template.stickies.length, lanes: template.lanes.length, frames: template.frames.length };
}

describe("U5 the home page offers the templates", () => {
  it("lists every template except Blank as a link to a new board from that template", () => {
    render(<HomePage api={emptyApi()} />);
    const list = screen.getByRole("list", { name: "Templates" });
    const links = within(list).getAllByRole("link");
    const offered = BOARD_TEMPLATES.filter((template) => template.id !== "blank");
    expect(links).toHaveLength(offered.length);
    offered.forEach((template, index) => {
      expect(links[index]?.getAttribute("href")).toBe(`/new?template=${template.id}`);
      expect(links[index]?.textContent).toContain(template.name);
      expect(links[index]?.textContent).toContain(template.description);
    });
  });

  it("keeps New canvas as the blank start", () => {
    render(<HomePage api={emptyApi()} />);
    expect(screen.getByRole("link", { name: "New canvas" }).getAttribute("href")).toBe("/new");
    expect(screen.getByRole("heading", { name: "Start from a template" })).toBeTruthy();
  });
});

describe("U5 the new-board path reads the template", () => {
  it("keeps a known template other than Blank", () => {
    expect(templateFromSearch("?template=big-picture")).toBe("big-picture");
    expect(templateFromSearch("?template=big-picture-remote&x=1")).toBe("big-picture-remote");
  });

  it("drops Blank, an unknown id, and a missing value", () => {
    expect(templateFromSearch("?template=blank")).toBeUndefined();
    expect(templateFromSearch("?template=nope")).toBeUndefined();
    expect(templateFromSearch("?template=")).toBeUndefined();
    expect(templateFromSearch("")).toBeUndefined();
  });
});

describe("U5 the template seed", () => {
  it("applies the template once to an empty board", () => {
    const doc = new Y.Doc();
    const { rerender } = renderHook(({ canSeed }) => useTemplateSeed(doc, "big-picture", canSeed), {
      initialProps: { canSeed: true },
    });
    expect(counts(doc)).toEqual(expected("big-picture"));
    rerender({ canSeed: true });
    expect(counts(doc)).toEqual(expected("big-picture"));
  });

  it("never applies it again after a later edit empties the board", () => {
    const doc = new Y.Doc();
    const { rerender } = renderHook(() => useTemplateSeed(doc, "big-picture", true));
    act(() => {
      doc.transact(() => {
        stickiesOf(doc).clear();
        lanesOf(doc).clear();
        framesOf(doc).clear();
      });
    });
    rerender();
    expect(counts(doc)).toEqual({ stickies: 0, lanes: 0, frames: 0 });
  });

  it("skips a board that already holds a sticky", () => {
    const doc = new Y.Doc();
    addSticky(doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    renderHook(() => useTemplateSeed(doc, "big-picture", true));
    expect(counts(doc)).toEqual({ stickies: 1, lanes: 0, frames: 0 });
  });

  it("skips a board that already holds a lane", () => {
    const doc = new Y.Doc();
    addLane(doc, { name: "Ours", y: 0, height: 200 });
    renderHook(() => useTemplateSeed(doc, "big-picture", true));
    expect(counts(doc)).toEqual({ stickies: 0, lanes: 1, frames: 0 });
  });

  it("waits while canSeed is false, then applies when it turns true", () => {
    const doc = new Y.Doc();
    const { rerender } = renderHook(({ canSeed }) => useTemplateSeed(doc, "big-picture", canSeed), {
      initialProps: { canSeed: false },
    });
    expect(counts(doc)).toEqual({ stickies: 0, lanes: 0, frames: 0 });
    rerender({ canSeed: true });
    expect(counts(doc)).toEqual(expected("big-picture"));
  });

  it("does not apply when the board fills before canSeed turns true", () => {
    const doc = new Y.Doc();
    const { rerender } = renderHook(({ canSeed }) => useTemplateSeed(doc, "big-picture", canSeed), {
      initialProps: { canSeed: false },
    });
    addSticky(doc, { text: "Synced from the server", kind: "domain-event", x: 0, y: 0 });
    rerender({ canSeed: true });
    expect(counts(doc)).toEqual({ stickies: 1, lanes: 0, frames: 0 });
  });

  it("ignores an unknown id and does nothing without a template", () => {
    const doc = new Y.Doc();
    expect(() => renderHook(() => useTemplateSeed(doc, "nope", true))).not.toThrow();
    renderHook(() => useTemplateSeed(doc, undefined, true));
    expect(counts(doc)).toEqual({ stickies: 0, lanes: 0, frames: 0 });
  });
});
