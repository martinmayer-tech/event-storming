import type { StickyKind } from "@event-storming/board-model";
import { STICKY_STYLES } from "./stickyStyles";

/** Swatches draw at one tenth of the sticky size. */
const SWATCH_SCALE = 0.1;

type KindLegendProps = {
  /** The kinds of the current phase, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
};

/** Names each offered sticky kind with a swatch of its colour and shape. */
export function KindLegend({ kinds }: KindLegendProps) {
  return (
    <ul aria-label="Legend" className="kind-legend">
      {kinds.map((kind) => {
        const style = STICKY_STYLES[kind];
        return (
          <li key={kind}>
            <span aria-hidden="true" className="legend-cell">
              <span
                className="legend-swatch"
                style={{
                  background: style.fill,
                  width: style.width * SWATCH_SCALE,
                  height: style.height * SWATCH_SCALE,
                  transform: `rotate(${style.rotation}deg)`,
                }}
              />
            </span>
            {style.name}
          </li>
        );
      })}
    </ul>
  );
}
