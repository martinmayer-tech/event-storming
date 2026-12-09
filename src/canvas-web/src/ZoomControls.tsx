import { MAX_SCALE, MIN_SCALE } from "./viewport";

type ZoomControlsProps = {
  scale: number;
  /** False until the scene runs, so the buttons stay disabled. */
  ready: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
};

/** Absorbs rounding in the scale before it compares with a limit. */
const EPSILON = 1e-6;

/** The zoom buttons and the readout of the current zoom level. */
export function ZoomControls({
  scale,
  ready,
  onZoomIn,
  onZoomOut,
  onReset,
}: ZoomControlsProps) {
  return (
    <div role="group" aria-label="Zoom" className="zoom-controls">
      <button
        type="button"
        onClick={onZoomOut}
        disabled={!ready || scale <= MIN_SCALE + EPSILON}
      >
        Zoom out
      </button>
      <button
        type="button"
        onClick={onZoomIn}
        disabled={!ready || scale >= MAX_SCALE - EPSILON}
      >
        Zoom in
      </button>
      <button type="button" onClick={onReset} disabled={!ready}>
        Reset view
      </button>
      {/* Role note keeps the connection line as the only status role. */}
      <output role="note" aria-label="Zoom level">{`${Math.round(scale * 100)}%`}</output>
    </div>
  );
}
