// 0000199 (ADR-0199) U5: lane titles stay clear of the tool rail at any zoom.
import { addLane } from "@event-storming/board-model";
import { cleanup, fireEvent, screen } from "@testing-library/react";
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
  vi.restoreAllMocks();
});

function tab(): FakeNode {
  const lane = kit.part("lanes").children[0]!;
  return lane.children.find((child) => child.label === "lane-tab")!;
}

/** The screen x of the lane tab's left edge. */
function tabScreenX(): number {
  const layer = kit.layer();
  // The fake layer keeps scale 0 until the first view change, which means scale 1.
  return layer.x + tab().x * (layer.scale.x || 1);
}

/** Makes the tool rail report a right edge, as a wide rail with a scroll bar does. */
function railRightAt(right: number): void {
  const real = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    if (this.classList.contains("tool-rail")) return { left: 12, right, top: 0, bottom: 400, width: right - 12, height: 400, x: 12, y: 0, toJSON: () => ({}) } as DOMRect;
    return real.call(this);
  });
}

describe("REQ-005: lane tabs and the tool rail", () => {
  it("AC-1: starts each tab 12 pixels right of the rail, also after a zoom out", async () => {
    railRightAt(140);
    const session = createSession();
    addLane(session.doc, { name: "Facilitator", y: 0, height: 200 });
    await renderBoard(session);
    expect(tabScreenX()).toBeCloseTo(152);
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    kit.frame();
    expect(kit.layer().scale.x).toBeLessThan(1);
    expect(tabScreenX()).toBeCloseTo(152);
  });

  it("AC-2: keeps the old 112 pixel place when the rail has no size", async () => {
    const session = createSession();
    addLane(session.doc, { name: "Facilitator", y: 0, height: 200 });
    await renderBoard(session);
    expect(tabScreenX()).toBeCloseTo(112);
  });
});
