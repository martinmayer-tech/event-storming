// 0000243 REQ-004 and 0000244 REQ-005 (ADR-0249, ADR-0250): the Find panel, the tag editor, the chips, and the tag filter.
import { addFrame, addItem, addSticky, getSticky, updateItem, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FILTER_DIM_ALPHA } from "../src/StickyScene";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

function openFind(): HTMLInputElement {
  fireEvent.keyDown(document.body, { key: "f", ctrlKey: true });
  return screen.getByRole("searchbox", { name: "Search the board" }) as HTMLInputElement;
}

function count(): string {
  return within(screen.getByRole("region", { name: "Find" })).getByText(/of \d+|No matches/).textContent ?? "";
}

/** The screen point a canvas point shows at. */
function shownAt(x: number, y: number) {
  const layer = kit.layer();
  return { x: layer.position.x + x * layer.scale.x, y: layer.position.y + y * layer.scale.x };
}

function itemNode(label: string): FakeNode {
  const items = kit.part("items");
  const found = items.children.find((child) => child.label === label);
  if (!found) throw new Error(`No ${label}`);
  return found;
}

describe("0000243 REQ-004 the Find panel", () => {
  it("AC-1 and AC-2: a search finds a sticky, a shape, and a frame, and Enter steps to the third", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    addItem(session.doc, { type: "shape", shape: "rectangle", text: "order form", x: 600, y: 400, width: 200, height: 100 });
    const frame = addFrame(session.doc, { name: "Ordering", x: 2000, y: 1500, width: 400, height: 300 });
    await renderBoard(session);
    const field = openFind();
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "order" } });
    expect(count()).toBe("1 of 3");
    fireEvent.keyDown(field, { key: "Enter" });
    expect(count()).toBe("2 of 3");
    fireEvent.keyDown(field, { key: "Enter" });
    expect(count()).toBe("3 of 3");
    const centre = shownAt(frame.x + frame.width / 2, frame.y + frame.height / 2);
    expect(Math.abs(centre.x - 400)).toBeLessThan(1);
    expect(Math.abs(centre.y - 300)).toBeLessThan(1);
    // Shift+Enter steps back, and Escape closes the panel.
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
    expect(count()).toBe("2 of 3");
    fireEvent.keyDown(field, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Find" })).toBeNull();
  });

  it("AC-3: a search ignores accents and case, and the top bar button opens the panel", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Café opened", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Find" }));
    const field = screen.getByRole("searchbox", { name: "Search the board" });
    fireEvent.change(field, { target: { value: "CAFE" } });
    expect(count()).toBe("1 of 1");
    fireEvent.change(field, { target: { value: "tea" } });
    expect(count()).toBe("No matches");
  });
});

describe("0000244 REQ-005 tags on the page", () => {
  it("AC-1: a person tags a sticky, the filter dims the other sticky, and the tagged shape stays bright", async () => {
    const session = createSession();
    const tagged = addSticky(session.doc, { text: "Payment taken", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 300, y: 0 });
    const shape = addItem(session.doc, { type: "shape", shape: "rectangle", x: 0, y: 300, width: 200, height: 100 });
    updateItem(session.doc, shape.id, { tags: ["risk"] });
    await renderBoard(session);
    kit.press(kit.node(0), kit.screenOf(10, 10));
    kit.release(kit.screenOf(10, 10));
    fireEvent.click(screen.getByRole("button", { name: "Tags" }));
    const add = screen.getByRole("textbox", { name: "Add a tag" });
    fireEvent.change(add, { target: { value: "Risk" } });
    fireEvent.keyDown(add, { key: "Enter" });
    expect(getSticky(session.doc, tagged.id)?.tags).toEqual(["Risk"]);
    // The chips draw under the sticky and the shape.
    expect(kit.part("tag-chips")).toBeTruthy();
    expect(itemNode("item-shape").children.some((child) => child.children.some((inner) => inner.label === "tag-chips"))).toBe(true);

    openFind();
    const filter = within(screen.getByRole("group", { name: "Filter by tag" }));
    fireEvent.click(filter.getByRole("button", { name: /^risk 2$/i }));
    const alpha = (node: FakeNode) => (node as unknown as { alpha?: number }).alpha ?? 1;
    expect(alpha(kit.node(0))).toBe(1);
    expect(alpha(kit.node(1))).toBe(FILTER_DIM_ALPHA);
    expect(alpha(itemNode("item-shape"))).toBe(1);
    expect(count()).toBe("1 of 2");
    // A second press clears the filter.
    fireEvent.click(filter.getByRole("button", { name: /^risk 2$/i }));
    expect(alpha(kit.node(1))).toBe(1);
  });

  it("AC-3: adding a name that differs only in case keeps one tag, and a long name shows why", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "A", kind: "domain-event", x: 0, y: 0 });
    updateSticky(session.doc, sticky.id, { tags: ["Risk"] });
    await renderBoard(session);
    kit.press(kit.node(0), kit.screenOf(10, 10));
    kit.release(kit.screenOf(10, 10));
    fireEvent.click(screen.getByRole("button", { name: "Tags, 1" }));
    const add = screen.getByRole("textbox", { name: "Add a tag" });
    fireEvent.change(add, { target: { value: "risk" } });
    fireEvent.keyDown(add, { key: "Enter" });
    expect(getSticky(session.doc, sticky.id)?.tags).toEqual(["Risk"]);
    fireEvent.change(add, { target: { value: "x".repeat(33) } });
    fireEvent.keyDown(add, { key: "Enter" });
    expect(screen.getByText(/A tag holds 1 to 32 characters/)).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Remove tag Risk" }));
    });
    expect(getSticky(session.doc, sticky.id)?.tags).toBeUndefined();
  });
});
