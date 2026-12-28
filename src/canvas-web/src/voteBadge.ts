/** The vote count badge on a sticky (ADR-0191). */
import { Graphics, GraphicsContext, Text, type Container } from "pixi.js";
import type { BadgeBox } from "./stickyBadges";

/** The blue of the vote badge, the design's accent. */
const VOTE_BLUE = 0x2f5bd3;
const BADGE_HEIGHT = 18;
/** The badge sits a little outside the sticky's top-left corner, so it covers little text. */
const BADGE_OFFSET = { x: -8, y: -9 };
const DIGIT_WIDTH = 7;
const ARROW_TIP = 6;

const OWN_STYLE = { fontFamily: "system-ui, sans-serif", fontSize: 11, fontWeight: "700", fill: VOTE_BLUE } as const;
const TOTAL_STYLE = { ...OWN_STYLE, fill: 0xffffff } as const;

/** Each badge shape, by look and width, built once and shared by every sticky. */
const contexts = new Map<string, GraphicsContext>();

function arrowContext(revealed: boolean, width: number): GraphicsContext {
  const key = `${revealed ? "total" : "own"}|${width}`;
  let context = contexts.get(key);
  if (!context) {
    // An arrow tag that points right: a box with a pointed end.
    const points = [0, 0, width - ARROW_TIP, 0, width, BADGE_HEIGHT / 2, width - ARROW_TIP, BADGE_HEIGHT, 0, BADGE_HEIGHT];
    context = new GraphicsContext().poly(points);
    // The person's own votes draw as an outline. The revealed total draws solid.
    context = revealed ? context.fill(VOTE_BLUE) : context.fill(0xffffff).stroke({ width: 2, color: VOTE_BLUE });
    contexts.set(key, context);
  }
  return context;
}

/** Draws the vote count: the person's own votes before the reveal, everyone's after it. */
export function drawVoteBadge(container: Container, votes: number, revealed: boolean, box: BadgeBox): void {
  if (votes <= 0 || box.width <= 0) return;
  const label = String(votes);
  const width = label.length * DIGIT_WIDTH + 8 + ARROW_TIP;
  const shape = new Graphics(arrowContext(revealed, width));
  shape.position.set(BADGE_OFFSET.x, BADGE_OFFSET.y);
  const count = new Text({ text: label, style: revealed ? TOTAL_STYLE : OWN_STYLE });
  count.anchor.set(0.5);
  count.position.set(BADGE_OFFSET.x + (width - ARROW_TIP) / 2 + 1, BADGE_OFFSET.y + BADGE_HEIGHT / 2);
  container.addChild(shape, count);
}
