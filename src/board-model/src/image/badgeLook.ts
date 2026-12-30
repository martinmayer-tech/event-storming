import type { ReactionId } from "../reactions";
import { boundingBox } from "./stickyStyles";

/**
 * The geometry of the marks that the workshop adds to a sticky (ADR-0191, ADR-0197), shared by the scene
 * and the image renderer (ADR-0203). The scene's badge files draw these marks with PixiJS, and the
 * renderer writes them as SVG.
 */

/** The prefix of an agent author subject, `agent:{tokenId}` (ADR-0194). */
export const AGENT_AUTHOR_PREFIX = "agent:";

/** True for a sticky that an agent wrote, through the agent API or the MCP server. */
export function isAgentAuthor(author: string | undefined): boolean {
  return author?.startsWith(AGENT_AUTHOR_PREFIX) === true;
}

/** The room between the author's name and the sticky's edges. */
export const NAME_INSET = 6;
/** The words in front of an agent's token name on its sticky (ADR-0205). */
export const AGENT_NAME_PREFIX = "Agent: ";
/** The name's top sits this far above the sticky's bottom edge. */
export const NAME_FROM_BOTTOM = 15;
/** The name font, its size, weight, colour, and alpha. */
export const NAME_FONT_FAMILY = "Inter, system-ui, sans-serif";
export const NAME_FONT_SIZE = 9;
export const NAME_COLOUR = "#1f2328";
export const NAME_ALPHA = 0.75;
/** The diameter of a pin avatar, and the gap between avatars and the edge. */
export const AVATAR_SIZE = 18;
export const AVATAR_GAP = 3;
/** The most avatars a sticky shows before a "+N" circle. */
export const MAX_AVATARS = 3;

/** The room each pin avatar takes from the name's line on the right. */
function pinRoom(pins: number): number {
  if (pins === 0) return 0;
  const shown = Math.min(pins, MAX_AVATARS + 1);
  return shown * (AVATAR_SIZE + AVATAR_GAP);
}

/** The ellipsis at the end of a clipped name. */
const ELLIPSIS = "…";

/**
 * The width of one character of the name font, in em, never less than Inter draws it at weight 500
 * (ADR-0215). A clip by these widths never runs past its room, whatever the letters. Wide letters, other
 * scripts, and emoji count wider than an average letter, so a name of them clips sooner.
 */
function glyphEm(char: string): number {
  const code = char.codePointAt(0) ?? 0;
  if (/[il|!.,:;'"`ijI\s]/.test(char)) return 0.32;
  if (/[frt()[\]{}/\\\-]/.test(char)) return 0.45;
  if (/[mwMW@%]/.test(char)) return 0.98;
  if (/[A-Z]/.test(char)) return 0.78;
  if (/[0-9]/.test(char)) return 0.66;
  if (/[a-z]/.test(char)) return 0.62;
  // Emoji and other pictographs draw about 1.25 em wide.
  if (code >= 0x1f000 || (code >= 0x2600 && code <= 0x27bf)) return 1.3;
  // East Asian scripts and full-width forms fill the em.
  if (code >= 0x2e80 || (code >= 0x1100 && code <= 0x11ff)) return 1.05;
  return 0.8;
}

/** The width in pixels of a run of the name font, by the widths of glyphEm. */
export function nameWidth(text: string): number {
  let ems = 0;
  for (const char of text) ems += glyphEm(char);
  return ems * NAME_FONT_SIZE;
}

/** The room on a sticky's bottom line for the author's name, after the insets, the pins, and the pills. */
export function nameRoom(width: number, pins = 0, taken = 0): number {
  return Math.max(0, width - NAME_INSET * 2 - pinRoom(pins) - taken);
}

/** The whole author line, unclipped: "Agent: " and the token name for an agent, else the name (ADR-0205). */
export function fullAuthorLine(name: string, agent: boolean): string {
  const trimmed = name.trim();
  return agent && !/^Agent(\s|$)/.test(trimmed) ? `${AGENT_NAME_PREFIX}${trimmed}` : trimmed;
}

/**
 * Clips a name to the room on one sticky's bottom line, with an ellipsis when it runs over (ADR-0215). Pass
 * the width of the shape's own frame, which on a diamond is the square's side. Pins take room on the right.
 * An agent's line reads "Agent: " and the token name, and keeps the prefix when the name clips (ADR-0205).
 * With no room for the prefix and one letter, an agent's line reads "Agent". The bare fallback "Agent"
 * takes no second prefix. `taken` is the room the reaction pills take (ADR-0206). `measure` gives the
 * width of a run, and defaults to nameWidth. The scene passes the wider of nameWidth and its own measure.
 */
export function authorLine(
  name: string,
  width: number,
  agent: boolean,
  pins = 0,
  taken = 0,
  measure: (text: string) => number = nameWidth,
): string {
  const room = nameRoom(width, pins, taken);
  const chars = Array.from(name.trim());
  const prefix = agent && !/^Agent(\s|$)/.test(chars.join("")) ? AGENT_NAME_PREFIX : "";
  const whole = `${prefix}${chars.join("")}`;
  if (measure(whole) <= room) return whole;
  let kept = chars.length - 1;
  while (kept > 0 && measure(`${prefix}${chars.slice(0, kept).join("")}${ELLIPSIS}`) > room) kept -= 1;
  if (kept > 0) return `${prefix}${chars.slice(0, kept).join("")}${ELLIPSIS}`;
  if (prefix !== "" && measure("Agent") <= room) return "Agent";
  // A line with no room for one letter shows nothing, so it never covers the pills or the edge.
  return "";
}

/** The size and turn of a sticky's shape, as its style holds them. */
export type BadgeShape = { width: number; height: number; rotation: number };

/** Where a mark goes: the point of its top-left corner in the sticky's box, and its turn in degrees. */
export type BadgeSpot = { x: number; y: number; angle: number };

/**
 * Maps a point of the shape's own frame into the sticky's bounding box. A hotspot or opportunity turns
 * its square about the box centre, as the scene turns the shape and the text (ADR-0199).
 */
export function shapePoint(shape: BadgeShape, x: number, y: number): { x: number; y: number } {
  if (shape.rotation === 0) return { x, y };
  const box = boundingBox(shape);
  const radians = (shape.rotation * Math.PI) / 180;
  const dx = x - shape.width / 2;
  const dy = y - shape.height / 2;
  return {
    x: box.width / 2 + dx * Math.cos(radians) - dy * Math.sin(radians),
    y: box.height / 2 + dx * Math.sin(radians) + dy * Math.cos(radians),
  };
}

/** A spot at a point of the shape's own frame, turned with the shape. */
function spotIn(shape: BadgeShape, x: number, y: number): BadgeSpot {
  return { ...shapePoint(shape, x, y), angle: shape.rotation };
}

/**
 * The spot of the author's name: along the bottom edge of the shape's own frame, inside it (ADR-0205).
 * On a diamond, that edge is the lower-left side, and the name turns with it.
 */
export function nameSpot(shape: BadgeShape): BadgeSpot {
  return spotIn(shape, NAME_INSET, shape.height - NAME_FROM_BOTTOM);
}

/**
 * The spots of `count` pin marks, left to right, at the right end of the bottom edge of the shape's own
 * frame (ADR-0205). On a diamond, the last mark sits beside the bottom corner, and each mark turns.
 */
export function pinSpots(shape: BadgeShape, count: number): BadgeSpot[] {
  const top = shape.height - AVATAR_SIZE - AVATAR_GAP;
  const left = shape.width - AVATAR_GAP - count * AVATAR_SIZE - (count - 1) * AVATAR_GAP;
  return Array.from({ length: count }, (_, index) => spotIn(shape, left + index * (AVATAR_SIZE + AVATAR_GAP), top));
}

/** The height of a reaction pill, and the gap between pills (ADR-0206). */
export const PILL_HEIGHT = 16;
export const PILL_GAP = 3;
/** The pill's bottom sits this far above the shape's bottom edge, so its middle lines up with the pins. */
export const PILL_FROM_BOTTOM = 4;
/** The room inside a pill on each side, and the box of its emoji. */
export const PILL_PAD = 4;
export const PILL_EMOJI_SIZE = 10;
/** A colour emoji draws about 1.25 em wide, so its box is wider than its font size. */
const PILL_EMOJI_BOX = 13;
const PILL_COUNT_GAP = 2;
/** Where the count starts inside a pill. */
export const PILL_COUNT_X = PILL_PAD + PILL_EMOJI_BOX + PILL_COUNT_GAP;
/** The average width of one character of the count font. */
const COUNT_CHAR_WIDTH = 5.5;
/** The count font, its size and weight. */
export const PILL_FONT_SIZE = 9;
/** The fonts that draw the emoji, in the order a page or a rasteriser tries them. */
export const EMOJI_FONT_FAMILY = "'Apple Color Emoji', 'Segoe UI Emoji', 'Noto Color Emoji', sans-serif";
/** The pill's fill and edge, and the blue of a pill that holds the reader's own reaction. */
export const PILL_FILL = "#ffffff";
export const PILL_EDGE = "#c9ced6";
export const PILL_MINE_FILL = "#ddf4ff";
export const PILL_MINE_EDGE = "#0969da";
/** The room on the bottom line that a sticky keeps for its author's name when pills crowd it. */
export const NAME_MIN_ROOM = 40;

/** One reaction a sticky shows: its id, emoji, count, and whether the reader gave it. */
export type PillInput = { reaction: ReactionId; emoji: string; count: number; mine?: boolean };

/** One drawn pill: a reaction, or the "+N" pill that stands for the reactions with no room. */
export type ReactionPill =
  | { kind: "reaction"; reaction: ReactionId; emoji: string; count: number; mine: boolean; width: number; spot: BadgeSpot }
  | { kind: "more"; hidden: number; width: number; spot: BadgeSpot };

/** The pills of one sticky, left to right, and the room they take from the name's line. */
export type PillRow = { pills: ReactionPill[]; room: number };

/** The count a pill shows. Past 99 it reads "99+". */
export function countText(count: number): string {
  return count > 99 ? "99+" : String(count);
}

/** The width of a reaction pill with this count. */
export function pillWidth(count: number): number {
  return Math.ceil(PILL_PAD * 2 + PILL_EMOJI_BOX + PILL_COUNT_GAP + countText(count).length * COUNT_CHAR_WIDTH);
}

/** The width of the "+N" pill. */
export function moreWidth(hidden: number): number {
  return Math.ceil(PILL_PAD * 2 + `+${hidden}`.length * COUNT_CHAR_WIDTH);
}

/** The x where the pins start on the bottom line, or the right inset with no pins. */
function rowEnd(shape: BadgeShape, pins: number): number {
  if (pins === 0) return shape.width - NAME_INSET;
  const shown = Math.min(pins, MAX_AVATARS + 1);
  return shape.width - AVATAR_GAP - shown * AVATAR_SIZE - (shown - 1) * AVATAR_GAP - PILL_GAP;
}

/**
 * Lays out the reaction pills of one sticky (ADR-0206). They sit on the bottom line of the shape's own
 * frame, right-aligned against the pins, and turn with a diamond as the name does (ADR-0205). The name
 * keeps NAME_MIN_ROOM. Pills that do not fit fold into one "+N" pill at the end of the row.
 */
export function reactionRow(shape: BadgeShape, reactions: readonly PillInput[], pins: number, named: boolean): PillRow {
  if (reactions.length === 0) return { pills: [], room: 0 };
  const end = rowEnd(shape, pins);
  const room = end - NAME_INSET - (named ? NAME_MIN_ROOM : 0);
  const widths = reactions.map((reaction) => pillWidth(reaction.count));
  const span = (count: number) => widths.slice(0, count).reduce((sum, width) => sum + width + PILL_GAP, 0);
  let shown = reactions.length;
  let more = 0;
  if (span(shown) - PILL_GAP > room) {
    shown = reactions.length - 1;
    while (shown > 0 && span(shown) + moreWidth(reactions.length - shown) > room) shown -= 1;
    more = reactions.length - shown;
  }
  const marks: { width: number; make: (spot: BadgeSpot) => ReactionPill }[] = reactions.slice(0, shown).map((reaction, index) => ({
    width: widths[index]!,
    make: (spot) => ({
      kind: "reaction",
      reaction: reaction.reaction,
      emoji: reaction.emoji,
      count: reaction.count,
      mine: reaction.mine === true,
      width: widths[index]!,
      spot,
    }),
  }));
  if (more > 0) marks.push({ width: moreWidth(more), make: (spot) => ({ kind: "more", hidden: more, width: moreWidth(more), spot }) });
  const total = marks.reduce((sum, mark) => sum + mark.width, 0) + (marks.length - 1) * PILL_GAP;
  const top = shape.height - PILL_HEIGHT - PILL_FROM_BOTTOM;
  let x = end - total;
  const pills = marks.map((mark) => {
    const pill = mark.make(spotIn(shape, x, top));
    x += mark.width + PILL_GAP;
    return pill;
  });
  return { pills, room: total + PILL_GAP };
}

/**
 * The name a sticky shows for its author, or null (ADR-0197). A person's name comes from the people
 * list. An agent shows its token name when the names hold it, and "Agent" when they do not.
 */
export function shownAuthor(author: string | undefined, names: ReadonlyMap<string, string>): string | null {
  if (author === undefined) return null;
  const named = names.get(author);
  if (named !== undefined && named.trim() !== "") return named;
  return isAgentAuthor(author) ? "Agent" : null;
}

/** The dark ink of the marks, with a white edge so each reads on any fill. */
export const MARK_INK = "#1f2328";
export const MARK_EDGE = "#ffffff";

/** The walk-through marks: the validated tick in a green disc, and the resolved hotspot's tick. */
export const TICK_RADIUS = 10;
export const TICK_INSET = 6;
export const VALIDATED_COLOUR = "#1f7a4d";

/** The rephrase flag: a pole and a swallow-tailed pennant below the top-left corner (ADR-0193). */
export const FLAG_OFFSET = { x: 10, y: 14 };
export const FLAG_POLE = { width: 2.5, height: 18 };
export const FLAG_PENNANT = [2.5, 0, 14, 0, 10, 4.5, 14, 9, 2.5, 9];
