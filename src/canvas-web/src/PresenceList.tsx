import type { PresenceActor } from "./session";

type PresenceListProps = {
  /** The actors of the last presence push, in the server's order: persons first, then agents. */
  actors: readonly PresenceActor[];
};

/** A text badge marks an agent, so colour is not the only cue (REQ-001). */
export function AgentBadge() {
  return <span className="agent-badge">Agent</span>;
}

/** Lists the people and agents on the canvas. Names render as text, never as HTML. */
export function PresenceList({ actors }: PresenceListProps) {
  return (
    <ul aria-label="People on this canvas" className="presence-list">
      {actors.map((actor) => (
        <li key={`${actor.kind}:${actor.id}`} className={`presence-item presence-${actor.kind}`}>
          <span className="presence-name">{actor.name}</span>
          {actor.kind === "agent" && <AgentBadge />}
        </li>
      ))}
    </ul>
  );
}
