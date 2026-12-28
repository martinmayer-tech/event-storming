import type { Sticky } from "@event-storming/board-model";
import { memo, useId, useState } from "react";
import { SidePanel } from "./SidePanel";
import { isPivotal } from "./stickyStyles";
import { usePanelFocus } from "./usePanelFocus";

/** The label of a pivotal event whose text holds only white space. */
const UNTITLED = "Untitled";

/**
 * Picks the pivotal events and sorts them along the timeline: by x, then y, then id (ADR-0190).
 * The id breaks ties, so the order stays stable.
 */
export function sortPivotal(stickies: readonly Sticky[]): Sticky[] {
  return stickies
    .filter(isPivotal)
    .sort((a, b) => a.x - b.x || a.y - b.y || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

type PivotalPanelProps = {
  /** Every sticky on the canvas. The panel keeps the pivotal events. */
  stickies: readonly Sticky[];
  /** Centres the view on the chosen event. */
  onSelect(id: string): void;
};

/**
 * A dock button that opens the pivotal events in timeline order, so the group can jump between the
 * chapters of the story (ADR-0190). It renders again only when its props change.
 */
export const PivotalPanel = memo(function PivotalPanel({ stickies, onSelect }: PivotalPanelProps) {
  const panelId = useId();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const events = open ? sortPivotal(stickies) : [];

  return (
    <div className="pivotal-events">
      <button
        ref={focus.toggle}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Pivotal events
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
          <section id={panelId} aria-labelledby={headingId} className="pivotal-panel" onKeyDown={focus.handleKeyDown}>
            <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
              Pivotal events
            </h2>
            {events.length === 0 && <p>No pivotal events yet. Mark a domain event as pivotal from its edit menu.</p>}
            <ul aria-label="Pivotal events">
              {events.map((event) => (
                <li key={event.id}>
                  <button type="button" className="pivotal-event" onClick={() => onSelect(event.id)}>
                    {event.text.trim() === "" ? UNTITLED : event.text}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </SidePanel>
      )}
    </div>
  );
});
