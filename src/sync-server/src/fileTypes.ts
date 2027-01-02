/**
 * The real-type checks and metadata stripping of board files (ADR-0252). Each image format is known by
 * its magic bytes, and a pure walker over its chunks keeps what draws the picture and drops the rest.
 * No native library runs, so a crafted file meets only bounds-checked reads.
 */

export type ImageType = "image/png" | "image/jpeg" | "image/gif" | "image/webp";

export type CheckedImage = { type: ImageType; width: number; height: number; bytes: Uint8Array };

/** The widest and tallest image the server stores. */
export const MAX_IMAGE_SIDE = 16_384;

/** A file that claims to be an image but is not one the server reads. */
export class UnsupportedImage extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "UnsupportedImage";
  }
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function startsWith(bytes: Uint8Array, prefix: readonly number[], at = 0): boolean {
  if (bytes.length < at + prefix.length) return false;
  return prefix.every((value, index) => bytes[at + index] === value);
}

function ascii(bytes: Uint8Array, at: number, length: number): string {
  let out = "";
  for (let index = at; index < at + length && index < bytes.length; index++) out += String.fromCharCode(bytes[index]!);
  return out;
}

/** The image type of the bytes by their magic number, or null. */
export function sniffImageType(bytes: Uint8Array): ImageType | null {
  if (startsWith(bytes, PNG_SIGNATURE)) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (ascii(bytes, 0, 6) === "GIF87a" || ascii(bytes, 0, 6) === "GIF89a") return "image/gif";
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "image/webp";
  return null;
}

function need(bytes: Uint8Array, end: number): void {
  if (end > bytes.length) throw new UnsupportedImage("the image ends early");
}

const u16be = (bytes: Uint8Array, at: number) => (bytes[at]! << 8) | bytes[at + 1]!;
const u32be = (bytes: Uint8Array, at: number) => ((bytes[at]! << 24) >>> 0) + (bytes[at + 1]! << 16) + (bytes[at + 2]! << 8) + bytes[at + 3]!;
const u16le = (bytes: Uint8Array, at: number) => bytes[at]! | (bytes[at + 1]! << 8);
const u24le = (bytes: Uint8Array, at: number) => bytes[at]! | (bytes[at + 1]! << 8) | (bytes[at + 2]! << 16);
const u32le = (bytes: Uint8Array, at: number) => (bytes[at]! | (bytes[at + 1]! << 8) | (bytes[at + 2]! << 16) | (bytes[at + 3]! << 24)) >>> 0;

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

// PNG keeps its critical chunks, colour data, and animation. Text, time, EXIF, and unknown chunks go.
const PNG_KEEP = new Set(["IHDR", "PLTE", "IDAT", "IEND", "tRNS", "gAMA", "cHRM", "sRGB", "iCCP", "sBIT", "bKGD", "pHYs", "acTL", "fcTL", "fdAT"]);

function stripPng(bytes: Uint8Array): CheckedImage {
  const parts: Uint8Array[] = [bytes.subarray(0, 8)];
  let at = 8;
  let width = 0;
  let height = 0;
  let ended = false;
  while (at < bytes.length && !ended) {
    need(bytes, at + 12);
    const length = u32be(bytes, at);
    const type = ascii(bytes, at + 4, 4);
    const end = at + 12 + length;
    need(bytes, end);
    if (at === 8) {
      if (type !== "IHDR" || length !== 13) throw new UnsupportedImage("the PNG has no header");
      width = u32be(bytes, at + 8);
      height = u32be(bytes, at + 12);
    }
    if (PNG_KEEP.has(type)) parts.push(bytes.subarray(at, end));
    if (type === "IEND") ended = true;
    at = end;
  }
  if (!ended) throw new UnsupportedImage("the PNG has no end");
  return { type: "image/png", width, height, bytes: concat(parts) };
}

/** The EXIF orientation of a JPEG APP1 segment body, or 1. */
function exifOrientation(body: Uint8Array): number {
  if (ascii(body, 0, 6) !== "Exif\0\0" || body.length < 14) return 1;
  const tiff = body.subarray(6);
  const little = ascii(tiff, 0, 2) === "II";
  if (!little && ascii(tiff, 0, 2) !== "MM") return 1;
  const r16 = (at: number) => (little ? u16le(tiff, at) : u16be(tiff, at));
  const r32 = (at: number) => (little ? u32le(tiff, at) : u32be(tiff, at));
  const ifd = r32(4);
  if (ifd + 2 > tiff.length) return 1;
  const count = r16(ifd);
  for (let index = 0; index < count; index++) {
    const entry = ifd + 2 + index * 12;
    if (entry + 12 > tiff.length) return 1;
    if (r16(entry) === 0x0112 && r16(entry + 2) === 3) {
      const value = r16(entry + 8);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
}

/** A minimal APP1 segment that holds the orientation alone. */
function orientationSegment(orientation: number): Uint8Array {
  const body = [
    ...[0x45, 0x78, 0x69, 0x66, 0, 0], // Exif\0\0
    ...[0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8], // big-endian TIFF, IFD at 8
    ...[0, 1], // one entry
    ...[0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0], // orientation, SHORT, count 1
    ...[0, 0, 0, 0], // no next IFD
  ];
  const length = body.length + 2;
  return new Uint8Array([0xff, 0xe1, length >> 8, length & 0xff, ...body]);
}

function stripJpeg(bytes: Uint8Array): CheckedImage {
  const kept: Uint8Array[] = [];
  let at = 2;
  let width = 0;
  let height = 0;
  let orientation = 1;
  let jfifAt = -1;
  let rest: Uint8Array | null = null;
  while (at < bytes.length) {
    need(bytes, at + 2);
    if (bytes[at] !== 0xff) throw new UnsupportedImage("the JPEG has a broken segment");
    const marker = bytes[at + 1]!;
    if (marker === 0xff) {
      at++;
      continue;
    }
    if (marker === 0xd9) {
      rest = bytes.subarray(at);
      break;
    }
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      kept.push(bytes.subarray(at, at + 2));
      at += 2;
      continue;
    }
    need(bytes, at + 4);
    const length = u16be(bytes, at + 2);
    if (length < 2) throw new UnsupportedImage("the JPEG has a broken segment");
    const end = at + 2 + length;
    need(bytes, end);
    const body = bytes.subarray(at + 4, end);
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) {
      if (body.length < 5) throw new UnsupportedImage("the JPEG frame is short");
      height = u16be(body, 1);
      width = u16be(body, 3);
    }
    if (marker === 0xda) {
      // The scan runs to the end of the file, so the rest goes as it stands.
      rest = bytes.subarray(at);
      break;
    }
    let keep = true;
    if (marker === 0xe1) {
      orientation = Math.max(orientation, exifOrientation(body));
      keep = false;
    } else if (marker === 0xe0) {
      keep = ascii(body, 0, 5) === "JFIF\0";
      if (keep && jfifAt === -1) jfifAt = kept.length;
    } else if (marker === 0xe2) keep = ascii(body, 0, 12) === "ICC_PROFILE\0";
    else if (marker === 0xee) keep = ascii(body, 0, 5) === "Adobe";
    else if ((marker >= 0xe3 && marker <= 0xef) || marker === 0xfe) keep = false;
    if (keep) kept.push(bytes.subarray(at, end));
    at = end;
  }
  if (!rest || width === 0 || height === 0) throw new UnsupportedImage("the JPEG has no frame or scan");
  if (orientation !== 1) kept.splice(jfifAt + 1, 0, orientationSegment(orientation));
  return { type: "image/jpeg", width, height, bytes: concat([bytes.subarray(0, 2), ...kept, rest]) };
}

/** Skips GIF sub-blocks from `at` and returns the offset after the zero block. */
function skipSubBlocks(bytes: Uint8Array, at: number): number {
  let index = at;
  for (;;) {
    need(bytes, index + 1);
    const size = bytes[index]!;
    index += 1 + size;
    if (size === 0) return index;
  }
}

function stripGif(bytes: Uint8Array): CheckedImage {
  need(bytes, 13);
  const width = u16le(bytes, 6);
  const height = u16le(bytes, 8);
  const packed = bytes[10]!;
  let at = 13 + (packed & 0x80 ? 3 * (1 << ((packed & 0x07) + 1)) : 0);
  need(bytes, at);
  const parts: Uint8Array[] = [bytes.subarray(0, at)];
  for (;;) {
    need(bytes, at + 1);
    const introducer = bytes[at]!;
    if (introducer === 0x3b) {
      parts.push(bytes.subarray(at, at + 1));
      break;
    }
    if (introducer === 0x2c) {
      need(bytes, at + 10);
      const local = bytes[at + 9]!;
      let index = at + 10 + (local & 0x80 ? 3 * (1 << ((local & 0x07) + 1)) : 0);
      need(bytes, index + 1);
      index = skipSubBlocks(bytes, index + 1);
      parts.push(bytes.subarray(at, index));
      at = index;
      continue;
    }
    if (introducer !== 0x21) throw new UnsupportedImage("the GIF has a broken block");
    need(bytes, at + 2);
    const label = bytes[at + 1]!;
    const end = skipSubBlocks(bytes, at + 2);
    // Graphic control and the loop block stay. Comments, plain text, and other app blocks go.
    const appId = label === 0xff ? ascii(bytes, at + 3, 11) : "";
    if (label === 0xf9 || appId === "NETSCAPE2.0" || appId === "ANIMEXTS1.0") parts.push(bytes.subarray(at, end));
    at = end;
  }
  return { type: "image/gif", width, height, bytes: concat(parts) };
}

function stripWebp(bytes: Uint8Array): CheckedImage {
  need(bytes, 12);
  const declared = u32le(bytes, 4) + 8;
  const limit = Math.min(bytes.length, declared);
  const parts: Uint8Array[] = [];
  let at = 12;
  let width = 0;
  let height = 0;
  while (at + 8 <= limit) {
    const fourcc = ascii(bytes, at, 4);
    const size = u32le(bytes, at + 4);
    const end = at + 8 + size + (size % 2);
    need(bytes, Math.min(end, at + 8 + size));
    const data = bytes.subarray(at + 8, at + 8 + size);
    if (fourcc === "VP8X" && size >= 10) {
      width = u24le(data, 4) + 1;
      height = u24le(data, 7) + 1;
      const chunk = bytes.slice(at, Math.min(end, bytes.length));
      // The EXIF and XMP flags go with their chunks.
      chunk[8] = chunk[8]! & ~0x0c;
      parts.push(chunk);
    } else if (fourcc === "VP8 " && size >= 10) {
      if (width === 0) {
        width = u16le(data, 6) & 0x3fff;
        height = u16le(data, 8) & 0x3fff;
      }
      parts.push(bytes.subarray(at, Math.min(end, bytes.length)));
    } else if (fourcc === "VP8L" && size >= 5) {
      if (width === 0) {
        const bits = u32le(data, 1);
        width = (bits & 0x3fff) + 1;
        height = ((bits >>> 14) & 0x3fff) + 1;
      }
      parts.push(bytes.subarray(at, Math.min(end, bytes.length)));
    } else if (fourcc !== "EXIF" && fourcc !== "XMP ") {
      parts.push(bytes.subarray(at, Math.min(end, bytes.length)));
    }
    at = end;
  }
  const body = concat(parts);
  const header = new Uint8Array(12);
  header.set(bytes.subarray(0, 12));
  const riff = body.length + 4;
  header[4] = riff & 0xff;
  header[5] = (riff >>> 8) & 0xff;
  header[6] = (riff >>> 16) & 0xff;
  header[7] = (riff >>> 24) & 0xff;
  return { type: "image/webp", width, height, bytes: concat([header, body]) };
}

/**
 * Checks that the bytes are a PNG, JPEG, GIF, or WebP, reads its size, and returns it with its
 * metadata gone. Throws an UnsupportedImage for any other file or a broken image.
 */
export function checkImage(bytes: Uint8Array): CheckedImage {
  const type = sniffImageType(bytes);
  if (type === null) throw new UnsupportedImage("the file is not a PNG, JPEG, GIF, or WebP image");
  const checked =
    type === "image/png" ? stripPng(bytes) : type === "image/jpeg" ? stripJpeg(bytes) : type === "image/gif" ? stripGif(bytes) : stripWebp(bytes);
  if (checked.width < 1 || checked.height < 1 || checked.width > MAX_IMAGE_SIDE || checked.height > MAX_IMAGE_SIDE) {
    throw new UnsupportedImage(`the image is not 1 to ${MAX_IMAGE_SIDE} pixels on a side`);
  }
  return checked;
}

// eslint-disable-next-line no-control-regex
const NAME_DROP = /[\u0000-\u001f\u007f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/** A file name as the board keeps it: the last path part, with control and direction characters gone, at most 200 code points. */
export function cleanFileName(raw: string): string {
  const last = raw.split(/[\\/]/).pop() ?? "";
  const clean = [...last.replace(NAME_DROP, "").trim()].slice(0, 200).join("").trim();
  return clean === "" || clean === "." || clean === ".." ? "file" : clean;
}

/** A `Content-Disposition` value with an ASCII fallback and the UTF-8 name (RFC 6266). */
export function contentDisposition(kind: "inline" | "attachment", name: string): string {
  const fallback = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `${kind}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}
