import type { Sticky } from "@event-storming/board-model";
import {
  NAME_FONT_SIZE,
  authorLine,
  fullAuthorLine,
  isAgentAuthor,
  nameSpot,
  nameWidth,
  reactionRow,
} from "@event-storming/board-model/image/badgeLook";
import type { StickyDecoration } from "./stickyBadges";
import { styleForSticky } from "./stickyStyles";
import "./reactions.css";

/**
 * A target over the author line of the selected sticky, when the sticky clips the name (ADR-0215). A
 * pointer or keyboard focus shows the whole line in the shared tooltip, and a screen reader reads it as
 * the target's name. It turns with a diamond, as the line does.
 */
export function AuthorTag({ sticky, name, decoration }: { sticky: Sticky; name: string | null; decoration?: StickyDecoration }) {
  if (name === null) return null;
  const style = styleForSticky(sticky);
  const agent = isAgentAuthor(sticky.author);
  const pins = decoration?.pins?.length ?? 0;
  const row = reactionRow(style, decoration?.reactions ?? [], pins, true);
  const line = authorLine(name, style.width, agent, pins, row.room);
  const full = fullAuthorLine(name, agent);
  if (line === full) return null;
  const spot = nameSpot(style);
  const place = {
    left: spot.x,
    top: spot.y,
    width: Math.max(12, nameWidth(line)),
    height: NAME_FONT_SIZE + 4,
    transform: spot.angle === 0 ? undefined : `rotate(${spot.angle}deg)`,
  };
  return (
    <div className="author-tag-layer">
      <span className="author-tag" role="note" tabIndex={0} aria-label={`By ${full}`} data-tooltip={full} style={place} />
    </div>
  );
}
