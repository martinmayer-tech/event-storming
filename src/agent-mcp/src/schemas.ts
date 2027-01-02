import {
  MAX_CANVAS_NAME_LENGTH,
  MAX_COORDINATE,
  MAX_STICKY_NOTE_LENGTH,
  MAX_STICKY_TEXT_LENGTH,
  MAX_TAGS,
  MAX_TAG_LENGTH,
  FORMATS,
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
/** The workshop format of the canvas (ADR-0198). The book keeps "phase" for stages of the business flow. */
export const formatSchema = z.enum(FORMATS).describe("The workshop format of the canvas");
/** The deprecated name of the format setting, for the old phase tools (ADR-0198). */
export const phaseSchema = z.enum(FORMATS).describe("Deprecated: the workshop format of the canvas, under its old name");
/** The sync server trims the name and checks it again, so the tool sends what the person gave (ADR-0181). */
export const canvasNameSchema = z
  .string()
  .refine((value) => normaliseCanvasName(value) !== null, {
    message: `1 to ${MAX_CANVAS_NAME_LENGTH} code points after trimming, with no control character, line break, or bidirectional override`,
  })
  .describe(
    `The canvas name, 1 to ${MAX_CANVAS_NAME_LENGTH} code points after trimming. It holds no control character, line break, or bidirectional override.`,
  );

/**
 * The deprecated pivotalLabel field (ADR-0198). A pivotal event names no phase, so any string marks
 * the event pivotal and the text goes nowhere. The tools never send the text on.
 */
export const oldPivotalLabelSchema = z
  .string()
  .describe("Deprecated. Any string marks a domain event pivotal. The text goes nowhere, and the board stores no label.");

/** Turns the deprecated label into the pivotal mark it stands for, and drops the text (ADR-0198). */
export function withoutOldLabel<T extends { pivotal?: boolean; pivotalLabel?: string | null }>(
  input: T,
): Omit<T, "pivotalLabel"> & { pivotal?: boolean } {
  const { pivotalLabel, ...rest } = input;
  if (typeof pivotalLabel === "string" && rest.pivotal === undefined) return { ...rest, pivotal: true };
  return rest;
}

/** The tags of a sticky or an item (ADR-0250). The server trims each name and keeps the first spelling of a repeat. */
export const tagsSchema = z
  .array(z.string().min(1).max(MAX_TAG_LENGTH))
  .max(MAX_TAGS)
  .describe(
    `Tags that group this with others across the board, at most ${MAX_TAGS} names of 1 to ${MAX_TAG_LENGTH} characters with no comma. ` +
      "Names are unique without regard to case. The list replaces the tags held, and an empty list clears them",
  );
