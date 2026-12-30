/**
 * The Guide dock button and its panel (ADR-0207). The panel leads people through the current
 * workshop format: its grammar legend, its steps, the hints the board data gives, and the next format
 * once every step is done. Only a person's press switches the format.
 */
import {
  FORMAT_GRAMMAR,
  FORMAT_GRAMMAR_TEXT,
  FORMAT_LABELS,
  setGuideStepDone,
  type Format,
  type FormatGuide,
  type GuideStepState,
} from "@event-storming/board-model";
import { memo, useId, useState } from "react";
import type * as Y from "yjs";
import { Icon } from "./Icon";
import { KindSwatch } from "./KindSwatch";
import { SidePanel } from "./SidePanel";
import { STICKY_STYLES } from "./stickyStyles";
import { usePanelFocus } from "./usePanelFocus";
import "./guide.css";

/** Swatches draw at one tenth of the sticky size, as in the kind legend. */
const SWATCH_SCALE = 0.1;

/** "2 of 6 steps done". */
export function progressText(guide: FormatGuide): string {
  return `${guide.done} of ${guide.steps.length} ${guide.steps.length === 1 ? "step" : "steps"} done`;
}

type GrammarLegendProps = { format: Format };

/**
 * The grammar of a format as an ordered list of kinds with their swatches (ADR-0207). Arrows between
 * the items are drawn by CSS and hidden from screen readers, which hear the list order instead.
 */
export function GrammarLegend({ format }: GrammarLegendProps) {
  const descriptionId = useId();
  return (
    <>
      <ol aria-label={`${FORMAT_LABELS[format]} grammar`} aria-describedby={descriptionId} className="grammar-legend">
        {FORMAT_GRAMMAR[format].map((group, index) => (
          <li key={`${index}-${group.join("-")}`}>
            {group.map((kind, at) => (
              <span key={kind} className="grammar-kind">
                {at > 0 && <span className="grammar-or"> or </span>}
                <span aria-hidden="true" className="legend-cell">
                  <KindSwatch kind={kind} scale={SWATCH_SCALE} className="legend-swatch" />
                </span>
                {STICKY_STYLES[kind].name}
              </span>
            ))}
          </li>
        ))}
      </ol>
      <p id={descriptionId} className="grammar-text">
        {FORMAT_GRAMMAR_TEXT[format]}
      </p>
    </>
  );
}

function stateWord(step: GuideStepState): string {
  if (step.met) return "Met";
  if (step.ticked) return "Ticked";
  return "To do";
}

type GuidePanelProps = {
  doc: Y.Doc;
  guide: FormatGuide;
  /** True for a viewer, who changes nothing. */
  readOnly: boolean;
  /** True for the owner, who may tick a step done. */
  facilitator: boolean;
  /** Switches the format. Called only from the next format button. */
  onFormat(format: Format): void;
  /** Writes a line to the page's polite live region. */
  announce(message: string): void;
};

export const GuidePanel = memo(function GuidePanel({ doc, guide, readOnly, facilitator, onFormat, announce }: GuidePanelProps) {
  const panelId = useId();
  const headingId = useId();
  const countId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const canTick = facilitator && !readOnly;
  const progress = progressText(guide);

  return (
    <div className="guide">
      <button
        ref={focus.toggle}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-describedby={countId}
        onClick={() => setOpen((value) => !value)}
      >
        Guide
        <span aria-hidden="true" className={guide.complete ? "guide-count guide-count-done" : "guide-count"}>
          {guide.done}/{guide.steps.length}
        </span>
      </button>
      {/* A hidden description still names the progress, and a reading pass skips it. */}
      <span id={countId} hidden>
        {guide.label}, {progress}
      </span>
      {open && (
        <SidePanel onClose={focus.dismiss}>
          <section id={panelId} aria-labelledby={headingId} className="guide-panel" onKeyDown={focus.handleKeyDown}>
            <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
              {guide.label} guide
            </h2>
            <p className="guide-progress">{progress}</p>
            {guide.next !== null && (
              <div className="guide-next">
                <p>
                  You have finished every {guide.label} step. {FORMAT_LABELS[guide.next]} comes next.
                </p>
                {!readOnly && (
                  <button
                    type="button"
                    className="es-button es-button-primary"
                    onClick={() => {
                      const next = guide.next;
                      if (next === null) return;
                      onFormat(next);
                      announce(`Switched the workshop format to ${FORMAT_LABELS[next]}`);
                    }}
                  >
                    Switch to {FORMAT_LABELS[guide.next]}
                  </button>
                )}
              </div>
            )}
            {guide.complete && guide.next === null && <p className="guide-next">You have finished every step of the last format.</p>}
            <h3>Grammar</h3>
            <GrammarLegend format={guide.format} />
            <h3>Steps</h3>
            <ol aria-label={`${guide.label} steps`} className="guide-steps">
              {guide.steps.map((step) => (
                <li key={step.id} className="guide-step">
                  <span className={step.done ? "guide-status guide-status-done" : "guide-status"}>
                    <Icon name={step.done ? "check" : "close"} size={16} />
                    {stateWord(step)}
                  </span>{" "}
                  <span className="guide-step-text">
                    <strong>{step.name}</strong>{" "}
                    <span className="guide-step-hint">{step.hint}</span>
                    {canTick && !step.met && (
                      <label className="guide-tick">
                        <input
                          type="checkbox"
                          checked={step.ticked}
                          onChange={(event) => {
                            const done = event.currentTarget.checked;
                            setGuideStepDone(doc, step.id, done);
                            announce(done ? `Ticked ${step.name} done` : `Cleared the tick of ${step.name}`);
                          }}
                        />
                        Mark done
                      </label>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            <h3>Hints</h3>
            {guide.hints.length === 0 ? (
              <p className="guide-hints-empty">The board shows no gaps for this format.</p>
            ) : (
              <ul aria-label={`${guide.label} hints`} className="guide-hints">
                {guide.hints.map((hint) => (
                  <li key={hint.id}>
                    <Icon name="warning" size={16} />
                    {hint.text}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </SidePanel>
      )}
    </div>
  );
});
