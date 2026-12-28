/** Each person's colour, from a hash of their subject, so the board stores no colour (ADR-0191). */

/**
 * Ten distinct colours, dark enough for white initials at 4.5:1 or more. They sit apart from the
 * light sticky kind fills in stickyStyles.ts, so a strip or pin stands out on any sticky.
 */
export const AUTHOR_PALETTE: readonly string[] = [
  "#1d4ed8",
  "#b91c1c",
  "#047857",
  "#7e22ce",
  "#c2410c",
  "#0e7490",
  "#be185d",
  "#4d7c0f",
  "#92400e",
  "#334155",
];

/** The colour of a person or agent. The same subject always gets the same colour. */
export function authorColour(subject: string): string {
  // FNV-1a: cheap, stable across pages, and spreads close subjects apart.
  let hash = 0x811c9dc5;
  for (let index = 0; index < subject.length; index += 1) {
    hash ^= subject.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return AUTHOR_PALETTE[hash % AUTHOR_PALETTE.length] ?? AUTHOR_PALETTE[0]!;
}

/** One or two initials of a display name, for a pin avatar. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/u).filter(Boolean);
  const letters = words.slice(0, 2).map((word) => Array.from(word)[0] ?? "");
  return letters.join("").toUpperCase() || "?";
}
