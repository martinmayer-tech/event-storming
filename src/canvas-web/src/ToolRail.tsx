import type { StickyKind } from "@event-storming/board-model";
import { useEffect, useId, type DragEvent } from "react";
import { KindSwatch } from "./KindSwatch";
import { KIND_DRAG_TYPE } from "./boardDrag";
import { KIND_GUIDES } from "./kindGuide";
import { STICKY_STYLES } from "./stickyStyles";
import { installTooltips } from "./tooltip";
import type { ItemTool } from "./itemTools";

/** Rail swatches draw at this share of the sticky size, so the widest kind fits the rail. */
const SWATCH_SCALE = 0.16;

/** The outline alpha of every sticky on the board (ADR-0177). The rail draws the same edge. */
const OUTLINE_OPACITY = 0.35;

type ToolRailProps = {
  /** The kinds of the current workshop format, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
  /** Adds a sticky of this kind at the centre of the view, for a click or a key press. */
  onAdd(kind: StickyKind): void;
  /** The kind that the empty board points to, marked as the place to start. */
  highlight?: StickyKind;
  /** True when the canvas holds its most stickies, so the rail adds none (ADR-0151). */
  disabled?: boolean;
  /** Adds a lane, a frame, or a label at the centre of the view (ADR-0190). Without it the rail offers none. */
  structure?: StructureTools;
  /** The draw tools of ADR-0241, with the active one. Without it the rail offers none, as for a viewer. */
  drawTools?: DrawTools;
};

/** The draw tools the rail offers, and the one that is on. */
export type DrawTools = {
  active: ItemTool;
  onPick(tool: ItemTool): void;
  /** The grid snap toggle of ADR-0245, absent for a viewer. */
  snapGrid?: { on: boolean; onToggle(): void };
  /** Opens the file picker, to place images and files (ADR-0252). */
  onUpload?(): void;
  /** Opens the Paste panel, to turn lines into stickies or an address into a link card (ADR-0255). */
  onPaste?(): void;
};

/** The draw tools, each with a guide that says what it does. */
const DRAW_ITEMS: ReadonlyArray<{ key: ItemTool; name: string; guide: string }> = [
  { key: "select", name: "Select", guide: "Select: press an item to select it, and drag to move it.\nEscape returns here from any tool." },
  { key: "pen", name: "Pen", guide: "Pen: draw freehand lines.\nIt stays on until you pick Select or press Escape." },
  { key: "highlighter", name: "Highlighter", guide: "Highlighter: draw wide see-through strokes.\nIt stays on until you pick Select or press Escape." },
  { key: "eraser", name: "Eraser", guide: "Eraser: drag across a stroke to rub it out.\nCtrl+Z brings it back." },
  { key: "shape", name: "Shape", guide: "Shape: click the board to place a shape, then type its text.\nPick the shape and colour in the style bar." },
  { key: "text", name: "Text", guide: "Text: click the board to place free text with no card." },
  { key: "sticky", name: "Sticky note", guide: "Sticky note: click the board to place a plain sticky in any colour.\nIt has no EventStorming kind." },
  {
    key: "mindmap",
    name: "Mind map",
    guide: "Mind map: click the board to start a map at its central topic.\nTab adds a child topic and Enter a sibling.",
  },
  {
    key: "table",
    name: "Table",
    guide: "Table: click the board to place a 3 by 3 table.\nDouble-click a cell to type, and Tab moves to the next one.",
  },
  {
    key: "connector",
    name: "Connector",
    guide: "Connector: drag from one item or sticky to another to join them.\nPick the line style, heads, and label in the style bar.",
  },
];

/** The board structure the rail adds below the kinds (ADR-0190). */
export type StructureTools = { onLane(): void; onFrame(): void; onLabel(): void };

/** The structure tools, each with a guide that says what it is for and how to name it. */
const STRUCTURE_ITEMS = [
  {
    key: "lane",
    name: "Lane",
    guide: [
      "Lane: a named band across the whole board.",
      'Give one to each actor or system, such as "Customer" or "Warehouse".',
      "Drag its name tab to move it, and its bottom handle to resize it.",
    ].join("\n"),
  },
  {
    key: "frame",
    name: "Frame",
    guide: [
      "Frame: a named area that groups part of the timeline.",
      'Name the chapter of the story, such as "Checkout".',
      "Drag its title to move it with everything inside it.",
    ].join("\n"),
  },
  {
    key: "label",
    name: "Label",
    guide: [
      "Label: free text that names a part of the board.",
      'Write a short heading, such as "After payment".',
      "No card. It moves and edits like a sticky.",
    ].join("\n"),
  },
] as const;

/**
 * The tool rail of the board (ADR-0183). It offers the kinds of the current workshop format. A press adds a sticky
 * at the centre of the view, and a drag onto the board adds one where it drops. Each swatch has the
 * thin outline of the sticky it adds, and its name, so colour is never the only cue. Hover or keyboard
 * focus shows a guide to the kind to the right of the rail, and the button carries the same guide as
 * its description (ADR-0188).
 */
export function ToolRail({ kinds, onAdd, highlight, disabled = false, structure, drawTools }: ToolRailProps) {
  useEffect(() => installTooltips(), []);
  const guideId = useId();
  function handleDragStart(event: DragEvent<HTMLButtonElement>, kind: StickyKind): void {
    event.dataTransfer.setData(KIND_DRAG_TYPE, kind);
    event.dataTransfer.effectAllowed = "copy";
  }

  return (
    <nav aria-label="Sticky tools" className="tool-rail board-float">
      <ul aria-label="Sticky kinds">
        {kinds.map((kind) => (
          <li key={kind}>
            <button
              type="button"
              draggable={!disabled}
              disabled={disabled}
              className={kind === highlight ? "tool-rail-item tool-rail-highlight" : "tool-rail-item"}
              data-tooltip={KIND_GUIDES[kind]}
              data-tooltip-side="right"
              aria-describedby={`${guideId}-${kind}`}
              onClick={() => onAdd(kind)}
              onDragStart={(event) => handleDragStart(event, kind)}
            >
              <span className="tool-rail-cell" aria-hidden="true">
                <KindSwatch kind={kind} scale={SWATCH_SCALE} outlineOpacity={OUTLINE_OPACITY} />
              </span>
              <span>
                <span className="visually-hidden">Add</span> {STICKY_STYLES[kind].name}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {structure && (
        <ul aria-label="Board structure" className="tool-rail-structure">
          {STRUCTURE_ITEMS.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                className="tool-rail-item"
                disabled={item.key === "label" && disabled}
                data-tooltip={item.guide}
                data-tooltip-side="right"
                aria-describedby={`${guideId}-structure-${item.key}`}
                onClick={() => {
                  if (item.key === "lane") structure.onLane();
                  else if (item.key === "frame") structure.onFrame();
                  else structure.onLabel();
                }}
              >
                <span className={`tool-rail-cell tool-rail-structure-${item.key}`} aria-hidden="true" />
                <span>
                  <span className="visually-hidden">Add</span> {item.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {drawTools && (
        <ul aria-label="Draw tools" className="tool-rail-structure tool-rail-draw">
          {DRAW_ITEMS.map((item) => (
            <li key={item.key}>
              <button
                type="button"
                className="tool-rail-item"
                aria-pressed={drawTools.active === item.key}
                data-tooltip={item.guide}
                data-tooltip-side="right"
                aria-describedby={`${guideId}-draw-${item.key}`}
                onClick={() => drawTools.onPick(item.key)}
              >
                <span className={`tool-rail-cell tool-rail-draw-${item.key}`} aria-hidden="true" />
                <span>{item.name}</span>
              </button>
            </li>
          ))}
          {drawTools.onUpload && (
            <li>
              <button
                type="button"
                className="tool-rail-item"
                data-tooltip={"Upload: place an image or a file on the board.\nYou can also paste or drop files onto it."}
                data-tooltip-side="right"
                onClick={drawTools.onUpload}
              >
                <span className="tool-rail-cell tool-rail-draw-upload" aria-hidden="true" />
                <span>Upload</span>
              </button>
            </li>
          )}
          {drawTools.onPaste && (
            <li>
              <button
                type="button"
                className="tool-rail-item"
                data-tooltip={"Paste: each line becomes a sticky, and a web address a link card.\nCtrl or Cmd+V on the board does the same."}
                data-tooltip-side="right"
                onClick={drawTools.onPaste}
              >
                <span className="tool-rail-cell tool-rail-draw-paste" aria-hidden="true" />
                <span>Paste</span>
              </button>
            </li>
          )}
          {drawTools.snapGrid && (
            <li>
              <button
                type="button"
                className="tool-rail-item"
                aria-pressed={drawTools.snapGrid.on}
                data-tooltip={"Snap to grid: a dragged item lands on the dots when no edge lines up.\nHold Alt or Option to drag freely."}
                data-tooltip-side="right"
                onClick={drawTools.snapGrid.onToggle}
              >
                <span className="tool-rail-cell tool-rail-draw-grid" aria-hidden="true" />
                <span>Snap to grid</span>
              </button>
            </li>
          )}
        </ul>
      )}
      {/* The guides sit outside the list, so a search for a list item by its text never finds one. */}
      <div className="visually-hidden">
        {kinds.map((kind) => (
          <span key={kind} id={`${guideId}-${kind}`}>
            {KIND_GUIDES[kind]}
          </span>
        ))}
        {structure &&
          STRUCTURE_ITEMS.map((item) => (
            <span key={item.key} id={`${guideId}-structure-${item.key}`}>
              {item.guide}
            </span>
          ))}
        {drawTools &&
          DRAW_ITEMS.map((item) => (
            <span key={item.key} id={`${guideId}-draw-${item.key}`}>
              {item.guide}
            </span>
          ))}
      </div>
    </nav>
  );
}
