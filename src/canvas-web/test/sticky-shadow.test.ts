// 0000168 REQ-002 (ADR-0184): the shared shadow image of each sticky kind.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DRAG_SHADOW,
  RESTING_SHADOW,
  buildShadowAtlas,
  createShadowCanvas,
  drawShadow,
  shadowHole,
  shadowLayout,
  shadowKey,
  shadowMesh,
  writeShadows,
  type ShadowCanvas,
  type ShadowContext,
} from "../src/stickyShadow";
import { STICKY_STYLES, boundingBox, turnedOutlinePoints } from "../src/stickyStyles";

function recordingCanvas() {
  const path: Array<[string, number, number]> = [];
  /** The state of the context at each fill. */
  const fills: Array<{ shadowColor: string; mode: string; offsetX: number; offsetY: number }> = [];
  const context = {
    fillStyle: "",
    globalCompositeOperation: "source-over" as GlobalCompositeOperation,
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    beginPath: () => path.push(["begin", 0, 0]),
    moveTo: (x: number, y: number) => path.push(["move", x, y]),
    lineTo: (x: number, y: number) => path.push(["line", x, y]),
    closePath: () => path.push(["close", 0, 0]),
    fill: () => {
      path.push(["fill", 0, 0]);
      fills.push({
        shadowColor: context.shadowColor,
        mode: context.globalCompositeOperation,
        offsetX: context.shadowOffsetX,
        offsetY: context.shadowOffsetY,
      });
    },
  } satisfies ShadowContext;
  const sizes: Array<[number, number]> = [];
  const create = (width: number, height: number): ShadowCanvas => {
    sizes.push([width, height]);
    return { width, height, getContext: () => context };
  };
  return { context, path, fills, sizes, create };
}

describe("REQ-002 the shadow values", () => {
  it("AC-2 and AC-3: the resting and drag shadows follow the design handoff", () => {
    expect(RESTING_SHADOW).toEqual({ x: 5, y: 6, blur: 8, alpha: 0.4 });
    expect(DRAG_SHADOW).toEqual({ x: 10, y: 12, blur: 12, alpha: 0.48 });
  });
});

describe("REQ-002 shadowLayout", () => {
  it("AC-2: the image holds the box with room for the blur, offset down and to the right", () => {
    const layout = shadowLayout(STICKY_STYLES["domain-event"], RESTING_SHADOW);
    expect(layout).toEqual({ pad: 12, x: 5 - 12, y: 6 - 12, width: 160 + 24, height: 100 + 24 });
  });

  it("AC-3: the drag shadow takes a wider pad and a longer offset", () => {
    const layout = shadowLayout(STICKY_STYLES.actor, DRAG_SHADOW);
    expect(layout).toEqual({ pad: 18, x: 10 - 18, y: 12 - 18, width: 100 + 36, height: 80 + 36 });
  });

  it("AC-2: the turned hotspot casts the shadow of its whole bounding box", () => {
    const box = boundingBox(STICKY_STYLES.hotspot);
    const layout = shadowLayout(STICKY_STYLES.hotspot, RESTING_SHADOW);
    expect(layout.width).toBe(Math.ceil(box.width) + 24);
  });
});

describe("REQ-002 drawShadow", () => {
  it("AC-2: draws the outline with its shadow at the pad, then cuts the outline out of the image", () => {
    const { context, path, fills, sizes, create } = recordingCanvas();
    const canvas = drawShadow(STICKY_STYLES.aggregate, RESTING_SHADOW, create);
    expect(canvas).not.toBeNull();
    expect(sizes).toEqual([[220 + 24, 160 + 24]]);
    expect(context.shadowBlur).toBe(8);
    const moves = path.filter(([step]) => step === "move" || step === "line");
    // The aggregate keeps its octagon: eight corners, traced once to cast and once to cut.
    expect(moves).toHaveLength(16);
    const [, firstX, firstY] = moves[0]!;
    // The outline sits inside the image, which WebKit needs to draw its shadow at all.
    expect(firstX).toBe(28 + 12 - 5);
    expect(firstY).toBe(12 - 6);
    expect(firstX + context.shadowOffsetX).toBe(28 + 12);
    expect(firstY + context.shadowOffsetY).toBe(12);
    expect(fills).toEqual([
      { shadowColor: "rgba(20, 20, 20, 0.4)", mode: "source-over", offsetX: 5, offsetY: 6 },
      { shadowColor: "rgba(0, 0, 0, 0)", mode: "destination-out", offsetX: 5, offsetY: 6 },
    ]);
  });

  it("AC-2: gives null when the browser offers no 2D canvas", () => {
    expect(drawShadow(STICKY_STYLES.actor, RESTING_SHADOW, () => null)).toBeNull();
    const noContext = (width: number, height: number): ShadowCanvas => ({ width, height, getContext: () => null });
    expect(drawShadow(STICKY_STYLES.actor, RESTING_SHADOW, noContext)).toBeNull();
  });
});

describe("REQ-002 shadowHole and shadowMesh", () => {
  it("AC-2: a box sticky skips its whole box, less a pixel, where the cut left the image empty", () => {
    // The domain event's box starts at the pad less the offset: 12 - 5 and 12 - 6.
    expect(shadowHole(STICKY_STYLES["domain-event"], RESTING_SHADOW)).toEqual({ x: 8, y: 7, width: 158, height: 98 });
  });

  it("AC-2: the octagon and the turned hotspot skip only the part inside their outline", () => {
    for (const kind of ["aggregate", "hotspot"] as const) {
      const style = STICKY_STYLES[kind];
      const hole = shadowHole(style, RESTING_SHADOW);
      const box = boundingBox(style);
      expect(hole.width).toBeLessThan(box.width - 2);
      expect(hole.width).toBeGreaterThan(box.width / 3);
    }
  });

  it("AC-2: the mesh covers the image as four bands around the hole, in 16 points", () => {
    const style = STICKY_STYLES["domain-event"];
    const layout = shadowLayout(style, RESTING_SHADOW);
    const hole = shadowHole(style, RESTING_SHADOW);
    const mesh = shadowMesh(style, RESTING_SHADOW);
    expect(mesh.positions).toHaveLength(32);
    expect(mesh.indices).toHaveLength(24);
    let area = 0;
    for (let index = 0; index < mesh.indices.length; index += 3) {
      const [a, b, c] = [0, 1, 2].map((offset) => mesh.indices[index + offset]!);
      const ax = mesh.positions[a! * 2]!;
      const ay = mesh.positions[a! * 2 + 1]!;
      const bx = mesh.positions[b! * 2]!;
      const by = mesh.positions[b! * 2 + 1]!;
      const cx = mesh.positions[c! * 2]!;
      const cy = mesh.positions[c! * 2 + 1]!;
      area += Math.abs((bx - ax) * (cy - ay) - (by - ay) * (cx - ax)) / 2;
    }
    expect(area).toBe(layout.width * layout.height - hole.width * hole.height);
    // Each point maps to the same place in the image.
    expect(mesh.uvs[2]! * layout.width).toBeCloseTo(mesh.positions[2]!);
    expect(mesh.uvs[5]! * layout.height).toBeCloseTo(mesh.positions[5]!);
  });
});

describe("REQ-002 buildShadowAtlas and writeShadows", () => {
  const styles = [STICKY_STYLES["domain-event"], STICKY_STYLES.actor];

  it("AC-2 and AC-3: one atlas holds each style at rest and in a drag, one below the other", () => {
    const { sizes, create } = recordingCanvas();
    const atlas = buildShadowAtlas(styles, create);
    expect(atlas).not.toBeNull();
    expect(sizes).toHaveLength(1);
    const tops = styles.flatMap((style) => [false, true].map((lifted) => atlas!.slots.get(shadowKey(style, lifted))!.top));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    expect(new Set(tops).size).toBe(4);
    const last = atlas!.slots.get(shadowKey(STICKY_STYLES.actor, true))!;
    expect(atlas!.height).toBeGreaterThanOrEqual(last.top + last.layout.height);
    expect(buildShadowAtlas(styles, () => null)).toBeNull();
  });

  it("AC-2: writes every placed shadow into one set of points, mapped into its slot", () => {
    const atlas = buildShadowAtlas(styles, recordingCanvas().create)!;
    const restKey = shadowKey(STICKY_STYLES["domain-event"], false);
    const mesh = writeShadows(atlas, [
      { key: restKey, x: 0, y: 0 },
      { key: shadowKey(STICKY_STYLES.actor, true), x: 500, y: 40 },
    ]);
    expect(mesh.positions).toHaveLength(64);
    expect(mesh.indices).toHaveLength(48);
    const rest = atlas.slots.get(restKey)!;
    expect([mesh.positions[0], mesh.positions[1]]).toEqual([rest.layout.x, rest.layout.y]);
    expect([mesh.uvs[0], mesh.uvs[1]]).toEqual([0, rest.top / atlas.height]);
    // The second shadow's triangles point at its own 16 points.
    expect(Math.min(...mesh.indices.slice(24))).toBe(16);
    expect(writeShadows(atlas, []).positions).toHaveLength(0);
  });
});

describe("REQ-002 createShadowCanvas", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("AC-2: takes a page canvas of the asked size, which every renderer reads", () => {
    const canvas = createShadowCanvas(40, 30);
    expect(canvas).toBeInstanceOf(HTMLCanvasElement);
    expect([canvas?.width, canvas?.height]).toEqual([40, 30]);
  });

  it("AC-2: falls back to an OffscreenCanvas outside a page, and to nothing without one", () => {
    class FakeOffscreen {
      constructor(
        public width: number,
        public height: number,
      ) {}
    }
    vi.stubGlobal("document", undefined);
    vi.stubGlobal("OffscreenCanvas", FakeOffscreen);
    expect(createShadowCanvas(40, 30)).toBeInstanceOf(FakeOffscreen);
    vi.stubGlobal("OffscreenCanvas", undefined);
    expect(createShadowCanvas(40, 30)).toBeNull();
  });
});

describe("REQ-002 turnedOutlinePoints", () => {
  it("AC-2: an upright outline keeps its points", () => {
    expect(turnedOutlinePoints(STICKY_STYLES.actor)).toEqual([0, 0, 100, 0, 100, 80, 0, 80]);
  });

  it("AC-2: the hotspot's points turn 45 degrees and stay inside its bounding box", () => {
    const box = boundingBox(STICKY_STYLES.hotspot);
    const points = turnedOutlinePoints(STICKY_STYLES.hotspot);
    for (let index = 0; index < points.length; index += 2) {
      expect(points[index]).toBeGreaterThanOrEqual(-1e-9);
      expect(points[index]).toBeLessThanOrEqual(box.width + 1e-9);
      expect(points[index + 1]).toBeGreaterThanOrEqual(-1e-9);
      expect(points[index + 1]).toBeLessThanOrEqual(box.height + 1e-9);
    }
    // The first corner of the turned square sits at the middle of the top edge.
    expect(points[0]).toBeCloseTo(box.width / 2);
    expect(points[1]).toBeCloseTo(0);
  });
});
