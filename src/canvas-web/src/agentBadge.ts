/** The agent spark on a sticky (ADR-0195). A batch lands as finished work, so it draws no outline (ADR-0197). */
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

/** Draws the spark of an agent sticky. */
export function drawAgentMarks(container: Container, sticky: Sticky, box: BadgeBox): void {
  if (box.width <= 0 || box.height <= 0) return;
  if (isAgentSticky(sticky)) {
    const mark = new Graphics(sparkContext());
    mark.position.set(SPARK_OFFSET.x, box.height - SPARK_SIZE - SPARK_OFFSET.y);
    mark.label = "agent-badge";
    container.addChild(mark);
  }
}
