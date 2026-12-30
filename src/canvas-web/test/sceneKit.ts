/** Shared helpers for tests that run the real board scene on the PixiJS fake (0000173, ADR-0190). */
import { act, render } from "@testing-library/react";
import { createElement } from "react";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { HOME_VIEWPORT } from "../src/StickyScene";
import type { createPixiFake } from "./pixiFake";

export type FakeNode = {
  children: FakeNode[];
  x: number;
  y: number;
  angle?: number;
  visible: boolean;
  label: string;
  text?: string;
  hitArea?: { width: number; height: number } | null;
  strokes?: Array<{ width: number; color: string } | undefined>;
  clears?: number;
  points?: Array<{ x: number; y: number }>;
  rects?: Array<{ x: number; y: number; width: number; height: number }>;
  fills?: Array<{ color: string; alpha?: number } | undefined>;
  position: { x: number; y: number };
  scale: { x: number; y: number };
  emit(name: string, event: unknown): void;
};

type FakeApp = { stage: FakeNode; frame(): void; screen: { width: number; height: number } };

export function createSession(access: CanvasAccess = { state: "granted", readOnly: false }): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access,
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

export async function renderBoard(session: CanvasSession) {
  const view = render(createElement(CanvasPage, { canvasId: "board-objects", session }));
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

type Pointer = { x: number; y: number; shift?: boolean; button?: number };

export function sceneKit(pixi: { fake: null | ReturnType<typeof createPixiFake> }) {
  function app(): FakeApp {
    const started = pixi.fake?.apps.at(-1);
    if (!started) throw new Error("The scene did not start");
    return started as unknown as FakeApp;
  }
  function layer(): FakeNode {
    const found = app().stage.children[0];
    if (!found) throw new Error("No layer");
    return found;
  }
  /** The child of the layer with the given label, such as "lanes", "frames", "pivots", or "connectors". */
  function part(label: string): FakeNode {
    const queue = [...layer().children];
    while (queue.length > 0) {
      const next = queue.shift()!;
      if (next.label === label) return next;
      queue.push(...next.children);
    }
    throw new Error(`No ${label} layer`);
  }
  function node(index: number): FakeNode {
    const found = layer().children[1]?.children[index];
    if (!found) throw new Error(`No node at ${index}`);
    return found;
  }
  const pointerEvent = ({ x, y, shift = false, button = 0 }: Pointer) => ({
    button,
    shiftKey: shift,
    global: { x, y },
    stopPropagation: () => undefined,
  });
  function press(target: FakeNode, at: Pointer = { x: 0, y: 0 }): void {
    act(() => target.emit("pointerdown", pointerEvent(at)));
  }
  function moveTo(at: Pointer): void {
    act(() => app().stage.emit("pointermove", pointerEvent(at)));
  }
  function release(at: Pointer = { x: 0, y: 0 }): void {
    act(() => app().stage.emit("pointerup", pointerEvent(at)));
  }
  function frame(): void {
    act(() => app().frame());
  }
  /** A screen point on the fake canvas for a canvas point at the home view. */
  function screenOf(x: number, y: number): { x: number; y: number } {
    return { x: x + HOME_VIEWPORT.x, y: y + HOME_VIEWPORT.y };
  }
  return { app, layer, part, node, press, moveTo, release, frame, screenOf };
}
