import {
  CONNECTOR_ARROWS,
  CONNECTOR_STYLES,
  ITEM_COLOURS,
  MAX_CONNECTOR_LABEL_LENGTH,
  connectorArrow,
  connectorStyle,
  type Connector,
  type ConnectorArrow,
  type ConnectorStyle,
  ITEM_PALETTE,
  SHAPE_KINDS,
  SHAPE_LABELS,
  shapeOutline,
  isLinkAddress,
  linksOf,
  type Item,
  type ItemType,
  type ShapeKind,
} from "@event-storming/board-model";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrangeMenu } from "./ArrangeMenu";
import { TEXT_SIZES, type ItemController, type ItemTool } from "./itemTools";
import { TagButton } from "./TagEditor";

type ItemToolbarProps = {
  controller: ItemController;
  /** The items of the board, bottom to top. The bar reads the selected ones. */
  items: readonly Item[];
  /** The connectors of the board. The bar reads the selected one (ADR-0243). */
  connectors?: readonly Connector[];
  /** Saves the stored file of an image or file item (ADR-0252). Without it the bar shows no Download. */
  onDownload?: (item: Item) => void;
};

/** The addresses an item opens: a link card's own, or the links in its text, at most three (ADR-0251, ADR-0253). */
export function itemLinks(item: Item): Array<{ label: string; url: string }> {
  if (item.type === "link") return item.url && isLinkAddress(item.url) ? [{ label: "Open link", url: item.url }] : [];
  if (item.type === "table") return [];
  return linksOf(item.text ?? "")
    .slice(0, 3)
    .map((link, index, all) => ({ label: all.length === 1 ? "Open link" : `Open ${link.label}`, url: link.url }));
}

/** Opens an address in a new tab that can't reach back to the board. */
export function openAddress(url: string): void {
  if (!isLinkAddress(url)) return;
  window.open(url, "_blank", "noopener,noreferrer");
}

const STYLE_NAMES: Readonly<Record<ConnectorStyle, string>> = { straight: "Straight", elbow: "Elbow", curved: "Curved" };
const ARROW_NAMES: Readonly<Record<ConnectorArrow, string>> = {
  end: "Head at the end",
  start: "Head at the start",
  both: "Heads at both ends",
  none: "No heads",
};
const ARROW_GLYPHS: Readonly<Record<ConnectorArrow, string>> = { end: "\u2192", start: "\u2190", both: "\u2194", none: "\u2014" };
const STYLE_GLYPHS: Readonly<Record<ConnectorStyle, string>> = { straight: "\u2571", elbow: "\u2510", curved: "\u223f" };

/** The label field: it writes on Enter or on leaving, so each label is one undo step. */
function LabelField({ connector, controller }: { connector: Connector; controller: ItemController }) {
  const [text, setText] = useState(connector.label ?? "");
  useEffect(() => setText(connector.label ?? ""), [connector.id, connector.label]);
  const commit = () => {
    if (text.trim() !== (connector.label ?? "")) controller.setConnectorLabel(text);
  };
  return (
    <input
      className="connector-label-field"
      aria-label="Connector label"
      placeholder="Label"
      maxLength={MAX_CONNECTOR_LABEL_LENGTH}
      value={text}
      onChange={(event) => setText(event.target.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        }
        if (event.key === "Escape") setText(connector.label ?? "");
      }}
    />
  );
}

/** The style, heads, and label of the next or the selected connector (ADR-0243). */
function ConnectorBar({ controller, connector }: { controller: ItemController; connector: Connector | null }) {
  const state = controller.getState();
  const style = connector ? connectorStyle(connector) : state.connectorStyle;
  const arrow = connector ? connectorArrow(connector) : state.connectorArrow;
  return (
    <div role="toolbar" aria-label="Connector style" className="item-toolbar board-float">
      <div role="group" aria-label="Line" className="item-toolbar-group">
        {CONNECTOR_STYLES.map((value) => (
          <button
            key={value}
            type="button"
            className="item-toolbar-button"
            aria-pressed={value === style}
            data-tooltip={`${STYLE_NAMES[value]} line`}
            onClick={() => controller.setConnectorStyle(value)}
          >
            <span aria-hidden="true">{STYLE_GLYPHS[value]}</span> {STYLE_NAMES[value]}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Heads" className="item-toolbar-group">
        {CONNECTOR_ARROWS.map((value) => (
          <button
            key={value}
            type="button"
            className="item-toolbar-button"
            aria-pressed={value === arrow}
            data-tooltip={ARROW_NAMES[value]}
            onClick={() => controller.setConnectorArrow(value)}
          >
            <span aria-hidden="true">{ARROW_GLYPHS[value]}</span>
            <span className="visually-hidden">{ARROW_NAMES[value]}</span>
          </button>
        ))}
      </div>
      {connector && (
        <div role="group" aria-label="Connector" className="item-toolbar-group">
          <LabelField connector={connector} controller={controller} />
          <button type="button" className="item-toolbar-button" onClick={() => controller.deleteConnector()}>
            Delete
          </button>
        </div>
      )}
      {!connector && <p className="item-toolbar-hint">Drag from one item or sticky to another.</p>}
    </div>
  );
}

const SIZE_NAMES: Readonly<Record<(typeof TEXT_SIZES)[number], string>> = { 16: "Small", 24: "Medium", 40: "Large" };

function typeOfTool(tool: ItemTool): ItemType | null {
  if (tool === "pen" || tool === "highlighter") return "stroke";
  if (tool === "shape" || tool === "text" || tool === "sticky") return tool;
  if (tool === "mindmap") return "topic";
  if (tool === "table") return "table";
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
export function ItemToolbar({ controller, items, connectors = [], onDownload }: ItemToolbarProps) {
  const state = useSyncExternalStore(controller.subscribe, controller.getState);
  if (state.tool === "connector" || state.connector !== null) {
    const connector = state.connector === null ? null : (connectors.find((known) => known.id === state.connector) ?? null);
    if (state.tool === "connector" || connector) return <ConnectorBar controller={controller} connector={connector} />;
  }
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
  const topic = chosen.length === 1 && chosen[0]!.type === "topic" && !chosen[0]!.locked ? chosen[0]! : null;
  const only = chosen.length === 1 ? chosen[0]! : null;
  const table = only && only.type === "table" && !only.locked ? only : null;
  const links = only ? itemLinks(only) : [];
  const stored = only && (only.type === "image" || only.type === "file") && onDownload ? only : null;
  // A card draws its own look, so the swatches show only for the types that take a colour.
  const uncoloured = chosen.length > 0 && chosen.every((item) => item.type === "image" || item.type === "file" || item.type === "link" || item.type === "table");
  const showSwatches = (own !== null || chosen.length > 0) && !uncoloured && state.tool !== "table";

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
      {topic && (
        <div role="group" aria-label="Mind map" className="item-toolbar-group">
          <button type="button" className="item-toolbar-button" data-tooltip="Add a topic below this one (Tab)" onClick={() => controller.addTopic("child")}>
            Add child
          </button>
          <button
            type="button"
            className="item-toolbar-button"
            data-tooltip="Add a topic beside this one (Enter)"
            onClick={() => controller.addTopic("sibling")}
          >
            Add sibling
          </button>
        </div>
      )}
      {table && (
        <div role="group" aria-label="Table" className="item-toolbar-group">
          <button type="button" className="item-toolbar-button" data-tooltip="Add a row at the bottom" onClick={() => controller.tableLine("insert", "row")}>
            Add row
          </button>
          <button type="button" className="item-toolbar-button" data-tooltip="Add a column at the right" onClick={() => controller.tableLine("insert", "column")}>
            Add column
          </button>
          <button
            type="button"
            className="item-toolbar-button"
            data-tooltip="Remove the bottom row"
            disabled={(table.cells?.length ?? 1) <= 1}
            onClick={() => controller.tableLine("remove", "row")}
          >
            Remove row
          </button>
          <button
            type="button"
            className="item-toolbar-button"
            data-tooltip="Remove the right column"
            disabled={(table.cells?.[0]?.length ?? 1) <= 1}
            onClick={() => controller.tableLine("remove", "column")}
          >
            Remove column
          </button>
        </div>
      )}
      {(links.length > 0 || stored) && (
        <div role="group" aria-label="Open" className="item-toolbar-group">
          {links.map((link) => (
            <button key={link.url} type="button" className="item-toolbar-button" data-tooltip={link.url} onClick={() => openAddress(link.url)}>
              {link.label}
            </button>
          ))}
          {stored && (
            <button type="button" className="item-toolbar-button" data-tooltip={`Save ${stored.name ?? "the file"}`} onClick={() => onDownload?.(stored)}>
              Download
            </button>
          )}
        </div>
      )}
      {chosen.length > 1 && (
        <div role="group" aria-label="Layout" className="item-toolbar-group">
          <ArrangeMenu count={chosen.length} onPick={(action) => controller.layout(action)} />
        </div>
      )}
      {chosen.length === 1 && !locked && (
        <div role="group" aria-label="Tags" className="item-toolbar-group">
          <TagButton tags={chosen[0]!.tags ?? []} onChange={(tags) => controller.setTags(tags)} />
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
