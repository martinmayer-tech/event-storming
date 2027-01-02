import { useEffect } from "react";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { installTooltips } from "./tooltip";
import { MAX_SCALE, MIN_SCALE } from "./viewport";

type ZoomControlsProps = {
  scale: number;
  /** False until the scene runs, so the buttons stay disabled. */
  ready: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  /** Shows the whole board. Without it the control shows no Zoom to fit button. */
  onFit?: () => void;
  /** Whether the minimap shows. Without onToggleMinimap the control shows no Minimap button (ADR-0247). */
  minimapShown?: boolean;
  onToggleMinimap?: () => void;
};

/** Absorbs rounding in the scale before it compares with a limit. */
const EPSILON = 1e-6;

/**
 * The floating zoom control of the board: minus, the zoom level as the reset button, plus, Zoom to fit, and
 * the minimap toggle (ADR-0183, ADR-0247).
 * The level button keeps the names "Reset view" and "Zoom level", which the keyboard and browser tests use.
 */
export function ZoomControls({
  scale,
  ready,
  onZoomIn,
  onZoomOut,
  onReset,
  onFit,
  minimapShown = false,
  onToggleMinimap,
}: ZoomControlsProps) {
  const level = `${Math.round(scale * 100)}%`;
  useEffect(() => installTooltips(), []);
  return (
    <div role="group" aria-label="Zoom" className="zoom-controls board-float">
      <button
        type="button"
        className="zoom-step"
        aria-label="Zoom out"
        data-tooltip="Zoom out"
        onClick={onZoomOut}
        disabled={!ready || scale <= MIN_SCALE + EPSILON}
      >
        <Icon name="minus" />
      </button>
      <button
        type="button"
        className="zoom-level"
        aria-label={`Reset view, zoom level ${level}`}
        data-tooltip="Reset view to 100%"
        onClick={onReset}
        disabled={!ready}
      >
        {level}
      </button>
      <button
        type="button"
        className="zoom-step"
        aria-label="Zoom in"
        data-tooltip="Zoom in"
        onClick={onZoomIn}
        disabled={!ready || scale >= MAX_SCALE - EPSILON}
      >
        <Icon name="plus" />
      </button>
      {onFit && (
        <IconButton icon="fit" label="Zoom to fit" className="zoom-fit" onClick={onFit} disabled={!ready} />
      )}
      {onToggleMinimap && (
        <IconButton
          icon="map"
          label="Minimap"
          className="zoom-fit"
          aria-pressed={minimapShown}
          onClick={onToggleMinimap}
          disabled={!ready}
        />
      )}
    </div>
  );
}
