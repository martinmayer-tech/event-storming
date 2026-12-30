/**
 * Board images on the server (ADR-0203). The shared board-model renderer writes the SVG, with text
 * measured from the bundled Inter font. resvg-wasm turns it into PNG with the same font, so the server
 * needs no native module and no system fonts.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { MAX_COORDINATE } from "@event-storming/board-model";
import {
  DEFAULT_IMAGE_INCLUDE,
  IMAGE_SCALES,
  boardImageText,
  insertPngText,
  renderBoardSvg,
  type BoardImageInput,
  type ImageArea,
  type ImageBackground,
  type ImageInclude,
  type ImageMeasures,
  fontMetrics,
  measureWith,
} from "@event-storming/board-model/image";

/** The font reader moved to board-model, so the app's PDF poster measures as the server does (ADR-0208). */
export { fontMetrics, measureWith, type FontMetrics } from "@event-storming/board-model/image";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
import { ApiError, UUID_PATTERN } from "./api";

const require = createRequire(import.meta.url);

/** Each caller renders at most this many images per window, since each costs CPU time (ADR-0203). */
export const IMAGE_RATE_LIMIT = 10;
export const IMAGE_RATE_WINDOW_MS = 60_000;

/** The longest side of a server image, in pixels. A larger picture scales down to fit (ADR-0203). */
export const MAX_SERVER_IMAGE_SIDE = 4096;
/** The smallest largest side a caller may ask for. */
export const MIN_SERVER_IMAGE_SIDE = 64;

type Fonts = { buffers: Uint8Array[]; measures: ImageMeasures };

let fonts: Fonts | null = null;

function fontFile(weight: string): Uint8Array {
  return new Uint8Array(readFileSync(require.resolve(`@expo-google-fonts/inter/${weight}/Inter_${weight}.ttf`)));
}

/** Loads Inter at the weights the board uses, once. */
export function serverFonts(): Fonts {
  if (fonts) return fonts;
  const regular = fontFile("400Regular");
  const medium = fontFile("500Medium");
  const bold = fontFile("700Bold");
  fonts = {
    buffers: [regular, medium, bold],
    measures: { plain: measureWith(fontMetrics(regular)), bold: measureWith(fontMetrics(bold)) },
  };
  return fonts;
}

let ready: Promise<void> | null = null;

/** Starts resvg-wasm once. A failed start clears the promise, so the next call tries again. */
function rasteriser(): Promise<void> {
  ready ??= initWasm(readFileSync(require.resolve("@resvg/resvg-wasm/index_bg.wasm"))).catch((error: unknown) => {
    ready = null;
    throw error;
  });
  return ready;
}

/** The options of one server image, as the image route reads them from its query. */
export type ServerImageRequest = {
  format: "png" | "svg";
  area: ImageArea;
  include: ImageInclude;
  background: ImageBackground;
  scale: number;
  /** The longest side the picture may take, in pixels. A larger picture scales down to fit. */
  maxSide: number;
};

export type ServerImage = { contentType: string; body: Uint8Array | string; width: number; height: number };

/**
 * Renders a board image. The scale shrinks until the longest side fits, so no request makes a picture
 * past the server's cap. Throws ImageAreaError for an area the board does not hold.
 */
export async function renderServerImage(input: BoardImageInput, request: ServerImageRequest, now = new Date()): Promise<ServerImage> {
  const { measures, buffers } = serverFonts();
  // resvg holds no emoji font, so a PNG draws the reactions as vector marks. An SVG keeps the emoji (ADR-0206).
  const reactionGlyphs = request.format === "png" ? ("drawn" as const) : ("emoji" as const);
  const base = { area: request.area, include: request.include, background: request.background, measures, exportedAt: now, reactionGlyphs };
  const probe = renderBoardSvg(input, { ...base, scale: 1 });
  const longest = Math.max(probe.area.width, probe.area.height);
  const scale = Math.min(request.scale, Math.min(request.maxSide, MAX_SERVER_IMAGE_SIDE) / longest);
  const { svg, width, height, scene } = scale === 1 ? probe : renderBoardSvg(input, { ...base, scale });
  if (request.format === "svg") return { contentType: "image/svg+xml; charset=utf-8", body: svg, width, height };
  await rasteriser();
  const resvg = new Resvg(svg, {
    font: { fontBuffers: buffers, defaultFontFamily: "Inter", sansSerifFamily: "Inter" },
    fitTo: { mode: "width", value: width },
  });
  try {
    const rendered = resvg.render();
    const png = rendered.asPng();
    rendered.free();
    return { contentType: "image/png", body: insertPngText(png, boardImageText(scene.title, scene.exportedAt)), width, height };
  } finally {
    resvg.free();
  }
}

/** The parts an `include` list may name. */
const INCLUDE_PARTS = ["lanes", "frames", "connectors", "pivotal", "authors", "reactions", "grid"] as const;
/** The most stickies one `ids` list may name. */
export const MAX_IMAGE_IDS = 500;
const OBJECT_ID_PATTERN = /^[A-Za-z0-9-]{1,64}$/;
const DECIMAL_PATTERN = /^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/;
const SIDE_PATTERN = /^[0-9]{1,5}$/;
/** The widest rectangle an image may show, in canvas pixels, as a board object's largest side. */
const MAX_RECT_SIDE = 100_000;

function invalid(): ApiError {
  return new ApiError(400, "invalid-query");
}

/**
 * Reads the query of `GET /image` (ADR-0203). Every key is optional and may appear once. A bad value, a
 * repeated key, or an area with missing or stray parts gets 400 `invalid-query`.
 */
export function parseImageQuery(url: string): ServerImageRequest {
  const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  const one = (key: string): string | undefined => {
    const values = params.getAll(key);
    if (values.length > 1) throw invalid();
    return values[0];
  };
  const format = one("format") ?? "png";
  if (format !== "png" && format !== "svg") throw invalid();
  const background = one("background") ?? "plain";
  if (background !== "plain" && background !== "transparent") throw invalid();
  const rawScale = one("scale") ?? "1";
  if (!IMAGE_SCALES.map(String).includes(rawScale)) throw invalid();
  const scale = Number(rawScale);
  const rawSide = one("maxSide");
  const maxSide = rawSide === undefined ? MAX_SERVER_IMAGE_SIDE : SIDE_PATTERN.test(rawSide) ? Number(rawSide) : NaN;
  if (!(maxSide >= MIN_SERVER_IMAGE_SIDE && maxSide <= MAX_SERVER_IMAGE_SIDE)) throw invalid();
  const rawInclude = one("include");
  let include: ImageInclude = { ...DEFAULT_IMAGE_INCLUDE };
  if (rawInclude !== undefined) {
    const named = rawInclude === "" ? [] : rawInclude.split(",");
    if (named.some((part) => !(INCLUDE_PARTS as readonly string[]).includes(part))) throw invalid();
    include = Object.fromEntries(INCLUDE_PARTS.map((part) => [part, named.includes(part)])) as ImageInclude;
  }
  const kind = one("area") ?? "board";
  const id = one("id");
  const ids = one("ids");
  const rect = ["x", "y", "width", "height"].map(one);
  const stray = (allowed: { id?: boolean; ids?: boolean; rect?: boolean }) =>
    (!allowed.id && id !== undefined) || (!allowed.ids && ids !== undefined) || (!allowed.rect && rect.some((value) => value !== undefined));
  let area: ImageArea;
  switch (kind) {
    case "board":
      if (stray({})) throw invalid();
      area = { kind: "board" };
      break;
    case "frame":
    case "lane":
      if (stray({ id: true }) || id === undefined || !OBJECT_ID_PATTERN.test(id)) throw invalid();
      area = { kind, id };
      break;
    case "stickies": {
      if (stray({ ids: true }) || ids === undefined) throw invalid();
      const list = ids.split(",");
      if (list.length > MAX_IMAGE_IDS || list.some((entry) => !UUID_PATTERN.test(entry))) throw invalid();
      area = { kind: "stickies", ids: list };
      break;
    }
    case "rect": {
      if (stray({ rect: true }) || rect.some((value) => value === undefined || !DECIMAL_PATTERN.test(value))) throw invalid();
      const [x, y, width, height] = rect.map(Number) as [number, number, number, number];
      const placed = Math.abs(x) <= MAX_COORDINATE && Math.abs(y) <= MAX_COORDINATE;
      if (!placed || !(width > 0 && width <= MAX_RECT_SIDE) || !(height > 0 && height <= MAX_RECT_SIDE)) throw invalid();
      area = { kind: "rect", x, y, width, height };
      break;
    }
    default:
      throw invalid();
  }
  return { format, area, include, background, scale, maxSide };
}
