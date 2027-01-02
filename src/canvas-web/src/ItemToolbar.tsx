import {
  ITEM_COLOURS,
  ITEM_PALETTE,
  SHAPE_KINDS,
  SHAPE_LABELS,
  shapeOutline,
  type Item,
  type ItemType,
  type ShapeKind,
} from "@event-storming/board-model";
import { useSyncExternalStore } from "react";
import { TEXT_SIZES, type ItemController, type ItemTool } from "./itemTools";

type ItemToolbarProps = {
  controller: ItemController;
  /** The items of the board, bottom to top. The bar reads the selected ones. */
  items: readonly Item[];
};

const SIZE_NAMES: Readonly<Record<(typeof TEXT_SIZES)[number], string>> = { 16: "Small", 24: "Medium", 40: "Large" };

function typeOfTool(tool: ItemTool): ItemType | null {
  if (tool === "pen" || tool === "highlighter") return "stroke";
  if (tool === "shape" || tool === "text" || tool === "sticky") return tool;
  return null;
}

/** A small drawing of a shape for its button, from the same outline the board draws. */
function ShapeIcon({ shape }: { shape: ShapeKind }) {
  const width = 22;
  const height = 16;
  const outline = shapeOutline(shape, width, height);
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.5 };
  return (
    <svg width={width + 2} height={height + 2} viewBox={`-1 -1 ${width + 2} ${height + 2}`} aria-hidden="true" focusable="false">
      {outline ? (
        <polygon points={outline.join(" ")} {...common} />
      ) : shape === "circle" ? (
        <ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} {...common} />
      ) : (
        <rect width={width} height={height} rx={shape === "rounded" ? 4 : 0} {...common} />
      )}
    </svg>
  );
}

/**
 * The style bar for board items (ADR-0241). It shows while a draw tool is on or items are selected. A
 * swatch or a shape sets the style of the next item and restyles the selection as one undo step.
 */
export function ItemToolbar({ controller, items }: ItemToolbarProps) {
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  const chosen = state.selected.size === 0 ? [] : items.filter((item) => state.selected.has(item.id));
  if (state.tool === "select" && chosen.length === 0) return null;
  const own = typeOfTool(state.tool);
  const colour = chosen[0]?.color ?? (own ? state.colours[own] : null);
  const chosenShape = chosen.find((item) => item.type === "shape");
  const chosenText = chosen.find((item) => item.type === "text");
  const showShapes = state.tool === "shape" || chosenShape !== undefined;
  const shape = chosenShape?.shape ?? state.shape;
  const showSizes = state.tool === "text" || chosenText !== undefined;
  const size = chosenText?.fontSize ?? state.fontSize;
  const locked = chosen.length > 0 && chosen.every((item) => item.locked);
  const showSwatches = own !== null || chosen.length > 0;

  return (
    <div role="toolbar" aria-label="Item style" className="item-toolbar board-float">
      {state.tool === "eraser" && chosen.length === 0 && <p className="item-toolbar-hint">Drag across a stroke to erase it.</p>}
      {showSwatches && (
        <div role="group" aria-label="Colour" className="item-toolbar-group">
          {ITEM_COLOURS.map((name) => (
            <button
              key={name}
              type="button"
              className="item-swatch"
              aria-pressed={name === colour}
              data-tooltip={ITEM_PALETTE[name].name}
              style={{ background: ITEM_PALETTE[name].fill }}
              onClick={() => controller.pickColour(name)}
            >
              <span className="visually-hidden">{ITEM_PALETTE[name].name}</span>
            </button>
          ))}
        </div>
      )}
      {showShapes && (
        <div role="group" aria-label="Shape" className="item-toolbar-group">
          {SHAPE_KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              className="item-toolbar-button"
              aria-pressed={kind === shape}
              data-tooltip={SHAPE_LABELS[kind]}
              onClick={() => controller.pickShape(kind)}
            >
              <ShapeIcon shape={kind} />
              <span className="visually-hidden">{SHAPE_LABELS[kind]}</span>
            </button>
          ))}
        </div>
      )}
      {showSizes && (
        <div role="group" aria-label="Text size" className="item-toolbar-group">
          {TEXT_SIZES.map((value) => (
            <button
              key={value}
              type="button"
              className="item-toolbar-button"
              aria-pressed={value === size}
              data-tooltip={`${SIZE_NAMES[value]} text, ${value} pixels`}
              onClick={() => controller.pickFontSize(value)}
            >
              {SIZE_NAMES[value]}
            </button>
          ))}
        </div>
      )}
      {chosen.length > 0 && (
        <div role="group" aria-label="Arrange" className="item-toolbar-group">
          <button type="button" className="item-toolbar-button" onClick={() => controller.toggleLock()}>
            {locked ? "Unlock" : "Lock"}
          </button>
          <button type="button" className="item-toolbar-button" onClick={() => controller.bringToFront()}>
            Bring to front
          </button>
          <button
            type="button"
            className="item-toolbar-button"
            disabled={locked}
            onClick={() => controller.deleteSelected()}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
