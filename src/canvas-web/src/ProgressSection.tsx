/** The walk-through progress of the Workshop panel: validated events and open hotspots (ADR-0191). */
import { useId } from "react";
import type { WorkshopSectionProps } from "./workshopSection";
import "./walkthrough.css";

export function ProgressSection(props: WorkshopSectionProps) {
  const headingId = useId();
  const barId = useId();
  let events = 0;
  let validated = 0;
  let hotspots = 0;
  let open = 0;
  for (const sticky of props.stickies) {
    if (sticky.kind === "domain-event") {
      events += 1;
      if (sticky.validated) validated += 1;
    } else if (sticky.kind === "hotspot") {
      hotspots += 1;
      if (!sticky.resolved) open += 1;
    }
  }
  return (
    <section aria-labelledby={headingId} className="walkthrough-progress">
      <h3 id={headingId}>Progress</h3>
      <p id={barId}>
        Validated events: {validated} of {events}
      </p>
      <progress aria-labelledby={barId} value={validated} max={Math.max(events, 1)} />
      <p>
        Open hotspots: {open} of {hotspots}
      </p>
    </section>
  );
}
