import { afterEach, describe, expect, it, vi } from "vitest";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

import { Container } from "pixi.js";
import { speakingView } from "../src/speaking";
import { CONE_LINE_COUNT } from "../src/voiceIconShape";
import { createVoiceIconLayer } from "../src/voiceIconLayer";
import { VOICE_PALETTE, type VoiceIcon } from "../src/voiceIcons";

type Node = {
  children: Node[];
  label: string;
  visible: boolean;
  rotation: number;
  position: { x: number; y: number };
  scale: { x: number; y: number };
  eventMode: string;
  strokes: unknown[];
  clears: number;
  text?: string;
  emit(name: string, event: unknown): void;
};

function icon(key: string, own: boolean, x = 100, y = 100, userId = key): VoiceIcon {
  return { key, userId, label: key === "own" ? "Martin" : "Ana", colour: own ? VOICE_PALETTE[0]! : VOICE_PALETTE[1]!, x, y, heading: 0, own };
}

function setup(options: { reduced?: boolean; facing?: boolean } = {}) {
  const world = new Container() as unknown as Container & Node;
  const stage = new Container() as unknown as Container & Node;
  const host = document.createElement("div");
  document.body.appendChild(host);
  let clock = 0;
  const moves: Array<{ spot: { x: number; y: number; heading: number }; done: boolean }> = [];
  const onShowOwn = vi.fn();
  const layer = createVoiceIconLayer({
    world,
    stage,
    host,
    reducedMotion: () => options.reduced ?? false,
    invalidate: () => {},
    onOwnMove: (spot, done) => moves.push({ spot, done }),
    onShowOwn,
    now: () => clock,
    ...(options.facing !== undefined ? { facing: options.facing } : {}),
  });
  layer.setView({ x: 0, y: 0, scale: 1 }, { width: 800, height: 600 });
  const root = () => (world as unknown as Node).children[0]!;
  const nodeOf = (key: string) => root().children.find((child) => child.label === `voice-icon:${key}`)!;
  return {
    layer,
    stage: stage as unknown as Node,
    host,
    moves,
    onShowOwn,
    root,
    nodeOf,
    advance(ms: number) {
      clock += ms;
    },
  };
}

/** The lit lines of an icon: its turned container holds the cone, the lit lines, then the body. */
function litOf(node: Node): Node {
  return node.children[0]!.children[1]!;
}

/** 0000219: the PixiJS layer of the voice icons (ADR-0218). */
describe("0000219 voice icons: the layer", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("draws each icon above the stickies with its name, and only the own icon takes a press", () => {
    const { layer, root, nodeOf } = setup();
    layer.setIcons([icon("own", true), icon("peer:2", false, 300, 100, "ana")]);
    expect(root().label).toBe("voice-icons");
    expect(nodeOf("own").eventMode).toBe("static");
    expect(nodeOf("peer:2").eventMode).toBe("none");
    expect(nodeOf("peer:2").children[1]!.children[1]!.text).toBe("Ana");
  });

  it("ends a press on the own icon there, so no sticky or marquee sees it, and reports the drag", () => {
    const { layer, stage, moves, nodeOf } = setup();
    layer.setIcons([icon("own", true)]);
    const stopped = vi.fn();
    nodeOf("own").emit("pointerdown", { button: 0, global: { x: 110, y: 100 }, stopPropagation: stopped });
    expect(stopped).toHaveBeenCalled();
    stage.emit("pointermove", { global: { x: 210, y: 150 } });
    stage.emit("pointerup", {});
    expect(moves).toEqual([
      { spot: { x: 200, y: 150, heading: 0 }, done: false },
      { spot: { x: 100, y: 100, heading: 0 }, done: true },
    ]);
  });

  it("eases another person's icon to a new spot, and places it at once with less motion", () => {
    const eased = setup();
    eased.layer.setIcons([icon("peer:2", false, 0, 0)]);
    eased.layer.setIcons([icon("peer:2", false, 100, 0)]);
    eased.advance(150);
    expect(eased.layer.tick()).toBe(true);
    expect(eased.nodeOf("peer:2").position.x).toBeCloseTo(50);
    eased.advance(200);
    eased.layer.tick();
    expect(eased.nodeOf("peer:2").position.x).toBe(100);

    const still = setup({ reduced: true });
    still.layer.setIcons([icon("peer:2", false, 0, 0)]);
    still.layer.setIcons([icon("peer:2", false, 100, 0)]);
    expect(still.nodeOf("peer:2").position.x).toBe(100);
  });

  it("moves the own icon with the arrow keys on its focusable button", () => {
    const { layer, host, moves } = setup();
    layer.setIcons([icon("own", true)]);
    const button = host.querySelector<HTMLButtonElement>("[data-testid=voice-icon-focus]")!;
    expect(button.getAttribute("aria-label")).toBe("Your voice position");
    expect(document.getElementById(button.getAttribute("aria-describedby")!)?.textContent).toBe(
      "Arrow keys move it. Shift with an arrow moves it further. Q and E turn it.",
    );
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", shiftKey: true, bubbles: true }));
    button.dispatchEvent(new KeyboardEvent("keydown", { key: "e", bubbles: true }));
    expect(moves).toEqual([
      { spot: { x: 110, y: 100, heading: 0 }, done: true },
      { spot: { x: 100, y: 50, heading: 0 }, done: true },
      { spot: { x: 100, y: 100, heading: 15 }, done: true },
    ]);
  });

  it("turns with Q and E and offers a handle once facing is on", () => {
    const { layer, host, moves, nodeOf } = setup({ facing: true });
    layer.setIcons([icon("own", true)]);
    host.querySelector("button")!.dispatchEvent(new KeyboardEvent("keydown", { key: "q", bubbles: true }));
    expect(moves.at(-1)).toEqual({ spot: { x: 100, y: 100, heading: -15 }, done: true });
    // The turned part holds the cone, the lit lines, the body, and the handle.
    expect(nodeOf("own").children[0]!.children).toHaveLength(4);
  });

  it("shows the edge marker while the own icon is out of view, and its click asks to show the icon", () => {
    const { layer, host, onShowOwn } = setup();
    layer.setIcons([icon("own", true)]);
    const marker = host.querySelector<HTMLButtonElement>("[data-testid=voice-edge-marker]")!;
    expect(marker.hidden).toBe(true);
    layer.setView({ x: -2000, y: 0, scale: 1 }, { width: 800, height: 600 });
    expect(marker.hidden).toBe(false);
    expect(marker.getAttribute("aria-label")).toBe("Your voice position is out of view. Show it");
    marker.click();
    expect(onShowOwn).toHaveBeenCalledOnce();
  });

  it("draws nothing per frame for a silent icon at rest", () => {
    const { layer, nodeOf } = setup();
    layer.setIcons([icon("peer:2", false)]);
    layer.tick();
    const clears = litOf(nodeOf("peer:2")).clears;
    expect(layer.tick()).toBe(false);
    expect(litOf(nodeOf("peer:2")).clears).toBe(clears);
  });

  it("lights every cone line while someone speaks, with a pulse, then fades out", () => {
    const { layer, nodeOf, advance } = setup();
    layer.setIcons([icon("peer:2", false, 100, 100, "ana")]);
    layer.setSpeaking(speakingView(new Set(["ana"])));
    advance(100);
    expect(layer.tick()).toBe(true);
    // Nine lines, each in eight pieces for the travelling pulse.
    expect(litOf(nodeOf("peer:2")).strokes).toHaveLength(CONE_LINE_COUNT * 8);
    layer.setSpeaking(speakingView(new Set()));
    for (let frame = 0; frame < 200; frame += 1) {
      advance(16);
      layer.tick();
    }
    expect(litOf(nodeOf("peer:2")).strokes).toHaveLength(0);
    expect(layer.tick()).toBe(false);
  });

  it("lights the lines by volume with no travelling pulse when the device asks for less motion", () => {
    const { layer, nodeOf, advance } = setup({ reduced: true });
    layer.setIcons([icon("peer:2", false, 100, 100, "ana")]);
    layer.setSpeaking(speakingView(new Set(["ana"])));
    advance(100);
    layer.tick();
    const strokes = litOf(nodeOf("peer:2")).strokes as Array<{ alpha: number }>;
    expect(strokes).toHaveLength(CONE_LINE_COUNT);
    expect(new Set(strokes.map((stroke) => stroke.alpha.toFixed(3))).size).toBe(1);
  });

  it("finds an icon under a board point, so a double-click there makes no sticky", () => {
    const { layer } = setup();
    layer.setIcons([icon("peer:2", false, 100, 100)]);
    expect(layer.hits({ x: 110, y: 105 })).toBe(true);
    expect(layer.hits({ x: 300, y: 300 })).toBe(false);
  });
});
