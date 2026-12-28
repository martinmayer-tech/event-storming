/** The rephrase flag on a sticky (ADR-0193). */
import type { Sticky } from "@event-storming/board-model";
import { Graphics, GraphicsContext, type Container } from "pixi.js";
import type { BadgeBox } from "./stickyBadges";

/** The gap between the flag and the sticky's edge. */
const INSET = 6;
/**
 * The flag sits below the top-left corner, where the vote badge goes, and clear of the author strip.
 * The walk-through tick takes the top right and the pins take the bottom right.
 */
const OFFSET = { x: 10, y: 14 };
/** The dark ink of the text token. A white edge keeps it readable on the darkest fill. */
const FLAG_INK = "#1f2328";
const FLAG_EDGE = "#ffffff";

/** The flag shape, built once and shared by every flagged sticky. */
let shape: GraphicsContext | null = null;

function flagContext(): GraphicsContext {
  if (!shape) {
    // A pole and a swallow-tailed pennant, outlined in white.
    shape = new GraphicsContext()
      .rect(0, 0, 2.5, 18)
      .fill(FLAG_INK)
      .poly([2.5, 0, 14, 0, 10, 4.5, 14, 9, 2.5, 9])
      .fill(FLAG_INK)
      .stroke({ width: 1, color: FLAG_EDGE, join: "round" });
  }
  return shape;
}

/** Draws the flag of a sticky marked to reword. Draws nothing otherwise. */
export function drawRephraseBadge(container: Container, sticky: Sticky, box: BadgeBox): void {
  if (sticky.rephrase !== true || box.width <= 0) return;
  const flag = new Graphics(flagContext());
  flag.position.set(Math.max(INSET, OFFSET.x), OFFSET.y);
  flag.label = "rephrase";
  container.addChild(flag);
}
