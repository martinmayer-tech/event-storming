/**
 * The drawing of a voice icon (ADR-0218): a person seen from above, with a facing cone. The layer
 * calls only these functions, so another drawing replaces this one in a single file. Every drawing
 * faces up the board at heading 0. The layer turns the whole drawing, never the name.
 */
import type { Graphics } from "pixi.js";
import { VOICE_CONE_REACH, type VoiceColour } from "./voiceIcons";

export interface VoiceIconDrawing {
  /** The shoulders, ears, and head, in the person's colour. Drawn once per icon and colour. */
  body(g: Graphics, colour: VoiceColour): void;
  /** The faint cone and its unlit lines, as a silent icon shows them. Drawn once per icon and colour. */
  cone(g: Graphics, colour: VoiceColour): void;
  /**
   * The lit lines for a level from 0 to 1, drawn on each frame while the level is above 0. `pulse`
   * runs from 0 to 1 and repeats. With less motion the lines light with no travelling pulse.
   */
  lit(g: Graphics, colour: VoiceColour, level: number, pulse: number, reducedMotion: boolean): void;
  /** The distance from the centre that the body covers, for the hit area of a drag. */
  readonly radius: number;
}

const SHOULDERS = { x: 0, y: 7.5, rx: 25, ry: 12 };
const EAR = { x: 14.4, rx: 3.4, ry: 5.3 };
const HEAD = 14.4;
const EDGE = 1.4;
/** The cone spans 50 degrees, 25 each side of the way the face points. */
const HALF_CONE = (25 * Math.PI) / 180;
/** The lines of the cone start this far from the centre, just past the face. */
const LINE_START = 19;
const LINE_END = VOICE_CONE_REACH * 0.92;
export const CONE_LINE_COUNT = 9;
const LINE_WIDTH = 2.2;
/** The faint cone and the unlit lines, as parts of the colour. */
const CONE_ALPHA = 0.18;
const UNLIT_ALPHA = 0.24;
/** A lit line is cut into this many pieces, each with its own brightness, to draw the pulse. */
const PIECES = 8;
/** Below this level the lines fade, so a voice that stops fades out rather than vanishing. */
const FADE_LEVEL = 0.08;

/** The angle of line `index`, measured from the right and growing clockwise, with the face pointing up. */
function lineAngle(index: number): number {
  return -Math.PI / 2 - HALF_CONE + (2 * HALF_CONE * (index + 0.5)) / CONE_LINE_COUNT;
}

/**
 * How far the lit lines reach at a level, as a part of their full length. Length alone shows
 * loudness: a quiet voice keeps the lines short, and a loud one reaches the cone's edge. All nine
 * lines light together, so the cone's width never changes.
 */
export function lineReach(level: number): number {
  return 0.25 + 0.75 * Math.min(1, Math.max(0, level) * 1.7);
}

/** How bright the lit lines are at a level: full above a low level, fading below it. */
export function lineLight(level: number): number {
  return Math.max(0, Math.min(1, level / FADE_LEVEL));
}

/** The brightness along a lit line at `along` (0 at the face, 1 at the tip), with a pulse at `pulse`. */
export function pulseBrightness(along: number, pulse: number, reducedMotion: boolean): number {
  if (reducedMotion) return 0.85;
  const front = Math.max(0.01, pulse * 0.9);
  const tail = Math.min(0.99, front + 0.08);
  if (along <= front) return 0.85;
  if (along <= tail) return 0.85 + ((0.45 - 0.85) * (along - front)) / (tail - front);
  return 0.45 + ((0.15 - 0.45) * (along - tail)) / (1 - tail);
}

export const personFromAbove: VoiceIconDrawing = {
  radius: SHOULDERS.rx + EDGE,
  body(g, colour) {
    const edge = { width: EDGE, color: colour.line };
    g.ellipse(SHOULDERS.x, SHOULDERS.y, SHOULDERS.rx, SHOULDERS.ry).fill({ color: colour.fill }).stroke(edge);
    for (const side of [-1, 1]) g.ellipse(side * EAR.x, 0, EAR.rx, EAR.ry).fill({ color: colour.fill }).stroke(edge);
    g.circle(0, 0, HEAD).fill({ color: colour.fill }).stroke(edge);
  },
  cone(g, colour) {
    g.moveTo(0, 0)
      .arc(0, 0, VOICE_CONE_REACH, -Math.PI / 2 - HALF_CONE, -Math.PI / 2 + HALF_CONE)
      .closePath()
      .fill({ color: colour.fill, alpha: CONE_ALPHA });
    for (let index = 0; index < CONE_LINE_COUNT; index += 1) {
      const angle = lineAngle(index);
      g.moveTo(Math.cos(angle) * LINE_START, Math.sin(angle) * LINE_START)
        .lineTo(Math.cos(angle) * LINE_END, Math.sin(angle) * LINE_END)
        .stroke({ width: LINE_WIDTH, color: colour.fill, alpha: UNLIT_ALPHA, cap: "round" });
    }
  },
  lit(g, colour, level, pulse, reducedMotion) {
    const light = lineLight(level);
    if (light <= 0) return;
    const reach = LINE_START + (LINE_END - LINE_START) * lineReach(level);
    const pieces = reducedMotion ? 1 : PIECES;
    for (let index = 0; index < CONE_LINE_COUNT; index += 1) {
      const angle = lineAngle(index);
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (let piece = 0; piece < pieces; piece += 1) {
        const from = LINE_START + ((reach - LINE_START) * piece) / pieces;
        const to = LINE_START + ((reach - LINE_START) * (piece + 1)) / pieces;
        const alpha = light * pulseBrightness((piece + 0.5) / pieces, pulse, reducedMotion);
        g.moveTo(cos * from, sin * from)
          .lineTo(cos * to, sin * to)
          .stroke({ width: LINE_WIDTH, color: colour.line, alpha, cap: "round" });
      }
    }
  },
};
