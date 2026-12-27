import {
  PHASES,
  PHASE_LABELS,
  isPhase,
  phaseOf,
  type Phase,
} from "@event-storming/board-model";
import { useEffect, useState } from "react";
import type * as Y from "yjs";

/**
 * Reads the canvas phase and follows every change, local or remote.
 * It listens to document updates, so it never creates the canvas root.
 */
export function usePhase(doc: Y.Doc): Phase {
  const [phase, setPhaseState] = useState<Phase>(() => phaseOf(doc));
  useEffect(() => {
    const refresh = () => setPhaseState(phaseOf(doc));
    refresh();
    doc.on("update", refresh);
    return () => doc.off("update", refresh);
  }, [doc]);
  return phase;
}

type PhaseSelectProps = {
  id: string;
  value: Phase;
  /** True for a viewer, who sees the phase but cannot change it. */
  disabled: boolean;
  onChange(phase: Phase): void;
};

/**
 * The phase switch of the board top bar: one radio button per EventStorming phase, in PHASES order (ADR-0183).
 * Each radio covers its segment, so a click anywhere on the segment picks it, and the arrow keys move along.
 */
export function PhaseSelect({ id, value, disabled, onChange }: PhaseSelectProps) {
  return (
    <fieldset className="phase-switch es-segmented" disabled={disabled}>
      <legend className="visually-hidden">Phase</legend>
      {PHASES.map((phase) => (
        <label key={phase} className="segment" htmlFor={`${id}-${phase}`}>
          <input
            id={`${id}-${phase}`}
            type="radio"
            name={id}
            value={phase}
            checked={value === phase}
            onChange={(event) => {
              if (event.target.checked && isPhase(event.target.value)) {
                onChange(event.target.value);
              }
            }}
          />
          <span>{PHASE_LABELS[phase]}</span>
        </label>
      ))}
    </fieldset>
  );
}
