import {
  DEFAULT_FONT_SIZE,
  ITEM_BODY_FONT_SIZE,
  ITEM_LINE_HEIGHT,
  ITEM_PALETTE,
  MAX_ITEM_TEXT_LENGTH,
  MAX_TABLE_CELL_LENGTH,
  TOPIC_PADDING,
  tableCellBox,
  shapeTextBox,
  topicFontSize,
  type Item,
} from "@event-storming/board-model";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import type { ItemController } from "./itemTools";
import { applyFormat, formatKey, type FormatAction } from "./richTextEdit";
import type { ViewPoint, Viewport } from "./viewport";

type ItemEditorProps = {
  controller: ItemController;
  item: Item;
  view: Viewport;
  /** The canvas element's top-left corner inside the board, in screen pixels. */
  origin: ViewPoint;
  /** The table cell to edit, or null for the item's own text (ADR-0254). */
  cell?: { row: number; col: number } | null;
};

const FORMATS: ReadonlyArray<{ action: FormatAction; label: string; glyph: string; keys: string }> = [
  { action: "bold", label: "Bold", glyph: "B", keys: "Ctrl or Cmd+B" },
  { action: "italic", label: "Italic", glyph: "I", keys: "Ctrl or Cmd+I" },
  { action: "list", label: "List", glyph: "\u2022", keys: "" },
  { action: "link", label: "Link", glyph: "Link", keys: "Ctrl or Cmd+K" },
];

/** Line breaks and tabs stay. Every other control character goes, as the model refuses them. */
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/** The box in canvas pixels where the text of an item sits, relative to the item. */
function textBox(item: Item, cell?: { row: number; col: number } | null): { x: number; y: number; width: number; height: number } {
  if (item.type === "table" && cell) {
    const box = tableCellBox(item, cell.row, cell.col);
    return { x: box.x + 2, y: box.y + 2, width: box.width - 4, height: box.height - 4 };
  }
  if (item.type === "shape") return shapeTextBox(item.shape ?? "rectangle", item.width, item.height);
  if (item.type === "sticky") return { x: 12, y: 12, width: item.width - 24, height: item.height - 24 };
  if (item.type === "topic") return { x: TOPIC_PADDING.x, y: TOPIC_PADDING.y, width: item.width - TOPIC_PADDING.x * 2, height: item.height - TOPIC_PADDING.y * 2 };
  return { x: 0, y: 0, width: item.width, height: item.height };
}

/**
 * Edits the text of a shape, a free text, or a plain sticky in place (ADR-0241). The field lies over
 * the item's text box at the scaled font size. Blur, Escape, or Ctrl or Cmd with Enter writes it.
 * A topic writes on Enter, and Tab writes it and adds a child topic (ADR-0248). A table cell writes on
 * Enter, and Tab writes it and moves to the next cell (ADR-0254). The format bar adds the Markdown marks of
 * ADR-0251, and its buttons keep the focus in the field.
 */
export function ItemEditor({ controller, item, view, origin, cell = null }: ItemEditorProps) {
  const [draft, setDraft] = useState((cell ? item.cells?.[cell.row]?.[cell.col] : item.text) ?? "");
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
    if (cell) {
      controller.commitCell(item.id, cell.row, cell.col, value);
      return;
    }
    const measured = field.current ? field.current.scrollHeight / view.scale : 0;
    controller.commitText(item.id, value, item.type === "text" ? measured : undefined);
  }

  function format(action: FormatAction): void {
    const element = field.current;
    if (!element) return;
    const next = applyFormat(action, element.value, element.selectionStart, element.selectionEnd);
    if (next.value.length > element.maxLength) return;
    setDraft(next.value);
    // The field takes the new value on the next render, so the selection waits for it.
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(next.start, next.end);
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    const action = (event.ctrlKey || event.metaKey) && !event.altKey ? formatKey(event.key) : null;
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      format(action);
      return;
    }
    if (cell && event.key === "Tab") {
      event.preventDefault();
      event.stopPropagation();
      commit();
      const rows = item.cells?.length ?? 1;
      const cols = item.cells?.[0]?.length ?? 1;
      const index = cell.row * cols + cell.col + (event.shiftKey ? -1 : 1);
      if (index >= 0 && index < rows * cols) controller.openCell(item.id, Math.floor(index / cols), index % cols);
      return;
    }
    const cellEnter = cell !== null && event.key === "Enter" && !event.shiftKey;
    if (cellEnter) {
      event.preventDefault();
      event.stopPropagation();
      commit();
      return;
    }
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

  const box = textBox(item, cell);
  const free = item.type === "text";
  const baseSize = item.type === "topic" ? topicFontSize(item.parent === undefined) : ITEM_BODY_FONT_SIZE;
  const fontSize = (cell ? 13 : free ? (item.fontSize ?? DEFAULT_FONT_SIZE) : baseSize) * view.scale;
  const palette = ITEM_PALETTE[item.color];
  const style: CSSProperties = {
    left: origin.x + view.x + (item.x + box.x) * view.scale,
    top: origin.y + view.y + (item.y + box.y) * view.scale,
    width: Math.max(24, box.width * view.scale),
    height: free ? undefined : Math.max(24, box.height * view.scale),
    minHeight: free ? Math.max(24, box.height * view.scale) : undefined,
    fontSize,
    lineHeight: ITEM_LINE_HEIGHT,
    color: cell ? "#1f2328" : free ? palette.fill : palette.text,
    textAlign: free || cell ? "left" : "center",
  };
  const left = Number(style.left);
  const top = Number(style.top);

  return (
    <>
      <div
        role="toolbar"
        aria-label="Text format"
        className="item-format-bar"
        style={{ left, top: Math.max(0, top - 40) }}
        // A press on the bar must not take the focus, or the field would close and write.
        onPointerDown={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
      >
        {FORMATS.map(({ action, label, glyph, keys }) => (
          <button
            key={action}
            type="button"
            className={`item-format-button item-format-${action}`}
            aria-label={label}
            data-tooltip={keys ? `${label} (${keys})` : label}
            onClick={() => format(action)}
          >
            <span aria-hidden="true">{glyph}</span>
          </button>
        ))}
      </div>
      <textarea
      ref={field}
      className="item-editor"
      aria-label={cell ? `Cell ${cell.row + 1}, ${cell.col + 1}` : "Item text"}
      maxLength={cell ? MAX_TABLE_CELL_LENGTH : MAX_ITEM_TEXT_LENGTH}
      value={draft}
      style={style}
      rows={free ? Math.max(1, draft.split("\n").length) : undefined}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={commit}
      onKeyDown={handleKeyDown}
      />
    </>
  );
}
