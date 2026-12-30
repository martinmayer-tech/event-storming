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
/** The average width of one character of the name font, used to clip the name with no text measure. */
const NAME_CHAR_WIDTH = 5;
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

/**
 * Clips a name to the room on one sticky's bottom line, with an ellipsis when it runs over. Pass the
 * width of the shape's own frame, which on a diamond is the square's side. Pins take room on the right.
 * An agent's line reads "Agent: " and the token name, and keeps the prefix when the name clips (ADR-0205).
 * The bare fallback "Agent" takes no second prefix.
 */
export function authorLine(name: string, width: number, agent: boolean, pins = 0): string {
  const room = Math.max(0, width - NAME_INSET * 2 - pinRoom(pins));
  const fits = Math.floor(room / NAME_CHAR_WIDTH);
  const chars = Array.from(name.trim());
  const prefix = agent && !/^Agent(\s|$)/.test(chars.join("")) ? AGENT_NAME_PREFIX : "";
  const left = fits - prefix.length;
  if (chars.length <= left) return `${prefix}${chars.join("")}`;
  return `${prefix}${chars.slice(0, Math.max(1, left - 1)).join("")}…`;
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
