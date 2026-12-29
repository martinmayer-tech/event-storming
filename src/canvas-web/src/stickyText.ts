/**
 * Fits a sticky's text inside its shape (ADR-0199). The rule: wrap at word ends and break any word
 * wider than the room. If the lines are taller than the room, shrink the font one pixel at a time down
 * to a minimum. If the text still does not fit, keep the lines that fit and end the last with an
 * ellipsis. The sticky's data keeps the full text. Only the drawing fits it.
 */

/** Measures the width of one line of text at a font size, in canvas pixels. */
export type TextMeasure = (text: string, fontSize: number) => number;

/** The smallest font size of sticky text. A bare label stops at its own, larger minimum. */
export const MIN_FONT_SIZE = 10;
export const MIN_LABEL_FONT_SIZE = 14;
/** The line height as a share of the font size. The scene sets it on the text style, so both agree. */
export const LINE_HEIGHT_RATIO = 1.2;
export const ELLIPSIS = "\u2026";

export function lineHeightOf(fontSize: number): number {
  return Math.round(fontSize * LINE_HEIGHT_RATIO * 100) / 100;
}

/** A width estimate for where no canvas measures text, such as jsdom. It errs wide for system-ui. */
export const approximateMeasure: TextMeasure = (text, fontSize) => text.length * fontSize * 0.6;

/** Measures with a 2D canvas when the browser offers one, else with the estimate. */
export function createTextMeasure(fontFamily: string, fontWeight: string): TextMeasure {
  const context = typeof OffscreenCanvas === "undefined" ? null : new OffscreenCanvas(1, 1).getContext("2d");
  if (!context) return approximateMeasure;
  return (text, fontSize) => {
    context.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    return context.measureText(text).width;
  };
}

/** Breaks a word wider than the room into pieces that fit, character by character. */
function breakWord(word: string, width: number, fontSize: number, measure: TextMeasure): string[] {
  const pieces: string[] = [];
  let piece = "";
  for (const character of word) {
    if (piece !== "" && measure(piece + character, fontSize) > width) {
      pieces.push(piece);
      piece = character;
    } else {
      piece += character;
    }
  }
  if (piece !== "") pieces.push(piece);
  return pieces;
}

/** Wraps the text into lines no wider than the room. Each line break the person typed starts a line. */
export function wrapText(text: string, width: number, fontSize: number, measure: TextMeasure): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      const next = line === "" ? word : `${line} ${word}`;
      if (measure(next, fontSize) <= width) {
        line = next;
        continue;
      }
      if (line !== "") lines.push(line);
      if (measure(word, fontSize) <= width) {
        line = word;
        continue;
      }
      const pieces = breakWord(word, width, fontSize, measure);
      lines.push(...pieces.slice(0, -1));
      line = pieces.at(-1) ?? "";
    }
    lines.push(line);
  }
  return lines;
}

/** Fits the text into a room of the given width and height. Returns the lines to draw and their font size. */
export function fitText(
  text: string,
  room: { width: number; textHeight: number },
  baseSize: number,
  measure: TextMeasure,
): { text: string; fontSize: number } {
  const minSize = baseSize >= 20 ? MIN_LABEL_FONT_SIZE : MIN_FONT_SIZE;
  for (let size = baseSize; size >= minSize; size -= 1) {
    const lines = wrapText(text, room.width, size, measure);
    if (lines.length * lineHeightOf(size) <= room.textHeight) return { text: lines.join("\n"), fontSize: size };
  }
  const lines = wrapText(text, room.width, minSize, measure);
  const kept = lines.slice(0, Math.max(1, Math.floor(room.textHeight / lineHeightOf(minSize))));
  let last = kept.pop() ?? "";
  while (last !== "" && measure(last + ELLIPSIS, minSize) > room.width) last = last.slice(0, -1);
  kept.push(last.trimEnd() + ELLIPSIS);
  return { text: kept.join("\n"), fontSize: minSize };
}
