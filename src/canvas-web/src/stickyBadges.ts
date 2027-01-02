/**
 * The marks the workshop adds to a sticky on the board (ADR-0191): the author's name (ADR-0197), the walk-through
 * tick, the vote count, the interest pins, the reaction pills (ADR-0206), and the tag chips (ADR-0250). The rephrase flag of ADR-0193 draws here too. An agent's
 * sticky draws no spark, and its name reads "Agent: " first (ADR-0205). The scene draws the badges only
 * for stickies on screen, and draws them again only when the badge key changes.
 */
import type { Sticky } from "@event-storming/board-model";
import { isAgentAuthor, reactionRow, type PillInput } from "@event-storming/board-model/image/badgeLook";
import type { StickyStyle } from "@event-storming/board-model/image/stickyStyles";
import type { Container } from "pixi.js";
import { drawAuthorName, drawPinAvatars } from "./authorBadges";
import { drawReactionPills } from "./reactionBadges";
import { drawRephraseBadge } from "./rephraseBadge";
import { drawVoteBadge } from "./voteBadge";
import { drawTagChips, tagsKey } from "./tagChips";
import { drawWalkthroughBadge } from "./walkthroughBadge";

/** One person's pin on a sticky: their colour and initials. */
export type PinMark = { subject: string; colour: string; initials: string };

/** One reaction a sticky shows: the pill's data and the subjects who gave it, for the names on hover (ADR-0206). */
export type ShownReaction = PillInput & { mine: boolean; subjects: readonly string[] };

/** The workshop data a sticky's badges show that the sticky itself does not hold. */
export type StickyDecoration = {
  /** The votes to show: the person's own before the reveal, everyone's after it. */
  votes?: number;
  /** True after the reveal, when the count is everyone's. */
  revealed?: boolean;
  /** The people who pinned the sticky, in pin order. */
  pins?: readonly PinMark[];
  /** The reactions on the sticky, most first (ADR-0206). */
  reactions?: readonly ShownReaction[];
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
  const agent = isAgentAuthor(sticky.author);
  const reactions = decoration?.reactions ?? [];
  const tags = tagsKey(sticky.tags);
  if (!tags && !author && !sticky.validated && !sticky.resolved && !sticky.rephrase && votes === 0 && pins.length === 0 && reactions.length === 0) {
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
    reactions.map((reaction) => `${reaction.reaction}:${reaction.count}:${reaction.mine ? 1 : 0}`).join(","),
    tags,
  ].join("|");
}

/**
 * Draws every badge of one sticky into its badge container, which the caller emptied. The name and the
 * pins sit in the shape's own frame and turn with a diamond. The corner marks use the box (ADR-0205).
 */
export function drawBadges(
  container: Container,
  sticky: Sticky,
  style: StickyStyle,
  box: BadgeBox,
  decoration: StickyDecoration | undefined,
  authorName: string | null,
): void {
  const pins = decoration?.pins?.length ?? 0;
  const row = reactionRow(style, decoration?.reactions ?? [], pins, authorName !== null);
  if (authorName) drawAuthorName(container, authorName, style, isAgentAuthor(sticky.author), pins, row.room);
  drawWalkthroughBadge(container, sticky, box);
  drawRephraseBadge(container, sticky, box);
  if ((decoration?.votes ?? 0) > 0) drawVoteBadge(container, decoration?.votes ?? 0, decoration?.revealed === true, box);
  if (decoration?.pins && decoration.pins.length > 0) drawPinAvatars(container, decoration.pins, style);
  drawReactionPills(container, row.pills);
  drawTagChips(container, sticky.tags, box);
}
