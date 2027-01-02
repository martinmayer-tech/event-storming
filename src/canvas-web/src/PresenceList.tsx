import type { PresenceActor } from "./session";

type PresenceListProps = {
  /** The actors of the last presence push, in the server's order: persons first, then agents. */
  actors: readonly PresenceActor[];
  /** The full name of a person by subject, which the tooltip adds to the username (ADR-0239). */
  fullNameOf?: (subject: string) => string | undefined;
};

/** A text badge marks an agent, so colour is not the only cue (REQ-001). */
export function AgentBadge() {
  return <span className="agent-badge">Agent</span>;
}

/** Avatar fills that each hold white text at 4.5:1 or more. */
const AVATAR_COLOURS = ["#7a3fc2", "#1f7a4d", "#b4531b", "#2f5bd3", "#a3245e", "#1f2328"];

/** Picks an avatar fill from the actor id, so a person keeps one colour in every browser. */
export function avatarColour(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.codePointAt(0)!) >>> 0;
  return AVATAR_COLOURS[hash % AVATAR_COLOURS.length]!;
}

/** The avatar tooltip: the username, with the full name in brackets when the page knows it (ADR-0239). */
export function tooltipOf(name: string, fullName: string | undefined): string {
  return fullName ? `${name} (${fullName})` : name;
}

/** Up to two letters of a name for its avatar. */
export function initialsOf(name: string): string {
  const parts = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0]![0]}${parts[1]![0]}` : name.slice(0, 2);
  return letters.toUpperCase() || "?";
}

/**
 * Lists the people and agents on the canvas in the top bar (ADR-0183). A person shows as a round avatar
 * with their name for assistive tech and on hover. An agent shows as a dashed square chip with its name and
 * the Agent badge, so the two never look alike. Names render as text, never as HTML.
 */
export function PresenceList({ actors, fullNameOf = () => undefined }: PresenceListProps) {
  return (
    <ul aria-label="People on this canvas" className="presence-list">
      {actors.map((actor) =>
        actor.kind === "agent" ? (
          <li key={`agent:${actor.id}`} className="presence-item presence-agent" title={`${actor.name}, AI agent`}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
              <rect x="4" y="7" width="16" height="12" rx="2" />
              <path d="M12 3v4M9 13h.01M15 13h.01" />
            </svg>
            <span className="presence-name">{actor.name}</span>
            <AgentBadge />
          </li>
        ) : (
          <li key={`human:${actor.id}`} className="presence-item presence-human" title={tooltipOf(actor.name, fullNameOf(actor.id))}>
            {/* The initials come from CSS, so the item's text stays the name alone. */}
            <span
              className="presence-avatar"
              aria-hidden="true"
              data-initials={initialsOf(actor.name)}
              style={{ background: avatarColour(actor.id) }}
            />
            <span className="presence-name visually-hidden">{actor.name}</span>
          </li>
        ),
      )}
    </ul>
  );
}
