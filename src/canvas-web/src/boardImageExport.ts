/**
 * The app's board image export (ADR-0203). The shared board-model renderer writes the SVG. A PNG renders
 * in strips: each strip is its own small SVG drawn on a 2D canvas, so no canvas holds the whole picture
 * and the page answers input between strips. The strips stream into one PNG through `CompressionStream`.
 */
import {
  assemblePng,
  boardImageText,
  boardSvgDocument,
  buildBoardScene,
  filterRows,
  imageSize,
  type BoardImageInput,
  type BoardImageOptions,
  type BoardScene,
  type ImageMeasures,
} from "@event-storming/board-model/image";
import { createTextMeasure } from "./stickyText";

/** The longest side of an app image, in pixels, past which the browser's canvas and memory give out. */
export const MAX_EXPORT_SIDE = 16_384;
/** The most pixels an app image may hold: 64 megapixels, about 256 MB of colour before compression. */
export const MAX_EXPORT_PIXELS = 64_000_000;
/** The pixels one strip draws at a time, so each canvas stays small. */
export const STRIP_PIXELS = 4_000_000;

export type ExportFormat = "png" | "svg";

/** The sticky text font the scene draws with. The export measures with the same, so its text fits alike. */
const SCENE_FONT = "system-ui, sans-serif";

let measures: ImageMeasures | null = null;

/** The text measures of the scene, made once. */
export function sceneMeasures(): ImageMeasures {
  measures ??= { plain: createTextMeasure(SCENE_FONT, "400"), bold: createTextMeasure(SCENE_FONT, "700") };
  return measures;
}

const numbers = new Intl.NumberFormat("en-GB");

/** The message for a picture past the caps, or null when it fits. */
export function sizeProblem(width: number, height: number): string | null {
  if (Math.max(width, height) <= MAX_EXPORT_SIDE && width * height <= MAX_EXPORT_PIXELS) return null;
  return (
    `This image would be ${numbers.format(width)} × ${numbers.format(height)} pixels. ` +
    `The limit is ${numbers.format(MAX_EXPORT_SIDE)} pixels a side and 64 megapixels. Choose a smaller scale or area.`
  );
}

/** A file name from the board name: letters, digits, and dashes, with the format's extension. */
export function imageFileName(name: string | undefined, format: ExportFormat): string {
  const base = (name ?? "")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .toLowerCase();
  return `${base || "board"}.${format}`;
}

/** Draws one SVG on a fresh 2D canvas and reads its pixels. A test passes its own. */
export type Rasterise = (svg: string, width: number, height: number) => Promise<Uint8ClampedArray>;

/** Draws an SVG through an image element, as a data URL that the page's `img-src` allows. */
export const rasteriseInBrowser: Rasterise = async (svg, width, height) => {
  const image = new Image(width, height);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no 2D canvas");
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  canvas.width = 0;
  return pixels;
};

/** Gives the page a turn between strips, so a large export never stops it answering. */
const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Builds the PNG of a built picture in strips. Each strip draws its own part of the area and joins the
 * compressed stream, and `onProgress` hears the share done.
 */
export async function pngFromScene(
  scene: BoardScene,
  scale: number,
  rasterise: Rasterise = rasteriseInBrowser,
  onProgress?: (done: number) => void,
): Promise<Blob> {
  if (typeof CompressionStream === "undefined") throw new Error("This browser cannot write PNG files. Export SVG instead.");
  const { width, height } = imageSize(scene.area, scale);
  const rowsPerStrip = Math.max(1, Math.floor(STRIP_PIXELS / width));
  const stream = new CompressionStream("deflate");
  const writer = stream.writable.getWriter();
  const compressed = new Response(stream.readable).arrayBuffer();
  for (let top = 0; top < height; top += rowsPerStrip) {
    const rows = Math.min(rowsPerStrip, height - top);
    const view = { x: scene.area.x, y: scene.area.y + top / scale, width: width / scale, height: rows / scale };
    const pixels = await rasterise(boardSvgDocument(scene, { width, height: rows }, view), width, rows);
    const filtered = filterRows(new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength), width, rows);
    await writer.write(filtered as Uint8Array<ArrayBuffer>);
    onProgress?.(Math.min(1, (top + rows) / height));
    await nextTurn();
  }
  await writer.close();
  const png = assemblePng(width, height, new Uint8Array(await compressed), boardImageText(scene.title, scene.exportedAt));
  return new Blob([png.buffer as ArrayBuffer], { type: "image/png" });
}

/** The picture an export makes: its file, its size, and its name. */
export type ExportedImage = { blob: Blob; width: number; height: number; fileName: string };

/** Signals a picture past the caps. Its message tells the person what to change. */
export class ImageTooLargeError extends Error {}

/** Exports a board area as PNG or SVG. Throws ImageTooLargeError past the caps, and ImageAreaError for a lost area. */
export async function exportBoardImage(
  input: BoardImageInput,
  options: Omit<BoardImageOptions, "measures"> & { format: ExportFormat; scale: number },
  rasterise?: Rasterise,
  onProgress?: (done: number) => void,
): Promise<ExportedImage> {
  const scene = buildBoardScene(input, { ...options, measures: sceneMeasures() });
  const { width, height } = imageSize(scene.area, options.scale);
  const problem = sizeProblem(width, height);
  if (problem) throw new ImageTooLargeError(problem);
  const fileName = imageFileName(input.name, options.format);
  if (options.format === "svg") {
    const svg = boardSvgDocument(scene, { width, height });
    return { blob: new Blob([svg], { type: "image/svg+xml" }), width, height, fileName };
  }
  return { blob: await pngFromScene(scene, options.scale, rasterise, onProgress), width, height, fileName };
}
