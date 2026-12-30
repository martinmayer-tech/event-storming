/** The emoji reaction pills on a sticky (ADR-0206). The geometry lives in board-model, which board images share. */
import { Container, Graphics, Text } from "pixi.js";
import {
  EMOJI_FONT_FAMILY,
  NAME_COLOUR,
  NAME_FONT_FAMILY,
  PILL_EDGE,
  PILL_EMOJI_SIZE,
  PILL_FILL,
  PILL_FONT_SIZE,
  PILL_HEIGHT,
  PILL_MINE_EDGE,
  PILL_MINE_FILL,
  PILL_COUNT_X,
  PILL_PAD,
  countText,
  type ReactionPill,
} from "@event-storming/board-model/image/badgeLook";

const EMOJI_STYLE = { fontFamily: EMOJI_FONT_FAMILY, fontSize: PILL_EMOJI_SIZE } as const;
const COUNT_STYLE = { fontFamily: NAME_FONT_FAMILY, fontSize: PILL_FONT_SIZE, fontWeight: "600", fill: NAME_COLOUR } as const;

/**
 * Draws each pill of a sticky's reaction row: a rounded box with the emoji and count, or the "+N" pill.
 * A pill that holds the person's own reaction draws blue. Each pill turns with a diamond.
 */
export function drawReactionPills(container: Container, pills: readonly ReactionPill[]): void {
  for (const pill of pills) {
    const mine = pill.kind === "reaction" && pill.mine;
    const node = new Container();
    node.label = pill.kind === "more" ? "reaction-more" : mine ? "reaction-pill-mine" : "reaction-pill";
    node.position.set(pill.spot.x, pill.spot.y);
    node.angle = pill.spot.angle;
    const box = new Graphics()
      .roundRect(0, 0, pill.width, PILL_HEIGHT, PILL_HEIGHT / 2)
      .fill({ color: mine ? PILL_MINE_FILL : PILL_FILL })
      .stroke({ width: 1, color: mine ? PILL_MINE_EDGE : PILL_EDGE });
    node.addChild(box);
    const countTop = (PILL_HEIGHT - PILL_FONT_SIZE) / 2 - 1;
    if (pill.kind === "more") {
      const more = new Text({ text: `+${pill.hidden}`, style: COUNT_STYLE });
      more.position.set(PILL_PAD, countTop);
      node.addChild(more);
    } else {
      const emoji = new Text({ text: pill.emoji, style: EMOJI_STYLE });
      emoji.position.set(PILL_PAD, (PILL_HEIGHT - PILL_EMOJI_SIZE) / 2 - 1.5);
      const count = new Text({ text: countText(pill.count), style: COUNT_STYLE });
      count.position.set(PILL_COUNT_X, countTop);
      node.addChild(emoji, count);
    }
    container.addChild(node);
  }
}
