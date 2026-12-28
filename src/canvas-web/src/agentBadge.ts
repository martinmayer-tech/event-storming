/** The agent spark and the pending batch outline on a sticky (ADR-0195). */
import type { Sticky } from "@event-storming/board-model";
import { Graphics, GraphicsContext, type Container } from "pixi.js";
import type { BadgeBox } from "./stickyBadges";

/** The prefix of an agent author subject, `agent:{tokenId}` (ADR-0194). */
const AGENT_PREFIX = "agent:";
/** The diameter of the spark disc. */
const SPARK_SIZE = 16;
/**
 * The spark sits in the bottom-left corner, clear of the author strip on the left edge. The pins take
 * the bottom right, the vote and the rephrase flag the top left, and the walk-through tick the top right.
 */
const SPARK_OFFSET = { x: 10, y: 6 };
/** The dark ink of the text token, with a white edge and spark so the mark reads on any fill. */
const SPARK_INK = "#1f2328";
const SPARK_EDGE = "#ffffff";
/** The design's accent blue, which the outline shares with the vote badge. */
const OUTLINE_BLUE = "#2f5bd3";
/** How far the outline sits outside the sticky's box. */
const OUTLINE_GAP = 4;
const DASH = 8;
const DASH_GAP = 5;

/** True for a sticky that an agent wrote, through the agent API or the MCP server. */
export function isAgentSticky(sticky: Sticky): boolean {
  return sticky.author?.startsWith(AGENT_PREFIX) === true;
}

/** The spark shape, built once and shared by every agent sticky. */
let spark: GraphicsContext | null = null;

function sparkContext(): GraphicsContext {
  if (!spark) {
    const r = SPARK_SIZE / 2;
    // A four-pointed spark in a dark disc.
    spark = new GraphicsContext()
      .circle(r, r, r)
      .fill(SPARK_INK)
      .stroke({ width: 1, color: SPARK_EDGE })
      .poly([r, 2.5, r + 1.6, r - 1.6, SPARK_SIZE - 2.5, r, r + 1.6, r + 1.6, r, SPARK_SIZE - 2.5, r - 1.6, r + 1.6, 2.5, r, r - 1.6, r - 1.6])
      .fill(SPARK_EDGE);
  }
  return spark;
}

/** The outline of each box size, built once and shared by every pending sticky of that size. */
const outlines = new Map<string, GraphicsContext>();

/** Adds the dashes of one straight side, from (x1, y1) to (x2, y2). */
function dashedSide(context: GraphicsContext, x1: number, y1: number, x2: number, y2: number): void {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  for (let at = 0; at < length; at += DASH + DASH_GAP) {
    const end = Math.min(at + DASH, length);
    context.moveTo(x1 + ux * at, y1 + uy * at).lineTo(x1 + ux * end, y1 + uy * end);
  }
}

function outlineContext(box: BadgeBox): GraphicsContext {
  const key = `${box.width}x${box.height}`;
  let context = outlines.get(key);
  if (!context) {
    context = new GraphicsContext();
    const left = -OUTLINE_GAP;
    const top = -OUTLINE_GAP;
    const right = box.width + OUTLINE_GAP;
    const bottom = box.height + OUTLINE_GAP;
    dashedSide(context, left, top, right, top);
    dashedSide(context, right, top, right, bottom);
    dashedSide(context, right, bottom, left, bottom);
    dashedSide(context, left, bottom, left, top);
    context.stroke({ width: 2, color: OUTLINE_BLUE });
    outlines.set(key, context);
  }
  return context;
}

/** Draws the spark of an agent sticky and, while its batch waits for review, the dashed outline. */
export function drawAgentMarks(container: Container, sticky: Sticky, box: BadgeBox): void {
  if (box.width <= 0 || box.height <= 0) return;
  if (sticky.batch !== undefined) {
    const outline = new Graphics(outlineContext(box));
    outline.label = "pending-outline";
    container.addChild(outline);
  }
  if (isAgentSticky(sticky)) {
    const mark = new Graphics(sparkContext());
    mark.position.set(SPARK_OFFSET.x, box.height - SPARK_SIZE - SPARK_OFFSET.y);
    mark.label = "agent-badge";
    container.addChild(mark);
  }
}
