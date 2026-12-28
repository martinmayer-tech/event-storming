import { useEffect, useId, useRef, useState } from "react";
import type * as Y from "yjs";
import { applyTemplate } from "@event-storming/board-model";
import {
  TUTORIAL_STEPS,
  isStepComplete,
  snapshotCanvas,
  type CanvasSnapshot,
  type TutorialEvent,
} from "./tutorial";
import { distinctEvents, type TutorialProgress, type TutorialProgressStore } from "./tutorialProgress";
import { SidePanel } from "./SidePanel";
import { usePanelFocus } from "./usePanelFocus";

type TutorialPanelProps = {
  doc: Y.Doc;
  /** True for a viewer, who reads the steps but cannot do them. */
  readOnly: boolean;
  /** Saves progress between reloads. Without it, progress lives in memory only. */
  progress?: TutorialProgressStore;
  /** Reads a message in the page's polite live region, which the page owns. */
  announce(message: string): void;
  /** The persons in the last presence push (ADR-0040). */
  people?: number;
  /** Every tutorial event of this page, oldest first. The panel counts those after the step began. */
  events?: readonly TutorialEvent[];
  /** True once a nearby browser received the learner's audio on this page (ADR-0043). */
  heard?: boolean;
  /** Opens or closes the panel from outside, as the empty board's tutorial button does (ADR-0183). */
  open?: boolean;
  /** Hears each open and close, when the page holds the open state. */
  onOpenChange?(open: boolean): void;
};

const NO_EVENTS: readonly TutorialEvent[] = [];

const LAST_STEP = TUTORIAL_STEPS.length - 1;

/** The step whose panel offers the Add milestones button. */
const SEED_STEP = "seed-milestones";

/** The Tutorial button and the panel it opens (REQ-003, ADR-0038). */
export function TutorialPanel({
  doc,
  readOnly,
  progress,
  announce,
  people = 0,
  events = NO_EVENTS,
  heard = false,
  open: openProp,
  onOpenChange,
}: TutorialPanelProps) {
  const panelId = useId();
  const headingId = useId();
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };
  const focus = usePanelFocus(open, () => setOpen(false));
  const [state, setState] = useState<TutorialProgress>(
    () => progress?.load() ?? { stepId: TUTORIAL_STEPS[0]!.id, start: snapshotCanvas(doc), events: [], heard: false },
  );
  const [current, setCurrent] = useState<CanvasSnapshot>(() => snapshotCanvas(doc));
  // Events stay in page memory, so a step counts only those after it began (ADR-0040).
  const [eventStart, setEventStart] = useState(events.length);
  const announcedStep = useRef<number | null>(null);
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const focusTitle = useRef(false);

  // The checks run only while the panel is open, so a closed panel costs nothing.
  useEffect(() => {
    if (!open) {
      return;
    }
    // A burst of updates, such as another person's drag, reads the canvas once a frame (ADR-0186).
    let frame = 0;
    const refresh = () => {
      frame = 0;
      setCurrent(snapshotCanvas(doc));
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(refresh);
    };
    refresh();
    doc.on("update", schedule);
    return () => {
      doc.off("update", schedule);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [open, doc]);

  // A trimmed server record holds no start stickies, so the step starts again from the canvas as it is now (ADR-0050).
  useEffect(() => {
    if (!open || !state.startTrimmed) {
      return;
    }
    const next = { stepId: state.stepId, start: snapshotCanvas(doc), events: state.events, heard: state.heard };
    setState(next);
    progress?.save(next);
  }, [open, state, doc, progress]);

  // Progress holds a step id, so new steps never move a saved step (ADR-0039).
  const stepIndex = Math.max(
    0,
    TUTORIAL_STEPS.findIndex((candidate) => candidate.id === state.stepId),
  );
  const step = TUTORIAL_STEPS[stepIndex]!;
  const checked = step.check !== undefined;
  // The saved actions plus the page events since the step began, so a reload keeps a finished step (ADR-0044).
  const stepEvents = distinctEvents([...state.events, ...events.slice(eventStart)]);
  const heardNow = heard || state.heard;
  const complete =
    !state.startTrimmed &&
    isStepComplete(step, current, state.start, {
      people,
      events: stepEvents,
      heard: heardNow,
    });

  // Names and heard only grow within a step, so a longer list or a new heard state is a change to save.
  useEffect(() => {
    if (stepEvents.length === state.events.length && heardNow === state.heard) {
      return;
    }
    const next = { ...state, events: stepEvents, heard: heardNow };
    setState(next);
    progress?.save(next);
  }, [stepEvents, heardNow, state, progress]);

  useEffect(() => {
    if (complete && announcedStep.current !== stepIndex) {
      announcedStep.current = stepIndex;
      announce(`Step complete: ${step.title}`);
    }
  }, [complete, stepIndex, step.title, announce]);

  useEffect(() => {
    if (focusTitle.current) {
      focusTitle.current = false;
      stepTitle.current?.focus();
    }
  }, [stepIndex]);

  function goTo(index: number): void {
    const target = TUTORIAL_STEPS[Math.min(Math.max(index, 0), LAST_STEP)]!;
    const next = { stepId: target.id, start: snapshotCanvas(doc), events: [], heard: heardNow };
    announcedStep.current = null;
    focusTitle.current = true;
    setState(next);
    setCurrent(next.start);
    setEventStart(events.length);
    progress?.save(next);
  }

  function handleNext(): void {
    if (stepIndex === LAST_STEP) {
      setOpen(false);
      focus.toggle.current?.focus();
      return;
    }
    goTo(stepIndex + 1);
  }

  // The seed writes the milestones in one transaction, so one undo removes them all.
  function handleAddMilestones(): void {
    try {
      applyTemplate(doc, "big-picture", { milestonesOnly: true });
      announce("Milestones added: four pivotal domain events");
    } catch {
      announce("The board has no room for the milestones");
    }
  }

  const nextLabel = stepIndex === 0 ? "Start" : stepIndex === LAST_STEP ? "Finish" : "Next";

  return (
    <div className="tutorial">
      <button
        ref={focus.toggle}
        type="button"
        className="tutorial-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        Tutorial
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
        <section
          id={panelId}
          className="tutorial-panel"
          aria-labelledby={headingId}
          onKeyDown={focus.handleKeyDown}
        >
          <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
            Tutorial
          </h2>
          <p className="tutorial-section" data-testid="tutorial-section">
            {step.section}
          </p>
          <p className="tutorial-count">
            Step {stepIndex + 1} of {TUTORIAL_STEPS.length}
          </p>
          <h3 ref={stepTitle} tabIndex={-1}>
            {step.title}
          </h3>
          <p>{step.body}</p>
          {stepIndex === 0 && (
            <p>
              Read the method at{" "}
              <a href="https://www.eventstorming.com/" target="_blank" rel="noreferrer">
                eventstorming.com
              </a>
              .
            </p>
          )}
          {step.id === SEED_STEP && !readOnly && !complete && (
            <p>
              <button type="button" onClick={handleAddMilestones}>
                Add milestones
              </button>
            </p>
          )}
          {readOnly && (
            <p className="tutorial-note">
              You can only view this canvas. Open a new canvas to do the steps.{" "}
              <a href="/new">Open a new canvas</a>
            </p>
          )}
          {checked && (
            <p className={complete ? "tutorial-state tutorial-done" : "tutorial-state"}>
              <span aria-hidden="true">{complete ? "✓ " : "○ "}</span>
              {complete ? "Step complete" : "Not done yet"}
            </p>
          )}
          <div className="tutorial-controls">
            {stepIndex > 0 && (
              <button type="button" onClick={() => goTo(stepIndex - 1)}>
                Back
              </button>
            )}
            <button type="button" onClick={handleNext} disabled={checked && !complete}>
              {nextLabel}
            </button>
            {checked && !complete && (
              <button type="button" onClick={() => goTo(stepIndex + 1)}>
                Skip step
              </button>
            )}
            {stepIndex > 0 && (
              <button type="button" onClick={() => goTo(0)}>
                Restart
              </button>
            )}
          </div>
        </section>
        </SidePanel>
      )}
    </div>
  );
}
