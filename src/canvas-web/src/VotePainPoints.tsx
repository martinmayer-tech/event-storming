/** The vote parts of the Pain points panel (ADR-0191): the summary, the vote buttons, and the ranking. */
import { VOTABLE_KINDS, castVote, retractVote, type Sticky } from "@event-storming/board-model";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import type { SelfInfo } from "./session";
import type { WorkshopData } from "./workshopStore";
import "./vote.css";

export type VotePartProps = { doc: Y.Doc; data: WorkshopData; self: SelfInfo | null; readOnly: boolean; announce(message: string): void };

/** The label of a pain point whose text holds only white space. */
const UNTITLED = "Untitled";

/** True for an owner or editor whom the page knows, who may vote. */
function canVote(self: SelfInfo | null, readOnly: boolean): self is SelfInfo {
  return !readOnly && self !== null && self.role !== "viewer";
}

/** The votes on each sticky id, from every ballot. */
function totals(data: WorkshopData): Map<string, number> {
  const counts = new Map<string, number>();
  for (const ballot of data.ballots.values()) {
    for (const id of ballot) counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return counts;
}

function votesText(count: number): string {
  return count === 1 ? "1 vote" : `${count} votes`;
}

/** The line above the list: the vote state and the votes left. */
export function VoteSummary({ data, self, readOnly }: VotePartProps) {
  const vote = data.state.vote;
  if (!vote) return null;
  let line: string;
  if (vote.state === "revealed") line = "Votes revealed. The list ranks the results.";
  else if (canVote(self, readOnly)) {
    const left = Math.max(0, vote.votesEach - (data.ballots.get(self.id)?.length ?? 0));
    line = `Vote open. You have ${left} of ${vote.votesEach} votes left.`;
  } else line = "Vote open. Viewers do not vote.";
  return <p className="vote-summary">{line}</p>;
}

/** The vote buttons of one pain point. */
export function VoteButtons({ doc, data, self, readOnly, announce, sticky }: VotePartProps & { sticky: Sticky }) {
  const vote = data.state.vote;
  if (!vote || !VOTABLE_KINDS.includes(sticky.kind)) return null;
  if (vote.state === "revealed") {
    return <span className="vote-total">{votesText(totals(data).get(sticky.id) ?? 0)}</span>;
  }
  if (!canVote(self, readOnly)) return null;
  const ballot = data.ballots.get(self.id) ?? [];
  const mine = ballot.filter((id) => id === sticky.id).length;
  const left = vote.votesEach - ballot.length;
  const name = sticky.text.trim() === "" ? UNTITLED : sticky.text;
  const cast = () => {
    try {
      castVote(doc, self.id, sticky.id);
      announce(`Vote cast for ${name}. ${votesText(left - 1)} left.`);
    } catch {
      announce("No votes left.");
    }
  };
  const retract = () => {
    retractVote(doc, self.id, sticky.id);
    announce(`Vote taken back from ${name}. ${votesText(left + 1)} left.`);
  };
  return (
    <span className="vote-buttons">
      <IconButton icon="plus" label={`Vote for ${name}`} disabled={left <= 0} onClick={cast} />
      {mine > 0 && (
        <>
          <span className="vote-own">Your votes: {mine}</span>
          <IconButton icon="minus" label={`Take back a vote from ${name}`} onClick={retract} />
        </>
      )}
    </span>
  );
}

/** The list order: ranked by votes after the reveal, else as given. */
export function rankPainPoints(list: readonly Sticky[], data: WorkshopData): Sticky[] {
  if (data.state.vote?.state !== "revealed") return [...list];
  const counts = totals(data);
  // Array sort is stable, so ties keep the given order.
  return [...list].sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0));
}
