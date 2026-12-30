/** The author's name and the interest pins on a sticky (ADR-0191, ADR-0197, ADR-0205). */
import { CanvasTextMetrics, Container, Graphics, Text, TextStyle } from "pixi.js";
import {
  AVATAR_SIZE,
  MAX_AVATARS,
  NAME_ALPHA,
  NAME_COLOUR,
  NAME_FONT_FAMILY,
  NAME_FONT_SIZE,
  authorLine,
  nameSpot,
  nameWidth,
  pinSpots,
  type BadgeShape,
} from "@event-storming/board-model/image/badgeLook";
import type { PinMark } from "./stickyBadges";

// The name geometry and the clip rule live in board-model, which the image renderer shares (ADR-0203).
export { authorLine };

const NAME_STYLE = { fontFamily: NAME_FONT_FAMILY, fontSize: NAME_FONT_SIZE, fontWeight: "500", fill: NAME_COLOUR } as const;
let measureStyle: TextStyle | undefined;

/**
 * The width of a run of the name font: the wider of the shared table and the page's own measure, so a
 * fallback font never pushes the line past its room (ADR-0215). With the font the table expects, the
 * table wins, and the line matches the board image.
 */
function lineWidth(text: string): number {
  let measured = 0;
  try {
    measureStyle ??= new TextStyle(NAME_STYLE);
    measured = CanvasTextMetrics.measureText(text, measureStyle).width;
  } catch {
    // A page with no canvas text measure, such as a test, keeps the table.
  }
  return Math.max(nameWidth(text), measured);
}
const MORE_COLOUR = "#5b616b";
const INITIALS_STYLE = { fontFamily: "Inter, system-ui, sans-serif", fontSize: 9, fontWeight: "700", fill: "#ffffff" } as const;

/**
 * Draws the author's name in small text along the bottom edge of the shape, inside it (ADR-0197). On a
 * hotspot or opportunity, the name turns with the diamond (ADR-0205). An agent's line reads "Agent: " first.
 * `taken` is the room the reaction pills take from the line (ADR-0206).
 */
export function drawAuthorName(container: Container, name: string, shape: BadgeShape, agent: boolean, pins: number, taken = 0): void {
  const line = authorLine(name, shape.width, agent, pins, taken, lineWidth);
  if (line === "") return;
  const text = new Text({ text: line, style: NAME_STYLE });
  text.label = "author-name";
  text.alpha = NAME_ALPHA;
  const spot = nameSpot(shape);
  text.position.set(spot.x, spot.y);
  text.angle = spot.angle;
  container.addChild(text);
}

/** Draws each pin as a small avatar in the person's colour, up to three, then a "+N" circle. They turn with a diamond. */
export function drawPinAvatars(container: Container, pins: readonly PinMark[], shape: BadgeShape): void {
  const shown = pins.length > MAX_AVATARS ? pins.slice(0, MAX_AVATARS) : pins;
  const extra = pins.length - shown.length;
  const marks = shown.map((pin) => ({ label: "pin-avatar", colour: pin.colour, text: pin.initials }));
  if (extra > 0) marks.push({ label: "pin-more", colour: MORE_COLOUR, text: `+${extra}` });
  const spots = pinSpots(shape, marks.length);
  marks.forEach((mark, index) => {
    const spot = spots[index]!;
    const node = avatar(mark.label, mark.colour, mark.text, spot.x, spot.y);
    node.angle = spot.angle;
    container.addChild(node);
  });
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
