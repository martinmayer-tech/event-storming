import type { Sticky } from "@event-storming/board-model";
import { useId, useState } from "react";

/** The label of a hotspot whose text holds only white space. */
const UNTITLED_HOTSPOT = "Untitled hotspot";

/**
 * Picks the hotspots and sorts them in reading order: by y, then x, then id.
 * The id breaks ties, so the order stays stable.
 */
export function sortHotspots(stickies: readonly Sticky[]): Sticky[] {
  return stickies
    .filter((sticky) => sticky.kind === "hotspot")
    .sort(
      (a, b) =>
        a.y - b.y || a.x - b.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
    );
}

type PainPointsPanelProps = {
  /** Every sticky on the canvas. The panel keeps the hotspots. */
  stickies: readonly Sticky[];
  /** Centres the view on the chosen hotspot. */
  onSelect(id: string): void;
};

/** A toolbar button that opens a list of every hotspot on the canvas. */
export function PainPointsPanel({ stickies, onSelect }: PainPointsPanelProps) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const hotspots = open ? sortHotspots(stickies) : [];

  return (
    <div className="pain-points">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Pain points
      </button>
      {open && (
        <section id={panelId} aria-label="Pain points panel" className="pain-points-panel">
          {hotspots.length === 0 && <p>No hotspots yet</p>}
          <ul aria-label="Pain points">
            {hotspots.map((hotspot) => (
              <li key={hotspot.id}>
                <button type="button" onClick={() => onSelect(hotspot.id)}>
                  {hotspot.text.trim() === "" ? UNTITLED_HOTSPOT : hotspot.text}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
