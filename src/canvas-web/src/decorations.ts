/** Builds the workshop badges of each sticky from the workshop data (ADR-0191, ADR-0206). */
import { reactionsHidden, tallyReactions } from "@event-storming/board-model";
import { authorColour, initialsOf } from "./authorColour";
import type { SelfInfo } from "./session";
import type { PinMark, StickyDecoration } from "./stickyBadges";
import type { WorkshopData } from "./workshopStore";

/**
 * The votes, pins, and reactions of each sticky. Before the reveal a person sees only their own votes,
 * and after it everyone's. A pin shows its person's colour and initials. The reactions stay out while
 * the facilitator hides them during an open vote (ADR-0206).
 */
export function buildDecorations(data: WorkshopData, self: SelfInfo | null): Map<string, StickyDecoration> {
  const decorations = new Map<string, StickyDecoration>();
  const entry = (id: string): StickyDecoration => {
    let found = decorations.get(id);
    if (!found) decorations.set(id, (found = {}));
    return found;
  };
  const vote = data.state.vote;
  if (vote) {
    const revealed = vote.state === "revealed";
    const ballots = revealed ? [...data.ballots.values()] : self ? [data.ballots.get(self.id) ?? []] : [];
    for (const ballot of ballots) {
      for (const id of ballot) {
        const found = entry(id);
        found.votes = (found.votes ?? 0) + 1;
        found.revealed = revealed;
      }
    }
  }
  for (const [subject, ids] of data.pins) {
    const mark: PinMark = { subject, colour: authorColour(subject), initials: initialsOf(data.people.get(subject) ?? "") };
    for (const id of new Set(ids)) {
      const found = entry(id);
      found.pins = [...(found.pins ?? []), mark];
    }
  }
  if (!reactionsHidden(data.state)) {
    for (const [id, rows] of tallyReactions(data.reactions)) {
      entry(id).reactions = rows.map((row) => ({
        reaction: row.reaction,
        emoji: row.emoji,
        count: row.count,
        mine: self !== null && row.subjects.includes(self.id),
        subjects: row.subjects,
      }));
    }
  }
  return decorations;
}
