import type { StickyKind } from "@event-storming/board-model";
import { STICKY_STYLES, STICKY_TEXT_COLOUR, outlinePoints } from "./stickyStyles";

type KindSwatchProps = {
  kind: StickyKind;
  /** The size against the sticky on the board. The legend uses one tenth. */
  scale: number;
  className?: string;
  /** The alpha of the outline. The board strokes stickies at 0.35 (ADR-0177). */
  outlineOpacity?: number;
};

/** Scales an outline as an SVG `points` value. */
function scaledPoints(points: readonly number[], scale: number): string {
  const pairs: string[] = [];
  for (let index = 0; index < points.length; index += 2) {
    const x = Number(((points[index] as number) * scale).toFixed(2));
    const y = Number(((points[index + 1] as number) * scale).toFixed(2));
    pairs.push(`${x},${y}`);
  }
  return pairs.join(" ");
}

/**
 * Draws a sticky kind in its colour and shape, with the thin outline, as a small picture. A kind with its
 * own edge colour, as the aggregate, draws that edge at full alpha, as the board does (ADR-0205).
 */
export function KindSwatch({ kind, scale, className, outlineOpacity }: KindSwatchProps) {
  const style = STICKY_STYLES[kind];
  const width = Number((style.width * scale).toFixed(2));
  const height = Number((style.height * scale).toFixed(2));
  return (
    <svg
      aria-hidden="true"
      className={className}
      focusable="false"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ transform: `rotate(${style.rotation}deg)` }}
    >
      <polygon
        points={scaledPoints(outlinePoints(style), scale)}
        fill={style.fill}
        stroke={style.edge ?? STICKY_TEXT_COLOUR}
        strokeOpacity={style.edge ? 1 : outlineOpacity}
        strokeWidth={1}
        strokeLinejoin="round"
      />
    </svg>
  );
}
