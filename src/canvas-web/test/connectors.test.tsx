// 0000182 connectors (ADR-0190): connect two stickies, follow a drag, delete with a sticky, draw on screen.
import { addConnector, addSticky, listConnectors, listStickies } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

function arrows(): FakeNode[] {
  return kit.part("connectors").children;
}

function click(index: number, at: { x: number; y: number }, shift = false): void {
  const point = { ...kit.screenOf(at.x, at.y), shift };
  kit.press(kit.node(index), point);
  kit.release(point);
}

function xs(arrow: FakeNode): number[] {
  return (arrow.points ?? []).map((point) => point.x);
}

describe("REQ-006 AC-1: the selection bar connects two stickies", () => {
  it("connects the first selected sticky to the second, and removes the connector again", async () => {
    const session = createSession();
    const first = addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    const second = addSticky(session.doc, { text: "Order paid", x: 400, y: 0 });
    await renderBoard(session);
    click(1, { x: 410, y: 10 });
    click(0, { x: 10, y: 10 }, true);
    const bar = screen.getByRole("toolbar", { name: "Selection" });
    fireEvent.click(within(bar).getByRole("button", { name: "Connect Order paid to Order placed" }));
    expect(listConnectors(session.doc).map(({ from, to }) => ({ from, to }))).toEqual([{ from: second.id, to: first.id }]);
    expect(arrows()).toHaveLength(1);
    fireEvent.click(within(bar).getByRole("button", { name: "Remove the connector" }));
    expect(listConnectors(session.doc)).toEqual([]);
    expect(arrows()).toHaveLength(0);
  });

  it("offers no connector action for three stickies", async () => {
    const session = createSession();
    for (const x of [0, 300, 600]) addSticky(session.doc, { text: `At ${x}`, x, y: 0 });
    await renderBoard(session);
    click(0, { x: 10, y: 10 });
    click(1, { x: 310, y: 10 }, true);
    click(2, { x: 610, y: 10 }, true);
    const bar = screen.getByRole("toolbar", { name: "Selection" });
    expect(within(bar).queryByRole("button", { name: /^Connect / })).toBeNull();
  });
});

describe("REQ-006 AC-2: the arrow follows its stickies", () => {
  it("draws from the edge of one sticky to the edge of the other, with a head, and follows a drag", async () => {
    const session = createSession();
    const first = addSticky(session.doc, { text: "A", x: 0, y: 0 });
    const second = addSticky(session.doc, { text: "B", x: 400, y: 0 });
    addConnector(session.doc, { from: first.id, to: second.id });
    await renderBoard(session);
    const [arrow] = arrows();
    const before = xs(arrow!);
    // The line leaves the right edge of A and ends at the left edge of B, short of both centres.
    expect(Math.min(...before)).toBeGreaterThan(80);
    expect(Math.max(...before)).toBeLessThanOrEqual(400);
    expect(arrow!.points!.length).toBeGreaterThanOrEqual(4);
    kit.press(kit.node(0), kit.screenOf(10, 10));
    kit.moveTo(kit.screenOf(10, 210));
    expect(xs(arrow!)).not.toEqual(before);
    kit.release(kit.screenOf(10, 210));
  });
});

describe("REQ-006 AC-3: deleting a sticky removes its connectors in one undo step", () => {
  it("Delete takes the connector with the sticky, and Ctrl+Z restores both", async () => {
    const session = createSession();
    const first = addSticky(session.doc, { text: "A", x: 0, y: 0 });
    const second = addSticky(session.doc, { text: "B", x: 400, y: 0 });
    addConnector(session.doc, { from: first.id, to: second.id });
    await renderBoard(session);
    click(0, { x: 10, y: 10 });
    fireEvent.keyDown(screen.getByRole("region", { name: "Canvas view" }), { key: "Delete" });
    expect(listStickies(session.doc)).toHaveLength(1);
    expect(listConnectors(session.doc)).toEqual([]);
    expect(arrows()).toHaveLength(0);
    act(() => {
      fireEvent.keyDown(document.body, { key: "z", ctrlKey: true });
    });
    expect(listStickies(session.doc)).toHaveLength(2);
    expect(listConnectors(session.doc)).toHaveLength(1);
    expect(arrows()).toHaveLength(1);
  });
});

describe("REQ-006 AC-4: arrows draw only on screen and only on change", () => {
  it("hides an arrow far off screen and leaves a drawn arrow alone when another sticky changes", async () => {
    const session = createSession();
    const a = addSticky(session.doc, { text: "A", x: 0, y: 0 });
    const b = addSticky(session.doc, { text: "B", x: 400, y: 0 });
    const far = addSticky(session.doc, { text: "Far", x: 60000, y: 60000 });
    const further = addSticky(session.doc, { text: "Further", x: 61000, y: 60000 });
    const other = addSticky(session.doc, { text: "Other", x: 0, y: 400 });
    addConnector(session.doc, { from: a.id, to: b.id });
    addConnector(session.doc, { from: far.id, to: further.id });
    await renderBoard(session);
    kit.frame();
    const [near, away] = arrows();
    expect(near!.visible).toBe(true);
    expect(away!.visible).toBe(false);
    const clears = near!.clears;
    act(() => {
      session.doc.getMap<import("yjs").Map<unknown>>("stickies").get(other.id)!.set("text", "Changed");
    });
    kit.frame();
    expect(near!.clears).toBe(clears);
  });
});

describe("0000237 REQ-002 AC-2: connectors to items draw styled, labelled, and follow moves", () => {
  it("draws an elbow with a label between a shape and a sticky, and routes again when the shape moves", async () => {
    const { addItem, updateItem } = await import("@event-storming/board-model");
    const session = createSession();
    const shape = addItem(session.doc, { type: "shape", shape: "rectangle", x: 0, y: 0 });
    const sticky = addSticky(session.doc, { text: "B", x: 500, y: 300 });
    addConnector(session.doc, { from: shape.id, to: sticky.id, style: "elbow", label: "sends" });
    await renderBoard(session);
    const line = arrows().find((node) => node.label === "connector")!;
    const label = arrows().find((node) => node.label === "connector-label");
    expect(label).toBeDefined();
    const before = JSON.stringify(line.points);
    await act(async () => {
      updateItem(session.doc, shape.id, { x: 100, y: 100 });
    });
    expect(JSON.stringify(line.points)).not.toBe(before);
  });
});
