import type { StickyKind } from "@event-storming/board-model";
import { KindSwatch } from "./KindSwatch";
import { STICKY_STYLES } from "./stickyStyles";

/** Swatches draw at one tenth of the sticky size. */
const SWATCH_SCALE = 0.1;

type KindLegendProps = {
  /** The kinds of the current workshop format, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
};

/** Names each offered sticky kind with a swatch of its colour and shape. */
export function KindLegend({ kinds }: KindLegendProps) {
  return (
    <ul aria-label="Legend" className="kind-legend">
      {kinds.map((kind) => (
        <li key={kind}>
          <span aria-hidden="true" className="legend-cell">
            <KindSwatch kind={kind} scale={SWATCH_SCALE} className="legend-swatch" />
          </span>
          {STICKY_STYLES[kind].name}
        </li>
      ))}
    </ul>
  );
}
