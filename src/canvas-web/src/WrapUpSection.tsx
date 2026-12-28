/** The Wrap-up check section of the Workshop panel (ADR-0193): the book's end-of-session checklist, in our own words. */
import { WRAP_UP_EVENTS_MAX, WRAP_UP_EVENTS_MIN, setAskedMissing } from "@event-storming/board-model";
import { useId, type ReactNode } from "react";
import { Icon } from "./Icon";
import { isFacilitator, type WorkshopSectionProps } from "./workshopSection";
import "./wrap-up.css";

const ASKED_MISSING = "Someone asked the room “What is missing?”";

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/** One row of the checklist. The word and the icon carry the state, so colour is never the only sign. */
function Row({ met, children }: { met: boolean; children: ReactNode }) {
  return (
    <li className="wrap-up-row">
      <span className={met ? "wrap-up-status wrap-up-met" : "wrap-up-status"}>
        <Icon name={met ? "check" : "close"} size={16} />
        {met ? "Met" : "Not met"}
      </span>
      {children}
    </li>
  );
}

export function WrapUpSection(props: WorkshopSectionProps) {
  const headingId = useId();
  const { stickies, data, self, readOnly, doc, announce } = props;
  let events = 0;
  let hotspots = 0;
  let systems = 0;
  for (const sticky of stickies) {
    if (sticky.kind === "domain-event") events += 1;
    else if (sticky.kind === "hotspot") hotspots += 1;
    else if (sticky.kind === "external-system") systems += 1;
  }
  const eventsMet = events >= WRAP_UP_EVENTS_MIN && events <= WRAP_UP_EVENTS_MAX;
  const asked = data.state.askedMissing;
  const canTick = isFacilitator(self) && !readOnly;
  return (
    <section aria-labelledby={headingId} className="wrap-up-check">
      <h3 id={headingId}>Wrap-up check</h3>
      <p className="wrap-up-intro">Before the session ends, check that the board tells the whole story.</p>
      <ul aria-label="Wrap-up checklist" className="wrap-up-list">
        <Row met={eventsMet}>
          <span>
            {plural(events, "event", "events")}, the target is {WRAP_UP_EVENTS_MIN} to {WRAP_UP_EVENTS_MAX}
          </span>
        </Row>
        <Row met={hotspots > 0}>
          <span>{plural(hotspots, "hotspot", "hotspots")} marked</span>
        </Row>
        <Row met={systems > 0}>
          <span>{plural(systems, "external system", "external systems")} shown</span>
        </Row>
        <Row met={asked}>
          {canTick ? (
            <label>
              <input
                type="checkbox"
                checked={asked}
                onChange={(event) => {
                  const next = event.currentTarget.checked;
                  setAskedMissing(doc, next);
                  announce(next ? "Ticked the question of what is missing" : "Cleared the question of what is missing");
                }}
              />
              {ASKED_MISSING}
            </label>
          ) : (
            <span>{ASKED_MISSING}</span>
          )}
        </Row>
      </ul>
    </section>
  );
}
