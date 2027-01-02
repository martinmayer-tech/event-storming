/**
 * The tag chips under a sticky or an item on the scene (ADR-0250). They sit in the same places as in
 * the board image, as board-model lays them out, each in the colour its name hashes to.
 */
import { ITEM_PALETTE, TAG_CHIP, tagChipPlaces } from "@event-storming/board-model";
import { Container, Graphics, Text } from "pixi.js";

const CHIP_FONT = "system-ui, sans-serif";

/** Draws the chips of a tag list under a box that starts at 0, 0, into a new child of the container. */
export function drawTagChips(container: Container, tags: readonly string[] | undefined, box: { width: number; height: number }): void {
  if (!tags || tags.length === 0) return;
  const chips = new Container();
  chips.label = "tag-chips";
  for (const chip of tagChipPlaces(tags, { x: 0, y: 0, width: box.width, height: box.height })) {
    const palette = ITEM_PALETTE[chip.colour];
    const back = new Graphics().roundRect(chip.x, chip.y, chip.width, TAG_CHIP.height, TAG_CHIP.radius).fill({ color: palette.fill });
    back.label = "tag-chip";
    const name = new Text({ text: chip.name, style: { fontFamily: CHIP_FONT, fontSize: TAG_CHIP.fontSize, fill: palette.text } });
    name.anchor.set(0.5);
    name.position.set(chip.x + chip.width / 2, chip.y + TAG_CHIP.height / 2);
    chips.addChild(back, name);
  }
  container.addChild(chips);
}

/** A digest of a tag list, so a node redraws its chips only when they change. */
export function tagsKey(tags: readonly string[] | undefined): string {
  return tags && tags.length > 0 ? tags.join("\u0001") : "";
}
