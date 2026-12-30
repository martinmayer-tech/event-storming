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
/** The name starts right of an agent's spark, which sits 10 px in and is 16 px wide. */
export const AGENT_NAME_X = 30;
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
 * Clips a name to the room on one sticky's bottom line, with an ellipsis when it runs over. An agent's
 * line starts right of its spark, and pins take room on the right.
 */
export function authorLine(name: string, width: number, agent: boolean, pins = 0): string {
  const left = agent ? AGENT_NAME_X : NAME_INSET;
  const room = Math.max(0, width - left - NAME_INSET - pinRoom(pins));
  const fits = Math.floor(room / NAME_CHAR_WIDTH);
  const chars = Array.from(name.trim());
  if (chars.length <= fits) return chars.join("");
  return `${chars.slice(0, Math.max(1, fits - 1)).join("")}…`;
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

/** The agent spark: a disc in the bottom-left corner (ADR-0195). */
export const SPARK_SIZE = 16;
export const SPARK_OFFSET = { x: 10, y: 6 };
/** The four-pointed star inside the spark disc, as flat points. */
export function sparkPoints(): number[] {
  const r = SPARK_SIZE / 2;
  return [r, 2.5, r + 1.6, r - 1.6, SPARK_SIZE - 2.5, r, r + 1.6, r + 1.6, r, SPARK_SIZE - 2.5, r - 1.6, r + 1.6, 2.5, r, r - 1.6, r - 1.6];
}

/** The walk-through marks: the validated tick in a green disc, and the resolved hotspot's tick. */
export const TICK_RADIUS = 10;
export const TICK_INSET = 6;
export const VALIDATED_COLOUR = "#1f7a4d";

/** The rephrase flag: a pole and a swallow-tailed pennant below the top-left corner (ADR-0193). */
export const FLAG_OFFSET = { x: 10, y: 14 };
export const FLAG_POLE = { width: 2.5, height: 18 };
export const FLAG_PENNANT = [2.5, 0, 14, 0, 10, 4.5, 14, 9, 2.5, 9];
