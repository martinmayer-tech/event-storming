/** The strip in the top bar that shows everyone the workshop step and the timer (ADR-0191). */
import "./facilitator.css";
import { WORKSHOP_STEPS, setStep, type WorkshopStep } from "@event-storming/board-model";
import { memo, useEffect, useRef, useState } from "react";
import type * as Y from "yjs";
import type { SelfInfo } from "./session";
import { isFacilitator, type FollowState } from "./workshopSection";
import type { WorkshopData } from "./workshopStore";

export type WorkshopStripProps = {
  doc: Y.Doc;
  data: WorkshopData;
  self: SelfInfo | null;
  follow: FollowState;
  announce(message: string): void;
};

/** The words a screen reader hears for a step dot. */
function stepLabel(index: number): string {
  const step = WORKSHOP_STEPS[index];
  return step ? `Step ${index + 1}: ${step.name}` : "";
}

/** The seconds left on a timer that ends at `endsAt`, rounded up, and never below zero. */
function secondsLeft(endsAt: number): number {
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

/** Formats seconds as mm:ss. */
function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

/**
 * The countdown. It lives in its own memo child, so only this part renders each second. Its
 * interval runs only while time remains. The parent keys it by the end time, so a new timer starts fresh.
 */
const StripTimer = memo(function StripTimer({ endsAt, announce }: { endsAt: number; announce(message: string): void }) {
  const [left, setLeft] = useState(() => secondsLeft(endsAt));
  const announced = useRef<number | null>(null);
  useEffect(() => {
    if (secondsLeft(endsAt) === 0) return;
    const interval = setInterval(() => {
      const next = secondsLeft(endsAt);
      setLeft(next);
      if (next === 0) {
        clearInterval(interval);
        if (announced.current !== endsAt) {
          announced.current = endsAt;
          announce("Time is up");
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [endsAt, announce]);
  if (left === 0) return <span className="workshop-strip-timer workshop-strip-timer-done">Time is up</span>;
  return <span className="workshop-strip-timer">{formatClock(left)} left</span>;
});

export function WorkshopStrip({ doc, data, self, follow, announce }: WorkshopStripProps) {
  const facilitator = isFacilitator(self);
  const current = data.state.step;
  const currentIndex = current === null ? -1 : WORKSHOP_STEPS.findIndex((step) => step.id === current);
  const choose = (step: WorkshopStep, index: number) => {
    setStep(doc, step);
    announce(`Workshop at ${stepLabel(index)}`);
  };
  return (
    <div role="group" aria-label="Workshop steps" className="workshop-strip">
      <span className="workshop-strip-dots">
        {WORKSHOP_STEPS.map((step, index) => {
          const isCurrent = index === currentIndex;
          const className = isCurrent ? "workshop-strip-dot workshop-strip-dot-current" : "workshop-strip-dot";
          const label = <span className="visually-hidden">{stepLabel(index)}</span>;
          return facilitator ? (
            <button
              key={step.id}
              type="button"
              className={className}
              title={step.hint}
              aria-current={isCurrent ? "step" : undefined}
              onClick={() => choose(step.id, index)}
            >
              {label}
            </button>
          ) : (
            <span key={step.id} className={className} title={step.hint} aria-current={isCurrent ? "step" : undefined}>
              {label}
            </span>
          );
        })}
      </span>
      <span className="workshop-strip-name">{currentIndex < 0 ? "No step set" : WORKSHOP_STEPS[currentIndex]?.name}</span>
      {data.state.timer && <StripTimer key={data.state.timer.endsAt} endsAt={data.state.timer.endsAt} announce={announce} />}
      {follow.following && follow.narratorName !== null && (
        <span className="workshop-strip-follow">
          <span>Following {follow.narratorName}</span>
          <button type="button" className="es-button es-button-secondary es-button-small" onClick={follow.stop}>
            Stop following
          </button>
        </span>
      )}
      {!follow.following && follow.narratorName !== null && (
        <button type="button" className="es-button es-button-secondary es-button-small" onClick={follow.resume}>
          Follow {follow.narratorName}
        </button>
      )}
    </div>
  );
}
