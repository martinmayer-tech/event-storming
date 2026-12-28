import {
  MAX_CANVAS_NAME_LENGTH,
  MAX_COORDINATE,
  MAX_STICKY_NOTE_LENGTH,
  MAX_STICKY_TEXT_LENGTH,
  PHASES,
  STICKY_KINDS,
  normaliseCanvasName,
} from "@event-storming/board-model";
import { z } from "zod";

/**
 * The sticky id pattern the sync server checks, in either case. It lists both cases and carries no
 * flag, because the JSON Schema that tools/list sends drops regex flags (ADR-0106).
 */
const UUID_PATTERN = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export const stickyIdSchema = z.string().regex(UUID_PATTERN).describe("The sticky id, a UUID");
/**
 * board-model counts sticky text and notes in UTF-16 code units, as the browser forms do (ADR-0097).
 * zod `.max` counts code points, so it stays for the listed `maxLength`, and a refinement checks the real unit.
 */
function utf16Limited(limit: number) {
  return z
    .string()
    .max(limit)
    .refine((value) => value.length <= limit, { message: `at most ${limit} UTF-16 code units, and a code point above U+FFFF counts as 2` });
}

export const stickyTextSchema = utf16Limited(MAX_STICKY_TEXT_LENGTH).describe(
  `The sticky text, 0 to ${MAX_STICKY_TEXT_LENGTH} UTF-16 code units. A code point above U+FFFF, as in most emoji, counts as 2.`,
);
export const stickyKindSchema = z.enum(STICKY_KINDS).describe("The sticky kind");
/** zod 4 numbers refuse Infinity and NaN. The range keeps each sticky where the view can centre it (ADR-0080). */
export const coordinateSchema = z
  .number()
  .min(-MAX_COORDINATE)
  .max(MAX_COORDINATE)
  .describe(`A canvas coordinate from -${MAX_COORDINATE} to ${MAX_COORDINATE}`);
/** A note of "" clears the note (ADR-0024). The SDK refuses a longer note and never cuts it. */
export const stickyNoteSchema = utf16Limited(MAX_STICKY_NOTE_LENGTH).describe(
  `The technology note, 0 to ${MAX_STICKY_NOTE_LENGTH} UTF-16 code units. A code point above U+FFFF, as in most emoji, counts as 2. An empty note clears it.`,
);
export const phaseSchema = z.enum(PHASES).describe("The EventStorming phase of the canvas");
/** The sync server trims the name and checks it again, so the tool sends what the person gave (ADR-0181). */
export const canvasNameSchema = z
  .string()
  .refine((value) => normaliseCanvasName(value) !== null, {
    message: `1 to ${MAX_CANVAS_NAME_LENGTH} code points after trimming, with no control character, line break, or bidirectional override`,
  })
  .describe(
    `The canvas name, 1 to ${MAX_CANVAS_NAME_LENGTH} code points after trimming. It holds no control character, line break, or bidirectional override.`,
  );

/** The phase label of a pivotal event, 1 to 80 code points after trimming (ADR-0197). The sync server trims it. */
export const pivotalLabelSchema = z
  .string()
  .refine((value) => normaliseCanvasName(value) !== null, {
    message: `1 to ${MAX_CANVAS_NAME_LENGTH} code points after trimming, with no control character, line break, or bidirectional override`,
  })
  .describe(`The phase label shown in the Pivotal events lane, 1 to ${MAX_CANVAS_NAME_LENGTH} code points after trimming`);
