/**
 * The marks the workshop adds to a sticky on the board (ADR-0191): the author's name (ADR-0197), the walk-through
 * tick, the vote count, and the interest pins. The rephrase flag of ADR-0193 draws here too, and so do
 * the agent spark of ADR-0195. The scene draws them only for stickies on screen, and
 * draws them again only when the badge key changes.
 */
import type { Sticky } from "@event-storming/board-model";
import type { Container } from "pixi.js";
import { drawAgentMarks, isAgentSticky } from "./agentBadge";
import { drawAuthorName, drawPinAvatars } from "./authorBadges";
import { drawRephraseBadge } from "./rephraseBadge";
import { drawVoteBadge } from "./voteBadge";
import { drawWalkthroughBadge } from "./walkthroughBadge";

/** One person's pin on a sticky: their colour and initials. */
export type PinMark = { subject: string; colour: string; initials: string };

/** The workshop data a sticky's badges show that the sticky itself does not hold. */
export type StickyDecoration = {
  /** The votes to show: the person's own before the reveal, everyone's after it. */
  votes?: number;
  /** True after the reveal, when the count is everyone's. */
  revealed?: boolean;
  /** The people who pinned the sticky, in pin order. */
  pins?: readonly PinMark[];
};

/** The width and height of the sticky's drawn box. */
export type BadgeBox = { width: number; height: number };

/**
 * A digest of everything the badges draw. An empty key means the sticky shows no badge. A move or a
 * text edit leaves the key alone, so the scene skips the redraw. `authorName` is the name to show, or
 * null when the sticky shows none (ADR-0197). A rename changes the key, and a zoom never does.
 */
export function badgeKey(sticky: Sticky, decoration: StickyDecoration | undefined, authorName: string | null): string {
  const author = authorName ?? "";
  const votes = decoration?.votes ?? 0;
  const pins = decoration?.pins ?? [];
  const agent = isAgentSticky(sticky);
  if (!author && !agent && !sticky.validated && !sticky.resolved && !sticky.rephrase && votes === 0 && pins.length === 0) {
    return "";
  }
  return [
    sticky.kind,
    sticky.pivotal ? "p" : "",
    author,
    sticky.validated ? "v" : "",
    sticky.resolved ? "r" : "",
    sticky.rephrase ? "f" : "",
    votes,
    decoration?.revealed ? "all" : "own",
    pins.map((pin) => `${pin.subject}:${pin.colour}:${pin.initials}`).join(","),
    agent ? "a" : "",
  ].join("|");
}

/** Draws every badge of one sticky into its badge container, which the caller emptied. */
export function drawBadges(
  container: Container,
  sticky: Sticky,
  box: BadgeBox,
  decoration: StickyDecoration | undefined,
  authorName: string | null,
): void {
  drawAgentMarks(container, sticky, box);
  if (authorName) drawAuthorName(container, authorName, box, isAgentSticky(sticky), decoration?.pins?.length ?? 0);
  drawWalkthroughBadge(container, sticky, box);
  drawRephraseBadge(container, sticky, box);
  if ((decoration?.votes ?? 0) > 0) drawVoteBadge(container, decoration?.votes ?? 0, decoration?.revealed === true, box);
  if (decoration?.pins && decoration.pins.length > 0) drawPinAvatars(container, decoration.pins, box);
}
