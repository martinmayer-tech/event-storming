import type { Sticky, StickyKind } from "@event-storming/board-model";
import { memo, useId, useState, type ReactNode } from "react";
import { KindSwatch } from "./KindSwatch";
import { SidePanel } from "./SidePanel";
import { STICKY_STYLES } from "./stickyStyles";
import { usePanelFocus } from "./usePanelFocus";

/** The label of a pain point whose text holds only white space. */
const UNTITLED = "Untitled";

/** The kinds the panel lists: problems and opportunities, as the book pairs them (ADR-0188). */
const PAIN_POINT_KINDS: readonly StickyKind[] = ["hotspot", "opportunity"];

/** Pain point swatches draw at one tenth of the sticky size, as the legend does. */
const SWATCH_SCALE = 0.1;

/**
 * Picks the hotspots and opportunities and sorts them in reading order: by y, then x, then id.
 * The id breaks ties, so the order stays stable.
 */
export function sortHotspots(stickies: readonly Sticky[]): Sticky[] {
  return stickies
    .filter((sticky) => PAIN_POINT_KINDS.includes(sticky.kind))
    .sort(
      (a, b) =>
        a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}

type PainPointsPanelProps = {
  /** Every sticky on the canvas. The panel keeps the hotspots and opportunities. */
  stickies: readonly Sticky[];
  /** Centres the view on the chosen hotspot. */
  onSelect(id: string): void;
  /** The lines above the list, such as the vote state and the open count (ADR-0191). */
  header?: ReactNode;
  /** The controls after each item, such as its vote and resolve buttons (ADR-0191). */
  itemExtras?: (sticky: Sticky) => ReactNode;
  /** Orders the list, as a revealed vote ranks it (ADR-0191). */
  order?: (list: readonly Sticky[]) => Sticky[];
};

/** A toolbar button that opens a list of every hotspot and opportunity on the canvas. It renders again only when its props change. */
export const PainPointsPanel = memo(function PainPointsPanel({ stickies, onSelect, header, itemExtras, order }: PainPointsPanelProps) {
  const panelId = useId();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const sorted = open ? sortHotspots(stickies) : [];
  const hotspots = order ? order(sorted) : sorted;

  return (
    <div className="pain-points">
      <button
        ref={focus.toggle}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Pain points
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
        <section
          id={panelId}
          aria-labelledby={headingId}
          className="pain-points-panel"
          onKeyDown={focus.handleKeyDown}
        >
          <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
            Pain points
          </h2>
          {header}
          {hotspots.length === 0 && <p>No hotspots or opportunities yet</p>}
          <ul aria-label="Pain points">
            {hotspots.map((hotspot) => (
              <li key={hotspot.id}>
                <button type="button" className="pain-point" onClick={() => onSelect(hotspot.id)}>
                  <span aria-hidden="true" className="legend-cell">
                    <KindSwatch kind={hotspot.kind} scale={SWATCH_SCALE} className="legend-swatch" />
                  </span>
                  <span className="pain-point-kind">{STICKY_STYLES[hotspot.kind].name}:</span>{" "}
                  {hotspot.text.trim() === "" ? UNTITLED : hotspot.text}
                </button>
                {itemExtras?.(hotspot)}
              </li>
            ))}
          </ul>
        </section>
        </SidePanel>
      )}
    </div>
  );
});
