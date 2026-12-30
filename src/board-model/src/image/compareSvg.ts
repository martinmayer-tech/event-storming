/**
 * The compare picture of two snapshots (ADR-0210). It draws the later board through the shared renderer
 * and marks each change on top: added, moved, and changed stickies get an outline, and a removed sticky
 * gets a ghost where it stood. Each mark has its own dash and letter as well as its colour, so a reader
 * who can't tell the colours apart still tells the marks apart.
 */
import type { Sticky } from "../index";
import type { StickyDiff } from "../snapshots";
import type { Box } from "./boardLook";
import {
  DEFAULT_IMAGE_INCLUDE,
  boardSvgDocument,
  buildBoardScene,
  imageArea,
  imageSize,
  stickyBox,
  type BoardImageInput,
  type ImageMeasures,
} from "./boardSvg";

export type CompareMark = "added" | "removed" | "moved" | "changed";

/** The look of each mark: its colour, its dash, and its letter. */
export const COMPARE_MARKS: Readonly<Record<CompareMark, { colour: string; dash: string; letter: string; label: string }>> = {
  added: { colour: "#1b7f3b", dash: "", letter: "A", label: "Added" },
  removed: { colour: "#b3261e", dash: "3 5", letter: "R", label: "Removed" },
  moved: { colour: "#1f5fbf", dash: "10 6", letter: "M", label: "Moved" },
  changed: { colour: "#8a5a00", dash: "2 3", letter: "C", label: "Changed" },
};

/** The room between a sticky and its mark, in board units. */
const MARK_GAP = 6;
const MARK_WIDTH = 3;
const TAG_SIZE = 18;

function n(value: number): string {
  return String(Math.round(value * 100) / 100);
}

function union(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y };
}

function markMarkup(box: Box, mark: CompareMark, ghost: boolean): string {
  const look = COMPARE_MARKS[mark];
  const x = box.x - MARK_GAP;
  const y = box.y - MARK_GAP;
  const width = box.width + MARK_GAP * 2;
  const height = box.height + MARK_GAP * 2;
  const dash = look.dash === "" ? "" : ` stroke-dasharray="${look.dash}"`;
  const fill = ghost ? `fill="${look.colour}" fill-opacity="0.08"` : `fill="none"`;
  return (
    `<g class="compare-${mark}">` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(width)}" height="${n(height)}" rx="4" ${fill} stroke="${look.colour}" stroke-width="${MARK_WIDTH}"${dash}/>` +
    `<rect x="${n(x - TAG_SIZE / 2)}" y="${n(y - TAG_SIZE / 2)}" width="${TAG_SIZE}" height="${TAG_SIZE}" rx="9" fill="${look.colour}"/>` +
    `<text x="${n(x)}" y="${n(y + 5)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#ffffff">${look.letter}</text>` +
    `</g>`
  );
}

/** A line from a moved sticky's old centre to its new one. */
function trailMarkup(from: Box, to: Box): string {
  const look = COMPARE_MARKS.moved;
  return (
    `<line class="compare-trail" x1="${n(from.x + from.width / 2)}" y1="${n(from.y + from.height / 2)}" x2="${n(to.x + to.width / 2)}" y2="${n(to.y + to.height / 2)}" ` +
    `stroke="${look.colour}" stroke-width="2" stroke-dasharray="${look.dash}" stroke-opacity="0.7"/>`
  );
}

/**
 * Draws the later board with a mark on each change. The area covers both boards, so a removed sticky
 * outside the later board still shows. Returns the SVG and its size at the scale.
 */
export function compareSvg(
  earlier: BoardImageInput,
  later: BoardImageInput,
  diff: StickyDiff,
  options: { measures: ImageMeasures; scale?: number; exportedAt?: Date },
): { svg: string; width: number; height: number } {
  const area = union(imageArea(earlier, { kind: "board" }, DEFAULT_IMAGE_INCLUDE).box, imageArea(later, { kind: "board" }, DEFAULT_IMAGE_INCLUDE).box);
  const scene = buildBoardScene(later, {
    area: { kind: "rect", ...area },
    measures: options.measures,
    ...(options.exportedAt ? { exportedAt: options.exportedAt } : {}),
  });
  const before = new Map<string, Sticky>(earlier.stickies.map((sticky) => [sticky.id, sticky]));
  const after = new Map<string, Sticky>(later.stickies.map((sticky) => [sticky.id, sticky]));
  const marks: string[] = [];
  for (const ref of diff.removed) {
    const sticky = before.get(ref.id);
    if (sticky) marks.push(markMarkup(stickyBox(sticky), "removed", true));
  }
  for (const ref of diff.moved) {
    const old = before.get(ref.id);
    const now = after.get(ref.id);
    if (old && now) marks.push(trailMarkup(stickyBox(old), stickyBox(now)));
  }
  const changed = new Set(diff.changed.map((ref) => ref.id));
  for (const ref of diff.moved) {
    const now = after.get(ref.id);
    if (now && !changed.has(ref.id)) marks.push(markMarkup(stickyBox(now), "moved", false));
  }
  for (const ref of diff.changed) {
    const now = after.get(ref.id);
    if (now) marks.push(markMarkup(stickyBox(now), "changed", false));
  }
  for (const ref of diff.added) {
    const now = after.get(ref.id);
    if (now) marks.push(markMarkup(stickyBox(now), "added", false));
  }
  const size = imageSize(scene.area, options.scale ?? 1);
  const body = `${scene.body}<g class="compare-marks" aria-hidden="true">${marks.join("")}</g>`;
  const svg = boardSvgDocument({ ...scene, body }, size);
  return { svg, ...size };
}
