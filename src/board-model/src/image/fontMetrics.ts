/**
 * Reads the advance widths of a TrueType font, so a caller measures text as the font draws it (ADR-0203).
 * The server measures its images with Inter, and the app measures its PDF poster with the same file
 * (ADR-0208), so both fit sticky text alike.
 */
import type { TextMeasure } from "./stickyText";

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
