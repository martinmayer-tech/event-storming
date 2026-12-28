/** The walk-through marks on a sticky (ADR-0191): a validated event's tick and a resolved hotspot's mark. */
import type { Sticky } from "@event-storming/board-model";
import { Graphics, type Container } from "pixi.js";
import type { BadgeBox } from "./stickyBadges";

/** The radius of the round badge behind a validated event's tick. */
const BADGE_RADIUS = 10;
/** The gap between a badge and the sticky's edge. */
const INSET = 6;
/** The green of a validated event, as the success token. */
const VALIDATED_COLOUR = "#1f7a4d";
/** The dark tick of a resolved hotspot, which reads on the hotspot's pink. */
const RESOLVED_COLOUR = "#1f2328";

/** Draws the tick of a validated event or the mark of a resolved hotspot. Draws nothing otherwise. */
export function drawWalkthroughBadge(container: Container, sticky: Sticky, box: BadgeBox): void {
  if (sticky.kind === "domain-event" && sticky.validated) {
    const cx = box.width - INSET - BADGE_RADIUS;
    const cy = INSET + BADGE_RADIUS;
    const tick = new Graphics()
      .circle(cx, cy, BADGE_RADIUS)
      .fill({ color: VALIDATED_COLOUR })
      .moveTo(cx - 5, cy)
      .lineTo(cx - 1, cy + 4)
      .lineTo(cx + 5, cy - 4)
      .stroke({ width: 2.5, color: "#ffffff", cap: "round", join: "round" });
    tick.label = "validated";
    container.addChild(tick);
  } else if (sticky.kind === "hotspot" && sticky.resolved) {
    // The hotspot's top-right corner sits under its tilt, so the mark goes at the bottom right.
    const x = box.width - INSET - 16;
    const y = box.height - INSET - 10;
    const tick = new Graphics()
      .moveTo(x, y + 4)
      .lineTo(x + 5, y + 9)
      .lineTo(x + 16, y - 2)
      .stroke({ width: 3, color: RESOLVED_COLOUR, cap: "round", join: "round" });
    tick.label = "resolved";
    container.addChild(tick);
  }
}
