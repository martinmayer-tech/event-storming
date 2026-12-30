/** The author's name and the interest pins on a sticky (ADR-0191, ADR-0197). */
import { Container, Graphics, Text } from "pixi.js";
import {
  AGENT_NAME_X,
  AVATAR_GAP,
  AVATAR_SIZE,
  MAX_AVATARS,
  NAME_ALPHA,
  NAME_COLOUR,
  NAME_FONT_FAMILY,
  NAME_FONT_SIZE,
  NAME_FROM_BOTTOM,
  NAME_INSET,
  authorLine,
} from "@event-storming/board-model/image/badgeLook";
import type { BadgeBox, PinMark } from "./stickyBadges";

// The name geometry and the clip rule live in board-model, which the image renderer shares (ADR-0203).
export { authorLine };

const NAME_STYLE = { fontFamily: NAME_FONT_FAMILY, fontSize: NAME_FONT_SIZE, fontWeight: "500", fill: NAME_COLOUR } as const;
const MORE_COLOUR = "#5b616b";
const INITIALS_STYLE = { fontFamily: "Inter, system-ui, sans-serif", fontSize: 9, fontWeight: "700", fill: "#ffffff" } as const;

/** Draws the author's name in small text along the sticky's bottom edge, inside its box (ADR-0197). */
export function drawAuthorName(container: Container, name: string, box: BadgeBox, agent: boolean, pins: number): void {
  const text = new Text({ text: authorLine(name, box.width, agent, pins), style: NAME_STYLE });
  text.label = "author-name";
  text.alpha = NAME_ALPHA;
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
