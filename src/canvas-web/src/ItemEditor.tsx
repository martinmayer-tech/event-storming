import {
  DEFAULT_FONT_SIZE,
  ITEM_BODY_FONT_SIZE,
  ITEM_LINE_HEIGHT,
  ITEM_PALETTE,
  MAX_ITEM_TEXT_LENGTH,
  TOPIC_PADDING,
  shapeTextBox,
  topicFontSize,
  type Item,
} from "@event-storming/board-model";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { ItemController } from "./itemTools";
import type { ViewPoint, Viewport } from "./viewport";

type ItemEditorProps = {
  controller: ItemController;
  item: Item;
  view: Viewport;
  /** The canvas element's top-left corner inside the board, in screen pixels. */
  origin: ViewPoint;
};

/** Line breaks and tabs stay. Every other control character goes, as the model refuses them. */
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/** The box in canvas pixels where the text of an item sits, relative to the item. */
function textBox(item: Item): { x: number; y: number; width: number; height: number } {
  if (item.type === "shape") return shapeTextBox(item.shape ?? "rectangle", item.width, item.height);
  if (item.type === "sticky") return { x: 12, y: 12, width: item.width - 24, height: item.height - 24 };
  if (item.type === "topic") return { x: TOPIC_PADDING.x, y: TOPIC_PADDING.y, width: item.width - TOPIC_PADDING.x * 2, height: item.height - TOPIC_PADDING.y * 2 };
  return { x: 0, y: 0, width: item.width, height: item.height };
}

/**
 * Edits the text of a shape, a free text, or a plain sticky in place (ADR-0241). The field lies over
 * the item's text box at the scaled font size. Blur, Escape, or Ctrl or Cmd with Enter writes it.
 * A topic writes on Enter, and Tab writes it and adds a child topic (ADR-0248).
 */
export function ItemEditor({ controller, item, view, origin }: ItemEditorProps) {
  const [draft, setDraft] = useState(item.text ?? "");
  const field = useRef<HTMLTextAreaElement>(null);
  const done = useRef(false);

  useEffect(() => {
    const element = field.current;
    if (!element) return;
    element.focus();
    element.select();
  }, []);

  function commit(): void {
    if (done.current) return;
    done.current = true;
    const value = (field.current?.value ?? draft).replace(CONTROL_CHARACTERS, "");
    const measured = field.current ? field.current.scrollHeight / view.scale : 0;
    controller.commitText(item.id, value, item.type === "text" ? measured : undefined);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (item.type === "topic" && event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      event.stopPropagation();
      commit();
      controller.addTopic("child");
      return;
    }
    const topicEnter = item.type === "topic" && event.key === "Enter" && !event.shiftKey;
    if (event.key === "Escape" || topicEnter || (event.key === "Enter" && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      event.stopPropagation();
      commit();
    }
  }

  const box = textBox(item);
  const free = item.type === "text";
  const baseSize = item.type === "topic" ? topicFontSize(item.parent === undefined) : ITEM_BODY_FONT_SIZE;
  const fontSize = (free ? (item.fontSize ?? DEFAULT_FONT_SIZE) : baseSize) * view.scale;
  const palette = ITEM_PALETTE[item.color];
  const style: CSSProperties = {
    left: origin.x + view.x + (item.x + box.x) * view.scale,
    top: origin.y + view.y + (item.y + box.y) * view.scale,
    width: Math.max(24, box.width * view.scale),
    height: free ? undefined : Math.max(24, box.height * view.scale),
    minHeight: free ? Math.max(24, box.height * view.scale) : undefined,
    fontSize,
    lineHeight: ITEM_LINE_HEIGHT,
    color: free ? palette.fill : palette.text,
    textAlign: free ? "left" : "center",
  };

  return (
    <textarea
      ref={field}
      className="item-editor"
      aria-label="Item text"
      maxLength={MAX_ITEM_TEXT_LENGTH}
      value={draft}
      style={style}
      rows={free ? Math.max(1, draft.split("\n").length) : undefined}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={handleKeyDown}
    />
  );
}
