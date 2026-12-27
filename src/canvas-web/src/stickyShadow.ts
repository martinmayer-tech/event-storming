import { boundingBox, turnedOutlinePoints, type StickyStyle } from "./stickyStyles";

/** One drop shadow: its offset down and to the right, its blur, and its alpha, in canvas pixels. */
export type ShadowSpec = { x: number; y: number; blur: number; alpha: number };

/** The shadow of a sticky at rest, as the design handoff gives it. */
export const RESTING_SHADOW: ShadowSpec = { x: 5, y: 6, blur: 8, alpha: 0.4 };

/** The deeper shadow of the sticky under drag. */
export const DRAG_SHADOW: ShadowSpec = { x: 10, y: 12, blur: 12, alpha: 0.48 };

/** The shadow colour, `rgb(20, 20, 20)`, before its alpha. */
const SHADOW_RGB = "20, 20, 20";

/**
 * Where a shadow image sits and how large it is, in the sticky's own pixels.
 * The image holds the blurred outline with room for the blur on every side.
 */
export type ShadowLayout = { x: number; y: number; width: number; height: number; pad: number };

/**
 * Lays out the shadow image of a style. A CSS blur of N px is a Gaussian of N / 2 px, which
 * fades out within three of those, so a pad of 1.5 times the blur holds the whole shadow.
 */
export function shadowLayout(style: StickyStyle, shadow: ShadowSpec): ShadowLayout {
  const box = boundingBox(style);
  const pad = Math.ceil(shadow.blur * 1.5);
  return {
    x: shadow.x - pad,
    y: shadow.y - pad,
    width: Math.ceil(box.width) + pad * 2,
    height: Math.ceil(box.height) + pad * 2,
    pad,
  };
}

/** A 2D canvas the shadow draws on. `OffscreenCanvas` and `HTMLCanvasElement` both fit. */
export type ShadowCanvas = {
  width: number;
  height: number;
  getContext(type: "2d"): ShadowContext | null;
};

/** The parts of the 2D context that the shadow uses. */
export type ShadowContext = {
  fillStyle: string | CanvasGradient | CanvasPattern;
  globalCompositeOperation: GlobalCompositeOperation;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  beginPath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  closePath(): void;
  fill(): void;
};

/**
 * Draws the blurred outline of a style once onto a new canvas. The scene turns it into one texture
 * per kind and state, which every sticky of that kind shares (ADR-0184).
 * Returns null where the browser offers no 2D canvas, and the stickies then draw without a shadow.
 */
export function drawShadow(
  style: StickyStyle,
  shadow: ShadowSpec,
  createCanvas: (width: number, height: number) => ShadowCanvas | null,
): ShadowCanvas | null {
  const layout = shadowLayout(style, shadow);
  const canvas = createCanvas(layout.width, layout.height);
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return null;
  paintShadow(context, style, shadow, 0, 0);
  return canvas;
}

/** Paints the shadow image of a style with its top left corner at a point of the context. */
function paintShadow(context: ShadowContext, style: StickyStyle, shadow: ShadowSpec, left: number, top: number): void {
  const layout = shadowLayout(style, shadow);
  const points = turnedOutlinePoints(style);
  // The outline draws at the sticky's own place, so its shadow lands at the pad.
  const traceOutline = () => {
    context.beginPath();
    for (let index = 0; index < points.length; index += 2) {
      const x = left + (points[index] ?? 0) + layout.pad - shadow.x;
      const y = top + (points[index + 1] ?? 0) + layout.pad - shadow.y;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
  };
  context.globalCompositeOperation = "source-over";
  context.fillStyle = "#000";
  context.shadowColor = `rgba(${SHADOW_RGB}, ${shadow.alpha})`;
  // A canvas shadow blur of N px matches a CSS blur of N px: both are a Gaussian of N / 2 px.
  context.shadowBlur = shadow.blur;
  context.shadowOffsetX = shadow.x;
  context.shadowOffsetY = shadow.y;
  traceOutline();
  context.fill();
  // The sticky covers its own outline, so the outline leaves the image and only the shadow stays.
  // WebKit draws no shadow for a shape outside the canvas, so the outline cannot sit off the image.
  context.shadowColor = "rgba(0, 0, 0, 0)";
  context.globalCompositeOperation = "destination-out";
  traceOutline();
  context.fill();
}

/**
 * Makes a canvas for the shadow atlas. A page canvas comes first, as every renderer reads it.
 * The WebKit build in CI drew no shadow from an `OffscreenCanvas`. Outside a page an
 * `OffscreenCanvas` stands in. Gives null where neither exists, and the stickies then draw with no shadow.
 */
export function createShadowCanvas(width: number, height: number): ShadowCanvas | null {
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas as unknown as ShadowCanvas;
  }
  if (typeof OffscreenCanvas === "undefined") return null;
  return new OffscreenCanvas(width, height) as unknown as ShadowCanvas;
}

/** A rectangle in the shadow image's pixels. */
export type ShadowRect = { x: number; y: number; width: number; height: number };

/** Whether a point lies inside a convex outline, given as flat x, y pairs. */
function insideConvex(points: readonly number[], x: number, y: number): boolean {
  let sign = 0;
  const count = points.length / 2;
  for (let index = 0; index < count; index += 1) {
    const ax = points[index * 2] ?? 0;
    const ay = points[index * 2 + 1] ?? 0;
    const bx = points[((index + 1) % count) * 2] ?? 0;
    const by = points[((index + 1) % count) * 2 + 1] ?? 0;
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(cross) < 1e-9) continue;
    const side = Math.sign(cross);
    if (sign === 0) sign = side;
    else if (side !== sign) return false;
  }
  return true;
}

/**
 * The part of a shadow image that the sticky always covers, in the image's pixels.
 * It is the sticky's box, shrunk towards the centre until its corners sit inside the outline.
 * The cut left that part empty, so the shadow mesh skips it and fills fewer pixels (ADR-0184).
 */
export function shadowHole(style: StickyStyle, shadow: ShadowSpec): ShadowRect {
  const layout = shadowLayout(style, shadow);
  const box = boundingBox(style);
  const points = turnedOutlinePoints(style);
  const fits = (inset: number) => {
    const x0 = inset * box.width;
    const y0 = inset * box.height;
    const x1 = box.width - x0;
    const y1 = box.height - y0;
    return [x0, x1].every((x) => [y0, y1].every((y) => insideConvex(points, x, y)));
  };
  let low = 0;
  let high = 0.5;
  if (!fits(0)) {
    for (let step = 0; step < 20; step += 1) {
      const middle = (low + high) / 2;
      if (fits(middle)) high = middle;
      else low = middle;
    }
  } else {
    high = 0;
  }
  // One pixel of margin keeps the soft edge of the cut inside the drawn part.
  const insetX = Math.ceil(high * box.width) + 1;
  const insetY = Math.ceil(high * box.height) + 1;
  const left = layout.pad - shadow.x;
  const top = layout.pad - shadow.y;
  return {
    x: left + insetX,
    y: top + insetY,
    width: Math.max(0, Math.floor(box.width) - insetX * 2),
    height: Math.max(0, Math.floor(box.height) - insetY * 2),
  };
}

/** The positions, texture coordinates, and triangle indices of one shadow mesh. */
export type ShadowMesh = { positions: Float32Array; uvs: Float32Array; indices: Uint32Array };

/**
 * Builds the shadow mesh of a style: the image as four bands around the hole.
 * Each band is two triangles, so a shadow costs 16 points in the sprite batch.
 */
export function shadowMesh(style: StickyStyle, shadow: ShadowSpec): ShadowMesh {
  const { width, height } = shadowLayout(style, shadow);
  const hole = shadowHole(style, shadow);
  const right = hole.x + hole.width;
  const bottom = hole.y + hole.height;
  const bands: ShadowRect[] = [
    { x: 0, y: 0, width, height: hole.y },
    { x: 0, y: bottom, width, height: height - bottom },
    { x: 0, y: hole.y, width: hole.x, height: hole.height },
    { x: right, y: hole.y, width: width - right, height: hole.height },
  ];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const band of bands) {
    const first = positions.length / 2;
    const x1 = band.x + band.width;
    const y1 = band.y + band.height;
    for (const [x, y] of [
      [band.x, band.y],
      [x1, band.y],
      [x1, y1],
      [band.x, y1],
    ] as const) {
      positions.push(x, y);
      uvs.push(x / width, y / height);
    }
    indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  return {
    positions: new Float32Array(positions),
    uvs: new Float32Array(uvs),
    indices: new Uint32Array(indices),
  };
}

/** Where one shadow image sits in the atlas, with its layout and its mesh. */
export type ShadowSlot = { left: number; top: number; layout: ShadowLayout; mesh: ShadowMesh };

/** One image that holds the shadow of every kind in both states, and where each one sits. */
export type ShadowAtlas = { canvas: ShadowCanvas; width: number; height: number; slots: Map<string, ShadowSlot> };

/** The empty rows between two images, so a smoothed read of one never takes from the next. */
const ATLAS_GAP = 2;

/** The atlas key of a style in one state. */
export function shadowKey(style: StickyStyle, lifted: boolean): string {
  return `${style.name}:${lifted ? "drag" : "rest"}`;
}

/**
 * Paints every style's resting and drag shadow into one atlas, one below the other.
 * One texture then serves every shadow on the board, so they draw as one mesh (ADR-0184).
 * Gives null where the browser offers no 2D canvas.
 */
export function buildShadowAtlas(
  styles: readonly StickyStyle[],
  createCanvas: (width: number, height: number) => ShadowCanvas | null,
): ShadowAtlas | null {
  const slots = new Map<string, ShadowSlot>();
  let width = 0;
  let height = 0;
  for (const style of styles) {
    for (const lifted of [false, true]) {
      const spec = lifted ? DRAG_SHADOW : RESTING_SHADOW;
      const layout = shadowLayout(style, spec);
      slots.set(shadowKey(style, lifted), { left: 0, top: height, layout, mesh: shadowMesh(style, spec) });
      width = Math.max(width, layout.width);
      height += layout.height + ATLAS_GAP;
    }
  }
  const canvas = createCanvas(width, height);
  const context = canvas?.getContext("2d");
  if (!canvas || !context) return null;
  for (const style of styles) {
    for (const lifted of [false, true]) {
      const slot = slots.get(shadowKey(style, lifted));
      if (slot) paintShadow(context, style, lifted ? DRAG_SHADOW : RESTING_SHADOW, slot.left, slot.top);
    }
  }
  return { canvas, width, height, slots };
}

/** One shadow to draw: its atlas key and the position of its sticky. */
export type PlacedShadow = { key: string; x: number; y: number };

/**
 * Writes the mesh of every shadow on show into one set of arrays, mapped into the atlas.
 * The scene hands it to one mesh, so a pan or a cull never adds an object to draw.
 */
export function writeShadows(atlas: ShadowAtlas, placed: readonly PlacedShadow[]): ShadowMesh {
  let points = 0;
  let corners = 0;
  for (const { key } of placed) {
    const slot = atlas.slots.get(key);
    if (!slot) continue;
    points += slot.mesh.positions.length;
    corners += slot.mesh.indices.length;
  }
  const positions = new Float32Array(points);
  const uvs = new Float32Array(points);
  const indices = new Uint32Array(corners);
  let point = 0;
  let corner = 0;
  for (const { key, x, y } of placed) {
    const slot = atlas.slots.get(key);
    if (!slot) continue;
    const { mesh, layout, left, top } = slot;
    const first = point / 2;
    for (let index = 0; index < mesh.positions.length; index += 2) {
      const px = mesh.positions[index] ?? 0;
      const py = mesh.positions[index + 1] ?? 0;
      positions[point] = x + layout.x + px;
      positions[point + 1] = y + layout.y + py;
      uvs[point] = (left + px) / atlas.width;
      uvs[point + 1] = (top + py) / atlas.height;
      point += 2;
    }
    for (const index of mesh.indices) {
      indices[corner] = first + index;
      corner += 1;
    }
  }
  return { positions, uvs, indices };
}
