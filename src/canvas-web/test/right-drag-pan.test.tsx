import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import { HOME_VIEWPORT, isPanButton } from "../src/StickyScene";

// jsdom has no WebGL. A stand-in PixiJS keeps the real scene code and records its handlers.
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
    handlers = new Map<string, Array<(event: unknown) => void>>();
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
    on(name: string, handler: (event: unknown) => void): this {
      this.handlers.set(name, [...(this.handlers.get(name) ?? []), handler]);
      return this;
    }
    off(name: string, handler: (event: unknown) => void): this {
      this.handlers.set(
        name,
        (this.handlers.get(name) ?? []).filter((entry) => entry !== handler),
      );
      return this;
    }
    emit(name: string, event: unknown): void {
      for (const handler of this.handlers.get(name) ?? []) {
        handler(event);
      }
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

function createSession(readOnly: boolean): CanvasSession {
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

function currentApp() {
  const app = pixi.apps[pixi.apps.length - 1];
  if (!app) {
    throw new Error("The scene has not started");
  }
  return app;
}

/** The pan offset of the sticky layer from the home view, which the scene sets from its view. */
function viewOffset(): { x: number; y: number } {
  const layer = currentApp().stage.children[0];
  if (!layer) {
    throw new Error("The scene has no layer");
  }
  return { x: layer.position.x - HOME_VIEWPORT.x, y: layer.position.y - HOME_VIEWPORT.y };
}

async function renderReadyPage(readOnly = false): Promise<ReturnType<typeof render>> {
  const result = render(<CanvasPage canvasId="right-drag" session={createSession(readOnly)} />);
  // The scene starts after the PixiJS init promise settles.
  await act(async () => {
    await Promise.resolve();
  });
  return result;
}

/** Presses a button at one point, moves the pointer by (dx, dy), and lets go. */
function dragStage(button: number, dx: number, dy: number): void {
  const { stage } = currentApp();
  stage.emit("pointerdown", { button, global: { x: 100, y: 100 }, stopPropagation() {} });
  stage.emit("pointermove", { button: -1, global: { x: 100 + dx, y: 100 + dy } });
  stage.emit("pointerup", { button, global: { x: 100 + dx, y: 100 + dy } });
}

beforeEach(() => {
  pixi.apps.length = 0;
});

afterEach(() => {
  cleanup();
});

describe("0000162 REQ-001 right-drag pan", () => {
  it("AC-1 and AC-3: the left, middle, and right buttons pan, and no other button does", () => {
    expect([0, 1, 2].map(isPanButton)).toEqual([true, true, true]);
    expect([-1, 3, 4].map(isPanButton)).toEqual([false, false, false]);
  });

  it("AC-1: a right drag and a middle drag on the stage pan the view", async () => {
    await renderReadyPage();
    dragStage(2, 40, 25);
    expect(viewOffset()).toEqual({ x: 40, y: 25 });
    dragStage(1, -10, 5);
    expect(viewOffset()).toEqual({ x: 30, y: 30 });
    dragStage(3, 50, 50);
    expect(viewOffset()).toEqual({ x: 30, y: 30 });
  });

  it("AC-1: a viewer pans with the right button too", async () => {
    await renderReadyPage(true);
    dragStage(2, 15, -20);
    expect(viewOffset()).toEqual({ x: 15, y: -20 });
  });

  it("AC-2: the canvas stops the browser menu and the middle-button autoscroll", async () => {
    const { unmount } = await renderReadyPage();
    const { canvas } = currentApp();
    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
    expect(canvas.dispatchEvent(menu)).toBe(false);
    const middle = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 1 });
    expect(canvas.dispatchEvent(middle)).toBe(false);
    const left = new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 });
    expect(canvas.dispatchEvent(left)).toBe(true);

    unmount();
    const later = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
    expect(canvas.dispatchEvent(later)).toBe(true);
  });
});
