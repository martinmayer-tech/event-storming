import {
  DEFAULT_FORMAT,
  FORMAT_LABELS,
  STICKY_KINDS,
  isFormat,
  kindInFormat,
  type Format,
  type StickyKind,
} from "@event-storming/board-model";
import type { ApiClient } from "./apiClient";

/**
 * How agents follow the workshop format (ADR-0207). The format guides the work and refuses nothing,
 * so a kind outside it lands with a soft note. Only a person chooses the next format.
 */
export const FORMAT_RULE =
  "Follow the board's workshop format. Use the kinds and grammar of the current format, which get_format and the board summary give, " +
  "and work on its guide steps and hints. A kind outside the format still lands, and the answer adds a formatNote. " +
  "When every step is done, suggest the next format. Call set_format only when a person chooses it.";

/** Reads a format string from the API, and reads anything else as the default format. */
export function asFormat(value: unknown): Format {
  return isFormat(value) ? value : DEFAULT_FORMAT;
}

/**
 * The soft note for stickies whose kind lies outside the current format, or undefined when all fit.
 * It never fails the write: a format that cannot be read gives no note.
 */
export async function formatNote(client: ApiClient, kinds: readonly string[]): Promise<string | undefined> {
  if (kinds.length === 0) return undefined;
  let format: Format;
  try {
    format = asFormat(((await client.request("GET", "/format")) as { format?: unknown } | undefined)?.format);
  } catch {
    return undefined;
  }
  const outside = kinds.filter((kind) => (STICKY_KINDS as readonly string[]).includes(kind) && !kindInFormat(kind as StickyKind, format));
  if (outside.length === 0) return undefined;
  const named = STICKY_KINDS.filter((kind) => outside.includes(kind)).join(", ");
  const one = outside.length === 1;
  return (
    `${outside.length} ${one ? "sticky is" : "stickies are"} outside the ${FORMAT_LABELS[format]} kinds: ${named}. ` +
    `${one ? "It" : "They"} landed. Ask the people whether to keep ${one ? "it" : "them"}, or suggest the format that uses ${one ? "it" : "them"}.`
  );
}
