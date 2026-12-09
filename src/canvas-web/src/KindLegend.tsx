import { STICKY_KINDS } from "@event-storming/board-model";
import { STICKY_STYLES } from "./stickyStyles";

/** Swatches draw at one tenth of the sticky size. */
const SWATCH_SCALE = 0.1;

/** Names each sticky kind with a swatch of its colour and shape. */
export function KindLegend() {
  return (
    <ul aria-label="Legend" className="kind-legend">
      {STICKY_KINDS.map((kind) => {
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
