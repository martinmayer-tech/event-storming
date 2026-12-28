/** The facilitator controls of the Workshop panel: the steps, the timer, follow-me, and the hotspot hold (ADR-0191). */
import "./facilitator.css";
import {
  WORKSHOP_STEPS,
  extendTimer,
  hotspotsHeld,
  setHoldHotspots,
  setNarrator,
  setStep,
  startTimer,
  stopTimer,
  type WorkshopStep,
} from "@event-storming/board-model";
import { useId, useState } from "react";
import { isFacilitator, type WorkshopSectionProps } from "./workshopSection";

const DEFAULT_MINUTES = 10;
const MAX_MINUTES = 120;

function stepName(step: WorkshopStep | null): string {
  return WORKSHOP_STEPS.find((entry) => entry.id === step)?.name ?? "No step set";
}

export function FacilitatorControls({ doc, data, self, readOnly, announce }: WorkshopSectionProps) {
  const headingId = useId();
  const minutesId = useId();
  const [minutes, setMinutes] = useState(String(DEFAULT_MINUTES));
  const { step, timer, holdHotspots, narrator } = data.state;
  const held = hotspotsHeld(data.state);

  if (!isFacilitator(self) || readOnly || self === null) {
    return (
      <section aria-labelledby={headingId} className="facilitator-controls">
        <h3 id={headingId}>Facilitation</h3>
        <p>{step === null ? "No step set" : `Step: ${stepName(step)}`}</p>
        {held && <p className="facilitator-note">The facilitator holds hotspots until the problems step.</p>}
      </section>
    );
  }

  const index = step === null ? -1 : WORKSHOP_STEPS.findIndex((entry) => entry.id === step);
  const next = WORKSHOP_STEPS[index + 1];
  const chooseStep = (id: WorkshopStep) => {
    setStep(doc, id);
    announce(`Workshop at ${stepName(id)}`);
  };
  const parsed = Number(minutes);
  const minutesValid = Number.isInteger(parsed) && parsed >= 1 && parsed <= MAX_MINUTES;
  const narrating = narrator === self.id;

  return (
    <section aria-labelledby={headingId} className="facilitator-controls">
      <h3 id={headingId}>Facilitation</h3>
      <fieldset className="es-choices facilitator-steps">
        <legend>Step</legend>
        {WORKSHOP_STEPS.map((entry) => (
          <label key={entry.id} className="es-choice" title={entry.hint}>
            <input
              type="radio"
              name={`${headingId}-step`}
              checked={step === entry.id}
              onChange={() => chooseStep(entry.id)}
            />
            {entry.name}
          </label>
        ))}
      </fieldset>
      <button
        type="button"
        className="es-button es-button-primary"
        disabled={next === undefined}
        onClick={() => next && chooseStep(next.id)}
      >
        Next step
      </button>
      <div className="facilitator-timer">
        <div className="es-field">
          <label htmlFor={minutesId}>Timer minutes</label>
          <input
            id={minutesId}
            className="es-input"
            type="number"
            min={1}
            max={MAX_MINUTES}
            value={minutes}
            aria-invalid={minutesValid ? undefined : true}
            onChange={(event) => setMinutes(event.target.value)}
          />
        </div>
        <div className="facilitator-row">
          <button
            type="button"
            className="es-button es-button-secondary"
            disabled={!minutesValid}
            onClick={() => {
              startTimer(doc, parsed * 60);
              announce(`Timer started for ${parsed} ${parsed === 1 ? "minute" : "minutes"}`);
            }}
          >
            Start timer
          </button>
          {timer && (
            <>
              <button
                type="button"
                className="es-button es-button-secondary"
                onClick={() => {
                  extendTimer(doc, 60);
                  announce("Added a minute to the timer");
                }}
              >
                Add a minute
              </button>
              <button
                type="button"
                className="es-button es-button-secondary"
                onClick={() => {
                  stopTimer(doc);
                  announce("Timer stopped");
                }}
              >
                Stop timer
              </button>
            </>
          )}
        </div>
      </div>
      <button
        type="button"
        className="es-button es-button-secondary"
        aria-pressed={narrating}
        onClick={() => {
          setNarrator(doc, narrating ? null : self.id);
          announce(narrating ? "Follow-me ended" : "Everyone now follows your view");
        }}
      >
        Follow me
      </button>
      <label className="facilitator-check">
        <input
          type="checkbox"
          checked={holdHotspots}
          onChange={(event) => {
            setHoldHotspots(doc, event.target.checked);
            announce(event.target.checked ? "Hotspots held until the problems step" : "Anyone may add hotspots");
          }}
        />
        Hold hotspots until the problems step
      </label>
    </section>
  );
}
