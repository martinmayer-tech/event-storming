/**
 * The text fit rule lives in board-model, so the scene and the image renderer share one copy (ADR-0203).
 * Only the canvas measure stays here, since it needs a browser.
 */
import { approximateMeasure, type TextMeasure } from "@event-storming/board-model/image/stickyText";

export * from "@event-storming/board-model/image/stickyText";

/** Measures with a 2D canvas when the browser offers one, else with the estimate. */
export function createTextMeasure(fontFamily: string, fontWeight: string): TextMeasure {
  const context = typeof OffscreenCanvas === "undefined" ? null : new OffscreenCanvas(1, 1).getContext("2d");
  if (!context) return approximateMeasure;
  return (text, fontSize) => {
    context.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
    return context.measureText(text).width;
  };
}
