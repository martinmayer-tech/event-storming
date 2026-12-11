import { useEffect, useId, useRef, useState } from "react";
import type * as Y from "yjs";
import {
  TUTORIAL_STEPS,
  isStepComplete,
  snapshotCanvas,
  type CanvasSnapshot,
} from "./tutorial";
import type { TutorialProgress, TutorialProgressStore } from "./tutorialProgress";
import { usePanelFocus } from "./usePanelFocus";

type TutorialPanelProps = {
  doc: Y.Doc;
  /** True for a viewer, who reads the steps but cannot do them. */
  readOnly: boolean;
  /** Saves progress between reloads. Without it, progress lives in memory only. */
  progress?: TutorialProgressStore;
};

const LAST_STEP = TUTORIAL_STEPS.length - 1;

/** The Tutorial button and the panel it opens (REQ-003, ADR-0038). */
export function TutorialPanel({ doc, readOnly, progress }: TutorialPanelProps) {
  const panelId = useId();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const [state, setState] = useState<TutorialProgress>(
    () => progress?.load() ?? { step: 0, start: snapshotCanvas(doc) },
  );
  const [current, setCurrent] = useState<CanvasSnapshot>(() => snapshotCanvas(doc));
  const [announcement, setAnnouncement] = useState("");
  const announcedStep = useRef<number | null>(null);
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const focusTitle = useRef(false);

  // The checks run only while the panel is open, so a closed panel costs nothing.
  useEffect(() => {
    if (!open) {
      return;
    }
    const refresh = () => setCurrent(snapshotCanvas(doc));
    refresh();
    doc.on("update", refresh);
    return () => doc.off("update", refresh);
  }, [open, doc]);

  const step = TUTORIAL_STEPS[state.step] ?? TUTORIAL_STEPS[0]!;
  const checked = step.check !== undefined;
  const complete = isStepComplete(step, current, state.start);

  useEffect(() => {
    if (complete && announcedStep.current !== state.step) {
      announcedStep.current = state.step;
      setAnnouncement(`Step complete: ${step.title}`);
    }
  }, [complete, state.step, step.title]);

  useEffect(() => {
    if (focusTitle.current) {
      focusTitle.current = false;
      stepTitle.current?.focus();
    }
  }, [state.step]);

  function goTo(index: number): void {
    const next = { step: Math.min(Math.max(index, 0), LAST_STEP), start: snapshotCanvas(doc) };
    announcedStep.current = null;
    setAnnouncement("");
    focusTitle.current = true;
    setState(next);
    setCurrent(next.start);
    progress?.save(next);
  }

  function handleNext(): void {
    if (state.step === LAST_STEP) {
      setOpen(false);
      focus.toggle.current?.focus();
      return;
    }
    goTo(state.step + 1);
  }

  const nextLabel = state.step === 0 ? "Start" : state.step === LAST_STEP ? "Finish" : "Next";

  return (
    <div className="tutorial">
      <button
        ref={focus.toggle}
        type="button"
        className="tutorial-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((shown) => !shown)}
      >
        Tutorial
      </button>
      {open && (
        <section
          id={panelId}
          className="tutorial-panel"
          aria-labelledby={headingId}
          onKeyDown={focus.handleKeyDown}
        >
          <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
            Tutorial
          </h2>
          <p className="tutorial-count">
            Step {state.step + 1} of {TUTORIAL_STEPS.length}
          </p>
          <h3 ref={stepTitle} tabIndex={-1}>
            {step.title}
          </h3>
          <p>{step.body}</p>
          {state.step === 0 && (
            <p>
              Read the method at{" "}
              <a href="https://www.eventstorming.com/" target="_blank" rel="noreferrer">
                eventstorming.com
              </a>
              .
            </p>
          )}
          {readOnly && (
            <p className="tutorial-note">
              You can only view this canvas. Open a new canvas to do the steps.{" "}
              <a href="/">Open a new canvas</a>
            </p>
          )}
          {checked && (
            <p className={complete ? "tutorial-state tutorial-done" : "tutorial-state"}>
              <span aria-hidden="true">{complete ? "✓ " : "○ "}</span>
              {complete ? "Step complete" : "Not done yet"}
            </p>
          )}
          <div className="tutorial-controls">
            {state.step > 0 && (
              <button type="button" onClick={() => goTo(state.step - 1)}>
                Back
              </button>
            )}
            <button type="button" onClick={handleNext} disabled={checked && !complete}>
              {nextLabel}
            </button>
            {checked && !complete && (
              <button type="button" onClick={() => goTo(state.step + 1)}>
                Skip step
              </button>
            )}
            {state.step > 0 && (
              <button type="button" onClick={() => goTo(0)}>
                Restart
              </button>
            )}
          </div>
        </section>
      )}
      {/* A polite live region with no status role, so the connection status stays the only one. */}
      <div aria-live="polite" className="visually-hidden" data-testid="tutorial-live">
        {announcement}
      </div>
    </div>
  );
}
