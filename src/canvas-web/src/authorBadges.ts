/** The author's name and the interest pins on a sticky (ADR-0191, ADR-0197). */
import { Container, Graphics, Text } from "pixi.js";
import type { BadgeBox, PinMark } from "./stickyBadges";

/** The room between the name and the sticky's edges. */
const NAME_INSET = 6;
/** The name starts right of an agent's spark, which sits 10 px in and is 16 px wide. */
const AGENT_NAME_X = 30;
/** The name's baseline row sits this far above the sticky's bottom edge. */
const NAME_FROM_BOTTOM = 15;
/** The average width of one character of the name font, used to clip the name with no text measure. */
const NAME_CHAR_WIDTH = 5;
const NAME_STYLE = { fontFamily: "Inter, system-ui, sans-serif", fontSize: 9, fontWeight: "500", fill: "#1f2328" } as const;
/** The diameter of a pin avatar. */
const AVATAR_SIZE = 18;
/** The gap between avatars, and between the avatars and the sticky's edge. */
const AVATAR_GAP = 3;
/** The most avatars a sticky shows before a "+N" circle. */
const MAX_AVATARS = 3;
const MORE_COLOUR = "#5b616b";
const INITIALS_STYLE = { fontFamily: "Inter, system-ui, sans-serif", fontSize: 9, fontWeight: "700", fill: "#ffffff" } as const;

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

/** Draws the author's name in small text along the sticky's bottom edge, inside its box (ADR-0197). */
export function drawAuthorName(container: Container, name: string, box: BadgeBox, agent: boolean, pins: number): void {
  const text = new Text({ text: authorLine(name, box.width, agent, pins), style: NAME_STYLE });
  text.label = "author-name";
  text.alpha = 0.75;
  text.position.set(agent ? AGENT_NAME_X : NAME_INSET, box.height - NAME_FROM_BOTTOM);
  container.addChild(text);
}

/** Draws each pin as a small avatar in the person's colour, up to three, then a "+N" circle. */
export function drawPinAvatars(container: Container, pins: readonly PinMark[], box: BadgeBox): void {
  const shown = pins.length > MAX_AVATARS ? pins.slice(0, MAX_AVATARS) : pins;
  const extra = pins.length - shown.length;
  const marks = shown.map((pin) => ({ label: "pin-avatar", colour: pin.colour, text: pin.initials }));
  if (extra > 0) marks.push({ label: "pin-more", colour: MORE_COLOUR, text: `+${extra}` });
  const top = box.height - AVATAR_SIZE - AVATAR_GAP;
  let left = box.width - AVATAR_GAP - marks.length * AVATAR_SIZE - (marks.length - 1) * AVATAR_GAP;
  for (const mark of marks) {
    container.addChild(avatar(mark.label, mark.colour, mark.text, left, top));
    left += AVATAR_SIZE + AVATAR_GAP;
  }
}

/** One circle with its text in the middle. */
function avatar(label: string, colour: string, text: string, x: number, y: number): Container {
  const node = new Container();
  node.label = label;
  node.position.set(x, y);
  const radius = AVATAR_SIZE / 2;
  const disc = new Graphics().circle(radius, radius, radius).fill({ color: colour }).stroke({ width: 1, color: "#ffffff" });
  const initials = new Text({ text, style: INITIALS_STYLE });
  initials.anchor.set(0.5);
  initials.position.set(radius, radius);
  node.addChild(disc, initials);
  return node;
}
