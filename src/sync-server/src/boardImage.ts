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
  type TextMeasure,
} from "@event-storming/board-model/image";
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

/** The advance widths of one font, read from its tables, and the size of its em square. */
export type FontMetrics = { unitsPerEm: number; advance: (codePoint: number) => number };

function tables(font: Uint8Array): Map<string, { offset: number; length: number }> {
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const count = view.getUint16(4);
  const found = new Map<string, { offset: number; length: number }>();
  for (let index = 0; index < count; index += 1) {
    const at = 12 + index * 16;
    const tag = String.fromCharCode(font[at]!, font[at + 1]!, font[at + 2]!, font[at + 3]!);
    found.set(tag, { offset: view.getUint32(at + 8), length: view.getUint32(at + 12) });
  }
  return found;
}

/** Builds the character-to-glyph lookup from a format 12 or format 4 `cmap` subtable. */
function glyphLookup(view: DataView, cmap: number): (codePoint: number) => number {
  const count = view.getUint16(cmap + 2);
  let format4 = -1;
  for (let index = 0; index < count; index += 1) {
    const platform = view.getUint16(cmap + 4 + index * 8);
    const encoding = view.getUint16(cmap + 6 + index * 8);
    const offset = cmap + view.getUint32(cmap + 8 + index * 8);
    const format = view.getUint16(offset);
    if (platform === 3 && encoding === 10 && format === 12) {
      const groups = view.getUint32(offset + 12);
      return (codePoint) => {
        for (let group = 0; group < groups; group += 1) {
          const at = offset + 16 + group * 12;
          const start = view.getUint32(at);
          if (codePoint < start) return 0;
          if (codePoint <= view.getUint32(at + 4)) return view.getUint32(at + 8) + codePoint - start;
        }
        return 0;
      };
    }
    if (platform === 3 && encoding === 1 && format === 4) format4 = offset;
  }
  if (format4 < 0) return () => 0;
  const segments = view.getUint16(format4 + 6) / 2;
  const ends = format4 + 14;
  const starts = ends + segments * 2 + 2;
  const deltas = starts + segments * 2;
  const ranges = deltas + segments * 2;
  return (codePoint) => {
    if (codePoint > 0xffff) return 0;
    for (let segment = 0; segment < segments; segment += 1) {
      if (codePoint > view.getUint16(ends + segment * 2)) continue;
      const start = view.getUint16(starts + segment * 2);
      if (codePoint < start) return 0;
      const delta = view.getInt16(deltas + segment * 2);
      const rangeAt = ranges + segment * 2;
      const range = view.getUint16(rangeAt);
      if (range === 0) return (codePoint + delta) & 0xffff;
      const glyph = view.getUint16(rangeAt + range + (codePoint - start) * 2);
      return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
    }
    return 0;
  };
}

/** Reads the advance width of each character from a TrueType font: `head`, `hhea`, `hmtx`, and `cmap`. */
export function fontMetrics(font: Uint8Array): FontMetrics {
  const view = new DataView(font.buffer, font.byteOffset, font.byteLength);
  const found = tables(font);
  const head = found.get("head");
  const hhea = found.get("hhea");
  const hmtx = found.get("hmtx");
  const cmap = found.get("cmap");
  if (!head || !hhea || !hmtx || !cmap) throw new Error("font lacks a metrics table");
  const unitsPerEm = view.getUint16(head.offset + 18);
  const metrics = view.getUint16(hhea.offset + 34);
  const glyphOf = glyphLookup(view, cmap.offset);
  const cache = new Map<number, number>();
  return {
    unitsPerEm,
    advance(codePoint) {
      let width = cache.get(codePoint);
      if (width === undefined) {
        const glyph = glyphOf(codePoint);
        // Glyphs past the last full metric share its advance width.
        width = view.getUint16(hmtx.offset + Math.min(glyph, metrics - 1) * 4);
        cache.set(codePoint, width);
      }
      return width;
    },
  };
}

/** Measures a line of text at a font size from the font's advance widths. Kerning only narrows a line. */
export function measureWith(metrics: FontMetrics): TextMeasure {
  return (text, fontSize) => {
    let units = 0;
    for (const character of text) units += metrics.advance(character.codePointAt(0) ?? 0);
    return (units * fontSize) / metrics.unitsPerEm;
  };
}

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
