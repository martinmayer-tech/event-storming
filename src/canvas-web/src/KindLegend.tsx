import type { StickyKind } from "@event-storming/board-model";
import {
  STICKY_STYLES,
  STICKY_TEXT_COLOUR,
  outlinePoints,
} from "./stickyStyles";

/** Swatches draw at one tenth of the sticky size. */
const SWATCH_SCALE = 0.1;

type KindLegendProps = {
  /** The kinds of the current phase, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
};

/** Scales an outline to swatch size as an SVG `points` value. */
function swatchPoints(points: readonly number[]): string {
  const pairs: string[] = [];
  for (let index = 0; index < points.length; index += 2) {
    const x = Number(((points[index] as number) * SWATCH_SCALE).toFixed(2));
    const y = Number(((points[index + 1] as number) * SWATCH_SCALE).toFixed(2));
    pairs.push(`${x},${y}`);
  }
  return pairs.join(" ");
}

/** Names each offered sticky kind with a swatch of its colour and shape. */
export function KindLegend({ kinds }: KindLegendProps) {
  return (
    <ul aria-label="Legend" className="kind-legend">
      {kinds.map((kind) => {
        const style = STICKY_STYLES[kind];
        const width = Number((style.width * SWATCH_SCALE).toFixed(2));
        const height = Number((style.height * SWATCH_SCALE).toFixed(2));
        return (
          <li key={kind}>
            <span aria-hidden="true" className="legend-cell">
              <svg
                aria-hidden="true"
                className="legend-swatch"
                focusable="false"
                width={width}
                height={height}
                viewBox={`0 0 ${width} ${height}`}
                style={{ transform: `rotate(${style.rotation}deg)` }}
              >
                <polygon
                  points={swatchPoints(outlinePoints(style))}
                  fill={style.fill}
                  stroke={STICKY_TEXT_COLOUR}
                  strokeWidth={1}
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            {style.name}
          </li>
        );
      })}
    </ul>
  );
}
