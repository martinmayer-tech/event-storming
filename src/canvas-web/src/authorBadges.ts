/** The author strip and the interest pins on a sticky (ADR-0191). */
import { Container, Graphics, Text } from "pixi.js";
import { authorColour } from "./authorColour";
import type { BadgeBox, PinMark } from "./stickyBadges";

/** The width of the author strip along the sticky's left edge. */
const STRIP_WIDTH = 6;
/** The diameter of a pin avatar. */
const AVATAR_SIZE = 18;
/** The gap between avatars, and between the avatars and the sticky's edge. */
const AVATAR_GAP = 3;
/** The most avatars a sticky shows before a "+N" circle. */
const MAX_AVATARS = 3;
const MORE_COLOUR = "#5b616b";
const INITIALS_STYLE = { fontFamily: "Inter, system-ui, sans-serif", fontSize: 9, fontWeight: "700", fill: "#ffffff" } as const;

/** Draws a strip in the author's colour along the sticky's left edge, inside its box. */
export function drawAuthorStrip(container: Container, author: string, box: BadgeBox): void {
  const strip = new Graphics().rect(0, 0, STRIP_WIDTH, box.height).fill({ color: authorColour(author) });
  strip.label = "author-strip";
  container.addChild(strip);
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
