import { MAX_SCALE, MIN_SCALE } from "./viewport";

type ZoomControlsProps = {
  scale: number;
  /** False until the scene runs, so the buttons stay disabled. */
  ready: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  /** Shows every sticky. Without it the control shows no Fit button. */
  onFit?: () => void;
};

/** Absorbs rounding in the scale before it compares with a limit. */
const EPSILON = 1e-6;

/**
 * The floating zoom control of the board: minus, the zoom level as the reset button, plus, and Fit (ADR-0183).
 * The level button keeps the names "Reset view" and "Zoom level", which the keyboard and browser tests use.
 */
export function ZoomControls({
  scale,
  ready,
  onZoomIn,
  onZoomOut,
  onReset,
  onFit,
}: ZoomControlsProps) {
  const level = `${Math.round(scale * 100)}%`;
  return (
    <div role="group" aria-label="Zoom" className="zoom-controls board-float">
      <button
        type="button"
        className="zoom-step"
        aria-label="Zoom out"
        onClick={onZoomOut}
        disabled={!ready || scale <= MIN_SCALE + EPSILON}
      >
        <span aria-hidden="true">−</span>
      </button>
      <button
        type="button"
        className="zoom-level"
        aria-label={`Reset view, zoom level ${level}`}
        title="Reset view to 100%"
        onClick={onReset}
        disabled={!ready}
      >
        {level}
      </button>
      <button
        type="button"
        className="zoom-step"
        aria-label="Zoom in"
        onClick={onZoomIn}
        disabled={!ready || scale >= MAX_SCALE - EPSILON}
      >
        <span aria-hidden="true">+</span>
      </button>
      {onFit && (
        <button type="button" className="zoom-fit" aria-label="Fit all stickies" onClick={onFit} disabled={!ready}>
          Fit
        </button>
      )}
    </div>
  );
}
