import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import { HOME_VIEWPORT } from "../src/StickyScene";

// jsdom has no WebGL. A stand-in PixiJS keeps the real scene code and its view.
const pixi = vi.hoisted(() => {
  class FakePoint {
    x = 0;
    y = 0;
    set(x: number, y = x): void {
      this.x = x;
      this.y = y;
    }
  }
  class FakeContainer {
    children: FakeContainer[] = [];
    position = new FakePoint();
    scale = new FakePoint();
    pivot = new FakePoint();
    anchor = new FakePoint();
    visible = true;
    angle = 0;
    eventMode = "auto";
    cursor = "";
    hitArea: unknown = null;
    constructor(options: Partial<{ x: number; y: number }> = {}) {
      this.position.set(options.x ?? 0, options.y ?? 0);
    }
    get x(): number {
      return this.position.x;
    }
    get y(): number {
      return this.position.y;
    }
    addChild(...children: FakeContainer[]): void {
      this.children.push(...children);
    }
    addChildAt(child: FakeContainer, index: number): void {
      this.children = this.children.filter((entry) => entry !== child);
      this.children.splice(index, 0, child);
    }
    on(): this {
      return this;
    }
    off(): this {
      return this;
    }
    toLocal(point: { x: number; y: number }): { x: number; y: number } {
      return point;
    }
    destroy(): void {}
  }
  class FakeGraphics extends FakeContainer {
    clear(): this {
      return this;
    }
    rect(): this {
      return this;
    }
    poly(): this {
      return this;
    }
    fill(): this {
      return this;
    }
    stroke(): this {
      return this;
    }
  }
  class FakeText extends FakeContainer {
    text: string;
    style: Record<string, unknown>;
    constructor(options: { text: string; style: Record<string, unknown> }) {
      super();
      this.text = options.text;
      this.style = { ...options.style };
    }
  }
  const apps: FakeApplication[] = [];
  class FakeApplication {
    stage = new FakeContainer();
    screen = { width: 800, height: 600 };
    canvas = document.createElement("canvas");
    renderer = {
      on: () => undefined,
      runners: { prerender: { add: () => undefined }, postrender: { add: () => undefined } },
    };
    constructor() {
      apps.push(this);
    }
    ticker = { add: () => undefined, remove: () => undefined };
    render(): void {}
    init(): Promise<void> {
      return Promise.resolve();
    }
    destroy(): void {}
  }
  return {
    apps,
    module: {
      Application: FakeApplication,
      Container: FakeContainer,
      Graphics: FakeGraphics,
      Text: FakeText,
    },
  };
});

vi.mock("pixi.js", () => pixi.module);

function createSession(): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access: { state: "granted", readOnly: false },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

/** The pan offset of the sticky layer from the home view, which the scene sets from its view. */
function viewOffset(): { x: number; y: number } {
  const app = pixi.apps[pixi.apps.length - 1];
  const layer = app?.stage.children[0];
  if (!layer) {
    throw new Error("The scene has not started");
  }
  return { x: layer.position.x - HOME_VIEWPORT.x, y: layer.position.y - HOME_VIEWPORT.y };
}

async function renderReadyPage(): Promise<HTMLElement> {
  render(<CanvasPage canvasId="keys" session={createSession()} />);
  // The scene starts after the PixiJS init promise settles.
  await act(async () => {
    await Promise.resolve();
  });
  expect(screen.getByRole("button", { name: "Zoom in" }).hasAttribute("disabled")).toBe(false);
  return screen.getByRole("region", { name: "Canvas view" });
}

beforeEach(() => {
  pixi.apps.length = 0;
});

afterEach(() => {
  cleanup();
});

describe("0000011 REQ-001 keyboard view", () => {
  it("AC-3: the Canvas view region is in the tab order and the canvas stays hidden", async () => {
    const region = await renderReadyPage();
    expect(region.tabIndex).toBe(0);
    const scene = region.querySelector(".sticky-scene");
    expect(scene).not.toBeNull();
    expect(scene?.getAttribute("aria-hidden")).toBe("true");
    expect(scene?.querySelector("canvas")).not.toBeNull();
    region.focus();
    expect(document.activeElement).toBe(region);
  });

  it("AC-1: arrow keys pan the focused view and stop the page scroll", async () => {
    const region = await renderReadyPage();
    region.focus();
    const scrollBefore = { x: window.scrollX, y: window.scrollY };

    const right = fireEvent.keyDown(region, { key: "ArrowRight" });
    expect(right).toBe(false);
    expect(viewOffset()).toEqual({ x: -50, y: 0 });

    const down = fireEvent.keyDown(region, { key: "ArrowDown", shiftKey: true });
    expect(down).toBe(false);
    expect(viewOffset()).toEqual({ x: -50, y: -200 });
    expect({ x: window.scrollX, y: window.scrollY }).toEqual(scrollBefore);
  });

  it("AC-2: zoom keys match the zoom buttons", async () => {
    const region = await renderReadyPage();
    region.focus();
    const level = screen.getByLabelText(/zoom level/i);
    const readings: string[] = [];
    for (const key of ["+", "=", "-", "0"]) {
      expect(fireEvent.keyDown(region, { key })).toBe(false);
      readings.push(level.textContent ?? "");
    }
    expect(readings).toEqual(["125%", "156%", "125%", "100%"]);
  });

  it("AC-3: keys with focus elsewhere change nothing", async () => {
    await renderReadyPage();
    const addButton = screen.getByRole("button", { name: "Stickies" });
    addButton.focus();
    expect(fireEvent.keyDown(addButton, { key: "ArrowRight" })).toBe(true);
    expect(fireEvent.keyDown(addButton, { key: "+" })).toBe(true);
    expect(viewOffset()).toEqual({ x: 0, y: 0 });
    expect(screen.getByLabelText(/zoom level/i).textContent).toBe("100%");
  });

  it("AC-3: the region leaves other keys to the page", async () => {
    const region = await renderReadyPage();
    region.focus();
    expect(fireEvent.keyDown(region, { key: "a" })).toBe(true);
    expect(fireEvent.keyDown(region, { key: "ArrowRight", ctrlKey: true })).toBe(true);
    expect(viewOffset()).toEqual({ x: 0, y: 0 });
  });
});
