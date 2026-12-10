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

/** Picks the EventStorming phase of the canvas, in PHASES order. */
export function PhaseSelect({ id, value, disabled, onChange }: PhaseSelectProps) {
  return (
    <div className="phase-select">
      <label htmlFor={id}>Phase</label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          if (isPhase(event.target.value)) {
            onChange(event.target.value);
          }
        }}
      >
        {PHASES.map((phase) => (
          <option key={phase} value={phase}>
            {PHASE_LABELS[phase]}
          </option>
        ))}
      </select>
    </div>
  );
}
