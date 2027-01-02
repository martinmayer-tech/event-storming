import { describe, expect, it } from "vitest";
import { UnsupportedImage, checkImage, cleanFileName, contentDisposition, sniffImageType } from "../src/fileTypes";
import { samplePng } from "./imageSamples";

function segment(marker: number, body: Buffer): Buffer {
  const head = Buffer.from([0xff, marker, 0, 0]);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([head, body]);
}

/** A JPEG stream with JFIF, EXIF (orientation 6 and a GPS tag), XMP, a comment, a 640 by 480 frame, and a scan. */
function sampleJpeg(): Uint8Array {
  const exif = Buffer.concat([
    Buffer.from("Exif\0\0", "ascii"),
    Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00]),
    Buffer.from([0x02, 0x00]),
    Buffer.from([0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, 0x06, 0x00, 0x00, 0x00]),
    Buffer.from([0x25, 0x88, 0x04, 0x00, 0x01, 0x00, 0x00, 0x00, 0x99, 0x00, 0x00, 0x00]),
    Buffer.from([0, 0, 0, 0]),
    Buffer.from("GPS 51.5N 0.1W"),
  ]);
  const frame = Buffer.from([8, 0x01, 0xe0, 0x02, 0x80, 1, 1, 0x11, 0]);
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    segment(0xe0, Buffer.from("JFIF\0\x01\x01\0\0\x01\0\x01\0\0", "latin1")),
    segment(0xe1, exif),
    segment(0xe1, Buffer.from("http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>Secret</x:xmpmeta>")),
    segment(0xfe, Buffer.from("taken at home")),
    segment(0xc0, frame),
    segment(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])),
    Buffer.from([0x12, 0x34, 0x56]),
    Buffer.from([0xff, 0xd9]),
  ]);
}

/** A 1 by 1 GIF with a comment block. */
function sampleGif(): Uint8Array {
  return Buffer.concat([
    Buffer.from("GIF89a", "ascii"),
    Buffer.from([1, 0, 1, 0, 0x80, 0, 0]),
    Buffer.from([0, 0, 0, 255, 255, 255]),
    Buffer.from([0x21, 0xfe, 5]),
    Buffer.from("hello"),
    Buffer.from([0]),
    Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0]),
    Buffer.from([2, 2, 0x4c, 0x01, 0]),
    Buffer.from([0x3b]),
  ]);
}

/** A WebP with VP8X flags for EXIF and XMP, an EXIF chunk, and a 3 by 2 VP8L image. */
function sampleWebp(): Uint8Array {
  const vp8x = Buffer.alloc(10);
  vp8x[0] = 0x0c;
  vp8x.writeUIntLE(2, 4, 3);
  vp8x.writeUIntLE(1, 7, 3);
  const vp8l = Buffer.alloc(6);
  vp8l[0] = 0x2f;
  vp8l.writeUInt32LE(2 | (1 << 14), 1);
  const riffChunk = (fourcc: string, data: Buffer) => {
    const head = Buffer.alloc(8);
    head.write(fourcc, 0, "ascii");
    head.writeUInt32LE(data.length, 4);
    return Buffer.concat([head, data, data.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
  };
  const body = Buffer.concat([riffChunk("VP8X", vp8x), riffChunk("EXIF", Buffer.from("Exif secret")), riffChunk("VP8L", vp8l)]);
  const head = Buffer.alloc(12);
  head.write("RIFF", 0, "ascii");
  head.writeUInt32LE(body.length + 4, 4);
  head.write("WEBP", 8, "ascii");
  return Buffer.concat([head, body]);
}

const text = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

describe("0000246 REQ-002 image checks (ADR-0252)", () => {
  it("knows each image type by its magic bytes, and nothing else", () => {
    expect(sniffImageType(samplePng())).toBe("image/png");
    expect(sniffImageType(sampleJpeg())).toBe("image/jpeg");
    expect(sniffImageType(sampleGif())).toBe("image/gif");
    expect(sniffImageType(sampleWebp())).toBe("image/webp");
    expect(sniffImageType(Buffer.from("<html><script>alert(1)</script>"))).toBeNull();
    expect(sniffImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
    expect(() => checkImage(Buffer.from("<html>"))).toThrow(UnsupportedImage);
  });

  it("drops PNG text and time chunks and reads the size", () => {
    const checked = checkImage(samplePng());
    expect(checked).toMatchObject({ type: "image/png", width: 2, height: 1 });
    expect(text(checked.bytes)).not.toContain("Secret");
    expect(text(checked.bytes)).not.toContain("tIME");
    expect(text(checked.bytes)).toContain("IDAT");
  });

  it("drops JPEG EXIF, XMP, and comments, and keeps the orientation alone", () => {
    const checked = checkImage(sampleJpeg());
    expect(checked).toMatchObject({ type: "image/jpeg", width: 640, height: 480 });
    const out = text(checked.bytes);
    expect(out).not.toContain("GPS");
    expect(out).not.toContain("Secret");
    expect(out).not.toContain("taken at home");
    expect(out).toContain("JFIF");
    expect(out).toContain("Exif");
    // The kept EXIF block holds one big-endian orientation entry of 6.
    expect(out).toContain("\x01\x12\x00\x03\x00\x00\x00\x01\x00\x06");
    expect(checked.bytes.slice(-2)).toEqual(new Uint8Array([0xff, 0xd9]));
  });

  it("drops GIF comments and WebP EXIF", () => {
    const gif = checkImage(sampleGif());
    expect(gif).toMatchObject({ type: "image/gif", width: 1, height: 1 });
    expect(text(gif.bytes)).not.toContain("hello");
    const webp = checkImage(sampleWebp());
    expect(webp).toMatchObject({ type: "image/webp", width: 3, height: 2 });
    expect(text(webp.bytes)).not.toContain("secret");
    expect(webp.bytes[20]! & 0x0c).toBe(0);
    expect(Buffer.from(webp.bytes).readUInt32LE(4)).toBe(webp.bytes.length - 8);
  });

  it("refuses a truncated image", () => {
    expect(() => checkImage(samplePng().slice(0, 30))).toThrow(UnsupportedImage);
    expect(() => checkImage(sampleJpeg().slice(0, 40))).toThrow(UnsupportedImage);
  });
});

describe("0000246 REQ-002 file names", () => {
  it("keeps the last path part with no control or direction character", () => {
    expect(cleanFileName("C:\\Users\\a\\report.pdf")).toBe("report.pdf");
    expect(cleanFileName("../../etc/passwd")).toBe("passwd");
    expect(cleanFileName("evil\u202Efdp.exe")).toBe("evilfdp.exe");
    expect(cleanFileName("")).toBe("file");
    expect(contentDisposition("attachment", 'plan "v2" ü.pdf')).toBe(`attachment; filename="plan _v2_ _.pdf"; filename*=UTF-8''plan%20%22v2%22%20%C3%BC.pdf`);
  });
});
