/** The vote controls of the Workshop panel: start, reveal, and end a vote (ADR-0191), and hide the reactions (ADR-0206). */
import {
  DEFAULT_VOTES_EACH,
  MAX_VOTES_EACH,
  endVote,
  reactionsHidden,
  revealVote,
  setHideReactions,
  startVote,
} from "@event-storming/board-model";
import { useId, useState } from "react";
import { isFacilitator, type WorkshopSectionProps } from "./workshopSection";
import type { WorkshopData } from "./workshopStore";
import "./vote.css";

/** The number of people who cast at least one vote. */
function voters(data: WorkshopData): number {
  let count = 0;
  for (const ballot of data.ballots.values()) if (ballot.length > 0) count += 1;
  return count;
}

function votedText(count: number): string {
  return count === 1 ? "1 person voted." : `${count} people voted.`;
}

/** Keeps a typed number within 1 to the most votes each, or falls back to the default. */
function clampVotes(value: string): number {
  const parsed = Math.round(Number(value));
  if (!Number.isFinite(parsed)) return DEFAULT_VOTES_EACH;
  return Math.min(MAX_VOTES_EACH, Math.max(1, parsed));
}

export function VoteControls({ doc, data, self, announce }: WorkshopSectionProps) {
  const fieldId = useId();
  const headingId = useId();
  const hideId = useId();
  const [votesEach, setVotesEach] = useState(String(DEFAULT_VOTES_EACH));
  const vote = data.state.vote;
  const facilitator = isFacilitator(self);

  const start = () => {
    const each = clampVotes(votesEach);
    startVote(doc, each);
    setVotesEach(String(each));
    announce(`Vote started. Each person has ${each} ${each === 1 ? "vote" : "votes"}.`);
  };
  const reveal = () => {
    revealVote(doc);
    announce("Votes revealed. The Pain points list ranks the results.");
  };
  const end = () => {
    endVote(doc);
    announce("Vote ended.");
  };

  let status: string;
  if (!vote) status = "No vote is running.";
  else if (vote.state === "open") status = `A vote is open. ${votedText(voters(data))}`;
  else status = "Votes revealed. The Pain points list ranks the results.";

  return (
    <section className="vote-controls" aria-labelledby={headingId}>
      <h3 id={headingId}>Vote</h3>
      {(!facilitator || vote) && <p className="vote-status">{status}</p>}
      {reactionsHidden(data.state) && <p className="vote-status">Reactions stay hidden until the facilitator reveals the votes.</p>}
      {facilitator && (
        <label className="vote-hide-reactions" htmlFor={hideId}>
          <input
            id={hideId}
            type="checkbox"
            checked={data.state.hideReactions}
            onChange={(event) => {
              setHideReactions(doc, event.target.checked);
              announce(event.target.checked ? "Reactions will hide while a vote is open." : "Reactions show during a vote.");
            }}
          />
          Hide reactions during the vote
        </label>
      )}
      {facilitator && !vote && (
        <div className="vote-row">
          <label htmlFor={fieldId}>Votes each</label>
          <input
            id={fieldId}
            type="number"
            min={1}
            max={MAX_VOTES_EACH}
            step={1}
            value={votesEach}
            onChange={(event) => setVotesEach(event.target.value)}
          />
          <button type="button" className="es-button es-button-primary es-button-small" onClick={start}>
            Start vote
          </button>
        </div>
      )}
      {facilitator && vote && (
        <div className="vote-row">
          {vote.state === "open" && (
            <button type="button" className="es-button es-button-primary es-button-small" onClick={reveal}>
              Reveal votes
            </button>
          )}
          <button type="button" className="es-button es-button-secondary es-button-small" onClick={end}>
            End vote
          </button>
        </div>
      )}
    </section>
  );
}
