import type { StickyKind } from "@event-storming/board-model";
import { useEffect, useId, type DragEvent } from "react";
import { KindSwatch } from "./KindSwatch";
import { KIND_DRAG_TYPE } from "./boardDrag";
import { KIND_GUIDES } from "./kindGuide";
import { STICKY_STYLES } from "./stickyStyles";
import { installTooltips } from "./tooltip";

/** Rail swatches draw at this share of the sticky size, so the widest kind fits the rail. */
const SWATCH_SCALE = 0.16;

/** The outline alpha of every sticky on the board (ADR-0177). The rail draws the same edge. */
const OUTLINE_OPACITY = 0.35;

type ToolRailProps = {
  /** The kinds of the current phase, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
  /** Adds a sticky of this kind at the centre of the view, for a click or a key press. */
  onAdd(kind: StickyKind): void;
  /** The kind that the empty board points to, marked as the place to start. */
  highlight?: StickyKind;
  /** True when the canvas holds its most stickies, so the rail adds none (ADR-0151). */
  disabled?: boolean;
};

/**
 * The tool rail of the board (ADR-0183). It offers the kinds of the current phase. A press adds a sticky
 * at the centre of the view, and a drag onto the board adds one where it drops. Each swatch has the
 * thin outline of the sticky it adds, and its name, so colour is never the only cue. Hover or keyboard
 * focus shows a guide to the kind to the right of the rail, and the button carries the same guide as
 * its description (ADR-0188).
 */
export function ToolRail({ kinds, onAdd, highlight, disabled = false }: ToolRailProps) {
  useEffect(() => installTooltips(), []);
  const guideId = useId();
  function handleDragStart(event: DragEvent<HTMLButtonElement>, kind: StickyKind): void {
    event.dataTransfer.setData(KIND_DRAG_TYPE, kind);
    event.dataTransfer.effectAllowed = "copy";
  }

  return (
    <nav aria-label="Sticky tools" className="tool-rail board-float">
      <ul>
        {kinds.map((kind) => (
          <li key={kind}>
            <button
              type="button"
              draggable={!disabled}
              disabled={disabled}
              className={kind === highlight ? "tool-rail-item tool-rail-highlight" : "tool-rail-item"}
              data-tooltip={KIND_GUIDES[kind]}
              data-tooltip-side="right"
              aria-describedby={`${guideId}-${kind}`}
              onClick={() => onAdd(kind)}
              onDragStart={(event) => handleDragStart(event, kind)}
            >
              <span className="tool-rail-cell" aria-hidden="true">
                <KindSwatch kind={kind} scale={SWATCH_SCALE} outlineOpacity={OUTLINE_OPACITY} />
              </span>
              <span>
                <span className="visually-hidden">Add</span> {STICKY_STYLES[kind].name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {/* The guides sit outside the list, so a search for a list item by its text never finds one. */}
      <div className="visually-hidden">
        {kinds.map((kind) => (
          <span key={kind} id={`${guideId}-${kind}`}>
            {KIND_GUIDES[kind]}
          </span>
        ))}
      </div>
    </nav>
  );
}
