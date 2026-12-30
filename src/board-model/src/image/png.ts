/**
 * A small PNG writer for board images (ADR-0203). The app builds a large PNG from strips with it, so no
 * single canvas holds the whole picture. The server adds the board name and export time to the PNG
 * that its rasteriser writes. Compression comes from the caller: `CompressionStream` in a browser and
 * `zlib` on the server.
 */

const SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

let crcTable: Uint32Array | null = null;

function table(): Uint32Array {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    crcTable[index] = value >>> 0;
  }
  return crcTable;
}

/** The CRC-32 that each PNG chunk ends with. */
export function crc32(bytes: Uint8Array): number {
  const lookup = table();
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (lookup[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** One PNG chunk: its length, its type, its data, and the CRC of the type and data. */
export function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let index = 0; index < 4; index += 1) out[4 + index] = type.charCodeAt(index);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** The text keys a board image records. PNG names `Title`, `Creation Time`, and `Software` itself. */
export type PngText = Record<string, string>;

/** An international text chunk, `iTXt`, which holds UTF-8, so a board name in any script survives. */
export function pngTextChunk(keyword: string, text: string): Uint8Array {
  const encoder = new TextEncoder();
  // Keyword, a null, no compression, no method, an empty language, an empty translated keyword, then the text.
  const head = encoder.encode(keyword.slice(0, 79));
  return pngChunk("iTXt", concat([head, new Uint8Array([0, 0, 0, 0, 0]), encoder.encode(text)]));
}

/** The signature and header of an 8-bit RGBA image. */
export function pngHeader(width: number, height: number): Uint8Array {
  const data = new Uint8Array(13);
  const view = new DataView(data.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  data[8] = 8;
  data[9] = 6;
  return concat([SIGNATURE, pngChunk("IHDR", data)]);
}

/** The image data chunks of compressed scanlines, split so no chunk grows past 1 MiB. */
export function pngData(compressed: Uint8Array): Uint8Array[] {
  const chunks: Uint8Array[] = [];
  const size = 1024 * 1024;
  for (let at = 0; at < compressed.length; at += size) chunks.push(pngChunk("IDAT", compressed.subarray(at, at + size)));
  if (chunks.length === 0) chunks.push(pngChunk("IDAT", compressed));
  return chunks;
}

export function pngEnd(): Uint8Array {
  return pngChunk("IEND", new Uint8Array(0));
}

/** The text chunks of a board image, one per key. */
export function pngTextChunks(text: PngText): Uint8Array[] {
  return Object.entries(text).map(([key, value]) => pngTextChunk(key, value));
}

/** Prefixes each RGBA row with filter type 0, the form the image data compresses from. */
export function filterRows(rgba: Uint8Array, width: number, rows: number): Uint8Array {
  const stride = width * 4;
  const out = new Uint8Array(rows * (stride + 1));
  for (let row = 0; row < rows; row += 1) out.set(rgba.subarray(row * stride, (row + 1) * stride), row * (stride + 1) + 1);
  return out;
}

/** Puts text chunks into a PNG straight after its header, where every reader finds them. */
export function insertPngText(png: Uint8Array, text: PngText): Uint8Array {
  for (let index = 0; index < SIGNATURE.length; index += 1) {
    if (png[index] !== SIGNATURE[index]) throw new Error("not a PNG");
  }
  const headerEnd = SIGNATURE.length + 12 + new DataView(png.buffer, png.byteOffset).getUint32(SIGNATURE.length);
  return concat([png.subarray(0, headerEnd), ...pngTextChunks(text), png.subarray(headerEnd)]);
}

/** Reads the text chunks of a PNG, as a test or a reader of an exported image does. */
export function readPngText(png: Uint8Array): PngText {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const decoder = new TextDecoder();
  const found: PngText = {};
  let at = SIGNATURE.length;
  while (at + 8 <= png.length) {
    const length = view.getUint32(at);
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8));
    if (type === "iTXt") {
      const data = png.subarray(at + 8, at + 8 + length);
      const keyEnd = data.indexOf(0);
      let textStart = keyEnd + 3;
      textStart = data.indexOf(0, textStart) + 1;
      textStart = data.indexOf(0, textStart) + 1;
      found[decoder.decode(data.subarray(0, keyEnd))] = decoder.decode(data.subarray(textStart));
    }
    if (type === "IEND") break;
    at += 12 + length;
  }
  return found;
}

/** The size of a PNG, from its header. */
export function pngSize(png: Uint8Array): { width: number; height: number } {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

/** The text a board image records: its title, its export time, and the program. */
export function boardImageText(title: string, exportedAt: string): PngText {
  return { Title: title, "Creation Time": exportedAt, Software: "Event Storming Canvas" };
}

/** Joins the parts of a PNG built from compressed scanlines. */
export function assemblePng(width: number, height: number, compressed: Uint8Array, text: PngText): Uint8Array {
  return concat([pngHeader(width, height), ...pngTextChunks(text), ...pngData(compressed), pngEnd()]);
}
