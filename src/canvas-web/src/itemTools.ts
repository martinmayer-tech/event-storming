/**
 * The draw tools and item presses (ADR-0241, ADR-0242). A controller holds the tool, the item selection,
 * the style for the next item, and the gesture in progress. It knows canvas points only, so the tests
 * drive it with no DOM. `listenForItemTools` feeds it from a window capture listener, which the scene
 * registers after the touch listener, so two fingers still pan and zoom (ADR-0236).
 */
import {
  DEFAULT_FONT_SIZE,
  DEFAULT_ITEM_COLOUR,
  DEFAULT_SHAPE_SIZE,
  DEFAULT_STICKY_ITEM_SIZE,
  DEFAULT_TABLE_SIZE,
  editTableCells,
  tableCellAt,
  tableInsert,
  tableRemove,
  type TableAxis,
  ITEM_LINE_HEIGHT,
  addConnector,
  addItem,
  applyLayout,
  deleteConnector,
  deleteItems,
  getItem,
  itemAt,
  mindMapMembers,
  mindMapRoot,
  strokeFromPoints,
  strokesNear,
  updateConnector,
  updateItem,
  type ConnectorArrow,
  type ConnectorStyle,
  type Item,
  type ItemColour,
  type ItemInput,
  type ItemPatch,
  type ItemType,
  type LayoutAction,
  type ShapeKind,
  type StrokeTool,
} from "@event-storming/board-model";
import type * as Y from "yjs";
import type { UndoStepName } from "./deleteUndo";
import { isTextField } from "./deleteUndo";
import { ITEM_HANDLE_SIZE, type ItemPreview } from "./itemLayer";
import type { ViewPoint } from "./viewport";

export type { ItemPreview } from "./itemLayer";

export const ITEM_TOOLS = ["select", "pen", "highlighter", "eraser", "shape", "text", "sticky", "mindmap", "connector", "table"] as const;
export type ItemTool = (typeof ITEM_TOOLS)[number];

/** The hit test tolerance, in screen pixels (ADR-0242). */
export const ITEM_HIT_TOLERANCE = 8;
/** A second press on the same item within this many milliseconds opens its text. */
export const ITEM_DOUBLE_PRESS_MS = 350;
/** The least side of a resized item, in canvas pixels. */
export const MIN_RESIZE = 20;
/** The font sizes the toolbar offers for free text. */
export const TEXT_SIZES = [16, 24, 40] as const;
/** The text a new topic starts with, selected in its editor so typing replaces it (ADR-0248). */
export const ROOT_TOPIC_TEXT = "Central topic";
export const NEW_TOPIC_TEXT = "Topic";

export type ItemToolState = {
  tool: ItemTool;
  selected: ReadonlySet<string>;
  /** The item whose text editor is open, or null. */
  editing: string | null;
  /** The table cell the editor holds, or null for an item's own text (ADR-0254). */
  cell: { row: number; col: number } | null;
  /** The colour the next item of each type takes. */
  colours: Readonly<Record<ItemType, ItemColour>>;
  shape: ShapeKind;
  fontSize: number;
  /** The selected connector, or null (ADR-0243). A connector and items never share a selection. */
  connector: string | null;
  /** The style and the heads the next connector takes. */
  connectorStyle: ConnectorStyle;
  connectorArrow: ConnectorArrow;
  /** Whether a drag snaps to the grid when no edge or centre matches (ADR-0245). */
  snapGrid: boolean;
};

/** A press in canvas points. */
export type ItemPress = { x: number; y: number; button: number; shift: boolean; pointerType: string; alt?: boolean };

/** What the page gives the controller. */
export type ItemControllerDeps = {
  doc: Y.Doc;
  /** The items bottom to top, as the store holds them. Read only on a press. */
  items(): readonly Item[];
  /** Runs a write as one undo step of the page (ADR-0189). */
  step(name: UndoStepName, ids: readonly string[], write: () => void): void;
  canEdit(): boolean;
  /** Tells the page an item was selected, so it clears the sticky selection. */
  onSelectItems?(): void;
  now?(): number;
  /** Reads and writes the grid snap choice of this browser. */
  loadSnapGrid?(): boolean;
  saveSnapGrid?(on: boolean): void;
};

/** A move the scene snapped, with the offset it landed on (ADR-0245). */
export type SnapOffset = { dx: number; dy: number };

/** What the scene gives the controller once it starts. */
export type ItemSceneLink = {
  scale(): number;
  touchActive(): boolean;
  view?: ItemPreview;
  /** The item or sticky a connector may start or end on at a canvas point, top first, or null (ADR-0243). */
  endAt?(point: ViewPoint): string | null;
  /** Whether a sticky lies under a canvas point, so a press there stays with the sticky paths. */
  stickyAt?(point: ViewPoint): boolean;
  /** The connector whose route passes within the tolerance of a canvas point, or null. */
  connectorAt?(point: ViewPoint, tolerance: number): string | null;
  /** Draws the connector in progress from an end to a point, or hides it. */
  liveConnector?(from: string | null, to?: ViewPoint): void;
  /** Snaps a drag of the given items by an offset, draws the guides, and gives the offset to use (ADR-0245). */
  snapMove?(ids: readonly string[], offset: SnapOffset, free: boolean): SnapOffset;
  /** Hides the guides. */
  endSnap?(): void;
};

export type ItemController = {
  getState(): ItemToolState;
  subscribe(listener: () => void): () => void;
  attach(scene: ItemSceneLink | null): void;
  setTool(tool: ItemTool): void;
  select(ids: readonly string[]): void;
  clearSelection(): void;
  pickColour(colour: ItemColour): void;
  pickShape(shape: ShapeKind): void;
  pickFontSize(size: number): void;
  toggleLock(): void;
  /** Writes the tags of the selected items, as one undo step (ADR-0250). */
  setTags(tags: readonly string[]): void;
  bringToFront(): void;
  deleteSelected(): void;
  openEditor(id: string): void;
  /** Opens the editor on one cell of a table (ADR-0254). */
  openCell(id: string, row: number, col: number): void;
  /** Writes one cell over the table's current cells and closes the editor. */
  commitCell(id: string, row: number, col: number, text: string): void;
  /** Adds or removes the last row or column of the selected table, as one undo step. */
  tableLine(action: "insert" | "remove", axis: TableAxis): void;
  /** Writes the editor's text and closes it. A free text left empty goes. `height` is the measured box, in canvas pixels. */
  commitText(id: string, text: string, height?: number): void;
  /** Selects one connector, or none, and clears the item selection (ADR-0243). */
  selectConnector(id: string | null): void;
  setConnectorStyle(style: ConnectorStyle): void;
  setConnectorArrow(arrow: ConnectorArrow): void;
  /** Writes the selected connector's label. An empty label removes it. */
  setConnectorLabel(label: string): void;
  deleteConnector(): void;
  /** Lines up the selected items as one undo step (ADR-0246). */
  layout(action: LayoutAction): void;
  setSnapGrid(on: boolean): void;
  /** Handles a press. True when the press belongs to the items, so the caller stops it before PixiJS. */
  down(press: ItemPress): boolean;
  /** Follows the pointer. `free` holds while Alt or Option is down, which turns snapping off (ADR-0245). */
  move(points: readonly ViewPoint[], free?: boolean): boolean;
  up(point?: ViewPoint): boolean;
  /** Ends the gesture in progress and writes nothing. */
  cancel(): void;
  /**
   * Handles a key outside a text field. True when it acted. Tab and Enter grow a mind map only when the
   * key reaches the board itself, so Tab still moves focus between controls (ADR-0248).
   */
  key(key: string, options?: { shift?: boolean; onBoard?: boolean }): boolean;
  /** Adds a topic below the one selected topic, or beside it, selects it, and opens its text (ADR-0248). */
  addTopic(where: "child" | "sibling"): void;
  /** Whether an item lies under a canvas point. */
  hits(point: ViewPoint): boolean;
  /** Drops the selected items and the open editor whose items left the board, here or in another client. */
  prune(exists: (id: string) => boolean): void;
  /** Drops the selected connector when it left the board. */
  pruneConnector(exists: (id: string) => boolean): void;
};

type Gesture =
  | { kind: "stroke"; tool: StrokeTool; color: ItemColour; points: number[] }
  | { kind: "erase"; path: number[]; hits: Set<string> }
  | { kind: "move"; from: ViewPoint; items: Item[]; moved: boolean; last: ViewPoint; offset: SnapOffset; free: boolean }
  | { kind: "connect"; from: string }
  | { kind: "resize"; from: ViewPoint; item: Item; last: ViewPoint }
  | { kind: "press" };

const NO_IDS: ReadonlySet<string> = new Set();
const NO_PREVIEW: ItemPreview = {
  preview: () => undefined,
  endPreview: () => undefined,
  liveStroke: () => undefined,
  hide: () => undefined,
  showAll: () => undefined,
};

/** Whether an item holds text that opens in place. */
export function hasText(item: Item): boolean {
  return item.type === "shape" || item.type === "text" || item.type === "sticky" || item.type === "topic";
}

/** The type of item a tool makes, or null for Select and the eraser. */
function typeOfTool(tool: ItemTool): ItemType | null {
  if (tool === "pen" || tool === "highlighter") return "stroke";
  if (tool === "shape" || tool === "text" || tool === "sticky") return tool;
  if (tool === "mindmap") return "topic";
  return null;
}

/** The items a drag of the pressed items moves: each chosen item, and the whole map of each chosen topic. */
function dragged(items: readonly Item[], chosen: readonly Item[]): Item[] {
  const ids = new Set<string>();
  for (const item of chosen) {
    if (item.type !== "topic") {
      ids.add(item.id);
      continue;
    }
    for (const id of mindMapMembers(items, mindMapRoot(items, item.id))) ids.add(id);
  }
  return items.filter((item) => ids.has(item.id) && !item.locked);
}

/** The height of a free text that fits its lines. */
export function textHeight(text: string, fontSize: number, measured = 0): number {
  const lines = Math.max(1, text.split("\n").length);
  return Math.max(Math.ceil(fontSize * ITEM_LINE_HEIGHT) * lines, Math.ceil(measured));
}

export function createItemController(deps: ItemControllerDeps): ItemController {
  let state: ItemToolState = {
    tool: "select",
    selected: NO_IDS,
    editing: null,
    cell: null,
    colours: { ...DEFAULT_ITEM_COLOUR },
    shape: "rectangle",
    fontSize: DEFAULT_FONT_SIZE,
    connector: null,
    connectorStyle: "elbow",
    connectorArrow: "end",
    snapGrid: deps.loadSnapGrid?.() ?? false,
  };
  const listeners = new Set<() => void>();
  let scene: ItemSceneLink | null = null;
  let gesture: Gesture | null = null;
  let lastPress: { id: string; time: number } | null = null;
  const now = deps.now ?? (() => performance.now());

  const view = (): ItemPreview => scene?.view ?? NO_PREVIEW;
  const tolerance = () => ITEM_HIT_TOLERANCE / (scene?.scale() ?? 1);
  const set = (patch: Partial<ItemToolState>) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  };

  /** Runs writes as one step. A value the model refuses drops the whole step. */
  const write = (name: UndoStepName, ids: string[], run: () => void): boolean => {
    try {
      deps.step(name, ids, run);
      return true;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      console.warn("The board refused an item change.", error.message);
      return false;
    }
  };

  const selectedItems = (): Item[] => deps.items().filter((item) => state.selected.has(item.id));

  const restyle = (patchOf: (item: Item) => ItemPatch | null): void => {
    const changes = selectedItems()
      .filter((item) => !item.locked)
      .map((item) => [item.id, patchOf(item)] as const)
      .filter((change): change is readonly [string, ItemPatch] => change[1] !== null);
    if (changes.length === 0) return;
    write(
      "restyle",
      changes.map(([id]) => id),
      () => {
        for (const [id, patch] of changes) updateItem(deps.doc, id, patch);
      },
    );
  };

  const select = (ids: readonly string[]) => {
    set({ selected: ids.length === 0 ? NO_IDS : new Set(ids), ...(ids.length > 0 ? { connector: null } : {}) });
    if (ids.length > 0) deps.onSelectItems?.();
  };

  const clearSelection = () => {
    if (state.selected.size > 0 || state.connector !== null) set({ selected: NO_IDS, connector: null });
  };

  const selectConnector = (id: string | null) => {
    set({ connector: id, selected: id === null ? state.selected : NO_IDS });
    if (id !== null) deps.onSelectItems?.();
  };

  const deleteChosenConnector = () => {
    const id = state.connector;
    if (id === null) return;
    write("delete", [id], () => {
      deleteConnector(deps.doc, id);
    });
    set({ connector: null });
  };

  const restyleConnector = (patch: { style?: ConnectorStyle; arrow?: ConnectorArrow; label?: string }) => {
    const id = state.connector;
    if (id === null || !deps.canEdit()) return;
    write("restyle", [id], () => {
      updateConnector(deps.doc, id, patch);
    });
  };

  const openEditor = (id: string) => {
    if (!deps.canEdit()) return;
    const item = getItem(deps.doc, id);
    if (!item || item.locked || !hasText(item)) return;
    set({ editing: id, cell: null });
  };

  const openCell = (id: string, row: number, col: number) => {
    if (!deps.canEdit()) return;
    const item = getItem(deps.doc, id);
    if (!item || item.locked || item.type !== "table" || !item.cells?.[row] || item.cells[row]![col] === undefined) return;
    set({ editing: id, cell: { row, col } });
  };

  const deleteSelected = () => {
    const chosen = selectedItems();
    const gone = chosen.filter((item) => !item.locked).map((item) => item.id);
    if (gone.length === 0) return;
    write("delete", gone, () => {
      deleteItems(deps.doc, gone);
    });
    select(chosen.filter((item) => item.locked).map((item) => item.id));
  };

  const cancel = () => {
    const held = gesture;
    gesture = null;
    if (!held) return;
    if (held.kind === "stroke") view().liveStroke(null);
    if (held.kind === "erase") view().showAll();
    if (held.kind === "move" || held.kind === "resize") view().endPreview();
    if (held.kind === "move") scene?.endSnap?.();
    if (held.kind === "connect") scene?.liveConnector?.(null);
  };

  /** Places a new item at a press, selects it, opens its text, and returns to Select. */
  const place = (tool: "shape" | "text" | "sticky" | "mindmap" | "table", point: ViewPoint) => {
    const x = Math.round(point.x);
    const y = Math.round(point.y);
    let input: ItemInput;
    if (tool === "shape") {
      const size = state.shape === "circle" ? { width: 120, height: 120 } : DEFAULT_SHAPE_SIZE;
      input = { type: "shape", shape: state.shape, color: state.colours.shape, x: x - size.width / 2, y: y - size.height / 2, ...size };
    } else if (tool === "text") {
      input = { type: "text", color: state.colours.text, fontSize: state.fontSize, x, y };
    } else if (tool === "table") {
      // A new table is an empty 3 by 3 grid, centred on the press (ADR-0254).
      const { width, height } = DEFAULT_TABLE_SIZE;
      input = { type: "table", x: x - width / 2, y: y - height / 2 };
    } else if (tool === "mindmap") {
      // A new mind map is its central topic, centred on the press.
      const size = { width: 160, height: 46 };
      input = { type: "topic", text: ROOT_TOPIC_TEXT, color: state.colours.topic, x: x - size.width / 2, y: y - size.height / 2 };
    } else {
      const half = DEFAULT_STICKY_ITEM_SIZE / 2;
      input = { type: "sticky", color: state.colours.sticky, x: x - half, y: y - half };
    }
    const ids: string[] = [];
    write("add", ids, () => {
      ids.push(addItem(deps.doc, input).id);
    });
    const [id] = ids;
    set({ tool: "select" });
    if (id === undefined) return;
    select([id]);
    if (tool === "table") openCell(id, 0, 0);
    else openEditor(id);
  };

  const addTopic = (where: "child" | "sibling") => {
    if (!deps.canEdit() || state.selected.size !== 1) return;
    const [only] = state.selected;
    const topic = deps.items().find((item) => item.id === only);
    if (!topic || topic.type !== "topic") return;
    // A root has no sibling, so Enter on a root adds a child, as most mind map tools do.
    const parent = where === "child" || topic.parent === undefined ? topic.id : topic.parent;
    // The layout places the new topic in the same write, so its own place counts for nothing.
    const side = where === "sibling" && topic.side !== undefined ? { side: topic.side } : {};
    const input: ItemInput = { type: "topic", text: NEW_TOPIC_TEXT, color: topic.color, parent, x: 0, y: 0, ...side };
    const ids: string[] = [];
    write("add", ids, () => {
      ids.push(addItem(deps.doc, input).id);
    });
    const [id] = ids;
    if (id === undefined) return;
    select([id]);
    openEditor(id);
  };

  const onHandle = (item: Item, point: ViewPoint): boolean => {
    const reach = (ITEM_HANDLE_SIZE / 2 + 4) / (scene?.scale() ?? 1);
    return Math.abs(point.x - (item.x + item.width)) <= reach && Math.abs(point.y - (item.y + item.height)) <= reach;
  };

  const pressSelect = (press: ItemPress, point: ViewPoint): boolean => {
    const items = deps.items();
    if (state.selected.size === 1) {
      const [only] = state.selected;
      const item = items.find((known) => known.id === only);
      // A topic takes its size from its text, so it has no resize handle (ADR-0248).
      if (item && !item.locked && item.type !== "topic" && onHandle(item, point)) {
        gesture = { kind: "resize", from: point, item, last: point };
        return true;
      }
    }
    const hit = itemAt(items, point, tolerance());
    if (!hit) {
      lastPress = null;
      // A press on a sticky stays with the sticky paths. A press on a connector line selects it (ADR-0243).
      const line = scene?.stickyAt?.(point) ? null : (scene?.connectorAt?.(point, tolerance()) ?? null);
      if (line !== null) {
        selectConnector(line);
        gesture = { kind: "press" };
        return true;
      }
      clearSelection();
      return false;
    }
    const time = now();
    const again = lastPress !== null && lastPress.id === hit.id && time - lastPress.time <= ITEM_DOUBLE_PRESS_MS;
    lastPress = { id: hit.id, time };
    gesture = { kind: "press" };
    if (press.shift) {
      const next = new Set(state.selected);
      if (next.has(hit.id)) next.delete(hit.id);
      else next.add(hit.id);
      select([...next]);
      return true;
    }
    if (again && hasText(hit) && !hit.locked) {
      lastPress = null;
      select([hit.id]);
      openEditor(hit.id);
      return true;
    }
    if (again && hit.type === "table" && !hit.locked) {
      lastPress = null;
      select([hit.id]);
      const cell = tableCellAt(hit, point);
      if (cell) openCell(hit.id, cell.row, cell.col);
      return true;
    }
    if (!state.selected.has(hit.id)) select([hit.id]);
    if (hit.locked) return true;
    const movers = dragged(
      items,
      items.filter((item) => state.selected.has(item.id) && !item.locked),
    );
    if (movers.length > 0) gesture = { kind: "move", from: point, items: movers, moved: false, last: point, offset: { dx: 0, dy: 0 }, free: press.alt === true };
    return true;
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    attach(link) {
      cancel();
      scene = link;
    },
    setTool(tool) {
      const next = deps.canEdit() ? tool : "select";
      if (next === state.tool) return;
      cancel();
      set({ tool: next });
    },
    select(ids) {
      select(ids);
    },
    clearSelection,
    selectConnector,
    setConnectorStyle(style) {
      set({ connectorStyle: style });
      restyleConnector({ style });
    },
    setConnectorArrow(arrow) {
      set({ connectorArrow: arrow });
      restyleConnector({ arrow });
    },
    setConnectorLabel(label) {
      restyleConnector({ label });
    },
    deleteConnector: deleteChosenConnector,
    layout(action) {
      const ids = selectedItems().map((item) => item.id);
      if (ids.length < 2 || !deps.canEdit()) return;
      write("arrange", ids, () => {
        applyLayout(deps.doc, ids, action);
      });
    },
    setSnapGrid(on) {
      if (on === state.snapGrid) return;
      set({ snapGrid: on });
      deps.saveSnapGrid?.(on);
    },
    pickColour(colour) {
      const colours = { ...state.colours };
      const own = typeOfTool(state.tool);
      if (own) colours[own] = colour;
      for (const item of selectedItems()) colours[item.type] = colour;
      set({ colours });
      restyle((item) => (item.color === colour ? null : { color: colour }));
    },
    pickShape(shape) {
      set({ shape });
      restyle((item) => (item.type !== "shape" || item.shape === shape ? null : { shape }));
    },
    pickFontSize(size) {
      set({ fontSize: size });
      restyle((item) => {
        if (item.type !== "text" || item.fontSize === size) return null;
        const old = item.fontSize ?? DEFAULT_FONT_SIZE;
        return { fontSize: size, height: Math.max(textHeight(item.text ?? "", size), Math.round((item.height * size) / old)) };
      });
    },
    setTags(tags) {
      if (!deps.canEdit()) return;
      restyle(() => ({ tags: [...tags] }));
    },
    toggleLock() {
      const chosen = selectedItems();
      if (chosen.length === 0) return;
      const lock = !chosen.every((item) => item.locked);
      write(
        "lock",
        chosen.map((item) => item.id),
        () => {
          for (const item of chosen) updateItem(deps.doc, item.id, { locked: lock });
        },
      );
    },
    bringToFront() {
      const items = deps.items();
      const chosen = items.filter((item) => state.selected.has(item.id));
      if (chosen.length === 0) return;
      const top = Math.floor(items.reduce((highest, item) => Math.max(highest, item.z), 0));
      write(
        "bring to front",
        chosen.map((item) => item.id),
        () => {
          chosen.forEach((item, index) => updateItem(deps.doc, item.id, { z: top + 1 + index }));
        },
      );
    },
    deleteSelected,
    openEditor,
    openCell,
    commitCell(id, row, col, text) {
      if (state.editing === id) set({ editing: null, cell: null });
      if (!deps.canEdit()) return;
      const item = getItem(deps.doc, id);
      if (!item || item.locked || item.type !== "table" || item.cells?.[row]?.[col] === undefined || item.cells[row]![col] === text) return;
      write("edit", [id], () => {
        editTableCells(deps.doc, id, [{ row, col, text }]);
      });
    },
    tableLine(action, axis) {
      if (!deps.canEdit() || state.selected.size !== 1) return;
      const [only] = state.selected;
      const item = only === undefined ? undefined : getItem(deps.doc, only);
      if (!item || item.locked || item.type !== "table" || !item.cells) return;
      const count = axis === "row" ? item.cells.length : item.cells[0]!.length;
      write(action === "insert" ? "add" : "edit", [item.id], () => {
        if (action === "insert") tableInsert(deps.doc, item.id, axis, count);
        else tableRemove(deps.doc, item.id, axis, count - 1);
      });
    },
    commitText(id, text, height) {
      if (state.editing === id) set({ editing: null, cell: null });
      if (!deps.canEdit()) return;
      const item = getItem(deps.doc, id);
      if (!item || item.locked) return;
      if (item.type === "text" && text.trim() === "") {
        // An empty free text leaves no item behind. Its add step then undoes nothing.
        deleteItems(deps.doc, [id]);
        select([...state.selected].filter((known) => known !== id));
        return;
      }
      const patch: ItemPatch = {};
      if (text !== item.text) patch.text = text;
      if (item.type === "text") {
        const fit = textHeight(text, item.fontSize ?? DEFAULT_FONT_SIZE, height);
        if (fit !== item.height) patch.height = fit;
      }
      if (Object.keys(patch).length === 0) return;
      write("edit", [id], () => {
        updateItem(deps.doc, id, patch);
      });
    },
    down(press) {
      if (!deps.canEdit() || !scene) return false;
      if (scene.touchActive()) {
        cancel();
        return false;
      }
      cancel();
      if (press.button !== 0) return false;
      const point = { x: press.x, y: press.y };
      const { tool } = state;
      if (tool === "select") return pressSelect(press, point);
      if (tool === "pen" || tool === "highlighter") {
        gesture = { kind: "stroke", tool, color: state.colours.stroke, points: [point.x, point.y] };
        view().liveStroke(gesture.points, { tool, color: gesture.color });
        return true;
      }
      if (tool === "connector") {
        const from = scene.endAt?.(point) ?? null;
        gesture = from === null ? { kind: "press" } : { kind: "connect", from };
        if (from !== null) scene.liveConnector?.(from, point);
        return true;
      }
      if (tool === "eraser") {
        const path = [point.x, point.y];
        const hits = new Set(strokesNear(deps.items(), path, tolerance()));
        gesture = { kind: "erase", path, hits };
        if (hits.size > 0) view().hide(hits);
        return true;
      }
      place(tool, point);
      gesture = { kind: "press" };
      return true;
    },
    move(points, free = false) {
      const held = gesture;
      if (!held) return false;
      if (scene?.touchActive()) {
        cancel();
        return false;
      }
      const last = points.at(-1);
      if (!last) return true;
      switch (held.kind) {
        case "stroke":
          for (const point of points) held.points.push(point.x, point.y);
          view().liveStroke(held.points, { tool: held.tool, color: held.color });
          break;
        case "erase": {
          const from = held.path.slice(-2);
          const segment = [...from];
          for (const point of points) segment.push(point.x, point.y);
          held.path.push(...segment.slice(2));
          const fresh = strokesNear(deps.items(), segment, tolerance()).filter((id) => !held.hits.has(id));
          for (const id of fresh) held.hits.add(id);
          if (fresh.length > 0) view().hide(fresh);
          break;
        }
        case "move": {
          held.last = last;
          held.free = free;
          const raw = { dx: Math.round(last.x - held.from.x), dy: Math.round(last.y - held.from.y) };
          const snap = scene?.snapMove;
          const { dx, dy } = snap ? snap(held.items.map((item) => item.id), raw, free) : raw;
          held.offset = { dx, dy };
          held.moved = held.moved || raw.dx !== 0 || raw.dy !== 0;
          view().preview(held.items.map((item) => ({ ...item, x: item.x + dx, y: item.y + dy })));
          break;
        }
        case "connect":
          scene?.liveConnector?.(held.from, last);
          break;
        case "resize": {
          held.last = last;
          view().preview([resized(held.item, held.from, last)]);
          break;
        }
        case "press":
          break;
      }
      return true;
    },
    up(point) {
      const held = gesture;
      gesture = null;
      if (!held) return false;
      switch (held.kind) {
        case "stroke": {
          view().liveStroke(null);
          const input = strokeFromPoints(held.points, { tool: held.tool, color: held.color });
          const ids: string[] = [];
          write("draw", ids, () => {
            ids.push(addItem(deps.doc, input).id);
          });
          break;
        }
        case "erase": {
          const ids = [...held.hits];
          if (ids.length > 0) {
            write("erase", ids, () => {
              deleteItems(deps.doc, ids);
            });
          }
          view().showAll();
          break;
        }
        case "move": {
          scene?.endSnap?.();
          const last = point ?? held.last;
          const raw = { dx: Math.round(last.x - held.from.x), dy: Math.round(last.y - held.from.y) };
          const snap = scene?.snapMove;
          const { dx, dy } = snap && (raw.dx !== 0 || raw.dy !== 0) ? snap(held.items.map((item) => item.id), raw, held.free) : raw;
          scene?.endSnap?.();
          const wrote =
            (dx !== 0 || dy !== 0) &&
            write(
              "move",
              held.items.map((item) => item.id),
              () => {
                // A topic below the root follows the layout, so only the root of a map takes the move (ADR-0248).
                for (const item of held.items) {
                  if (item.type === "topic" && item.parent !== undefined) continue;
                  updateItem(deps.doc, item.id, { x: item.x + dx, y: item.y + dy });
                }
              },
            );
          view().endPreview(wrote);
          break;
        }
        case "resize": {
          const next = resized(held.item, held.from, point ?? held.last);
          const wrote =
            (next.width !== held.item.width || next.height !== held.item.height) &&
            write("resize", [held.item.id], () => {
              updateItem(deps.doc, held.item.id, { width: next.width, height: next.height });
            });
          view().endPreview(wrote);
          break;
        }
        case "connect": {
          scene?.liveConnector?.(null);
          const to = point ? (scene?.endAt?.(point) ?? null) : null;
          if (to === null || to === held.from) break;
          const ids: string[] = [];
          write("connect", [held.from, to], () => {
            ids.push(addConnector(deps.doc, { from: held.from, to, style: state.connectorStyle, arrow: state.connectorArrow }).id);
          });
          set({ tool: "select" });
          if (ids[0] !== undefined) selectConnector(ids[0]);
          break;
        }
        case "press":
          break;
      }
      return true;
    },
    cancel,
    addTopic,
    key(key, options = {}) {
      if (state.editing !== null || !deps.canEdit()) return false;
      if ((key === "Tab" || key === "Enter") && options.onBoard && !options.shift && state.selected.size === 1) {
        const [only] = state.selected;
        if (deps.items().find((item) => item.id === only)?.type === "topic") {
          addTopic(key === "Tab" ? "child" : "sibling");
          return true;
        }
      }
      if (key === "Escape") {
        if (state.tool !== "select") {
          cancel();
          set({ tool: "select" });
          return true;
        }
        if (state.selected.size > 0 || state.connector !== null) {
          clearSelection();
          return true;
        }
        return false;
      }
      if ((key === "Delete" || key === "Backspace") && state.connector !== null) {
        deleteChosenConnector();
        return true;
      }
      if ((key === "Delete" || key === "Backspace") && state.selected.size > 0) {
        deleteSelected();
        return true;
      }
      return false;
    },
    hits(point) {
      return itemAt(deps.items(), point, tolerance()) !== null;
    },
    prune(exists) {
      const kept = [...state.selected].filter(exists);
      const patch: Partial<ItemToolState> = {};
      if (kept.length !== state.selected.size) patch.selected = kept.length === 0 ? NO_IDS : new Set(kept);
      if (state.editing !== null && !exists(state.editing)) patch.editing = null;
      if (Object.keys(patch).length > 0) set(patch);
    },
    pruneConnector(exists) {
      if (state.connector !== null && !exists(state.connector)) set({ connector: null });
    },
  };
}

/** The item as a drag of its corner handle leaves it, at least MIN_RESIZE a side. */
function resized(item: Item, from: ViewPoint, to: ViewPoint): Item {
  const width = Math.max(MIN_RESIZE, Math.round(item.width + to.x - from.x));
  const height = Math.max(MIN_RESIZE, Math.round(item.height + to.y - from.y));
  return { ...item, width, height };
}

/**
 * Feeds the controller from the window in the capture phase, so it sees each pointer before PixiJS
 * does (ADR-0242). A press the controller takes stops there. Every other press passes on to the
 * sticky and stage paths. The scene registers this after its touch listener, which sees every finger first.
 */
export function listenForItemTools(
  canvas: HTMLCanvasElement,
  controller: ItemController,
  toCanvas: (clientX: number, clientY: number) => ViewPoint | null,
): () => void {
  let active: number | null = null;
  // The touch pointers down on the canvas. From the second finger until every finger lifts, the
  // fingers pan and zoom (ADR-0236), so no finger draws, whichever listener runs first.
  const touches = new Set<number>();
  let panning = false;
  const lift = (event: PointerEvent) => {
    if (event.pointerType !== "touch") return;
    touches.delete(event.pointerId);
    if (touches.size === 0) panning = false;
  };
  const stop = (event: Event) => {
    event.stopPropagation();
    event.preventDefault();
  };
  const onDown = (event: PointerEvent) => {
    if (event.pointerType === "touch" && (event.target === canvas || active !== null)) {
      touches.add(event.pointerId);
      if (touches.size > 1) {
        panning = true;
        active = null;
        controller.cancel();
        return;
      }
    }
    if (panning || event.target !== canvas) return;
    const point = toCanvas(event.clientX, event.clientY);
    if (!point) return;
    // A press that the items take gets no focus change, so an open item text writes itself here first.
    const open = document.activeElement;
    if (open instanceof HTMLTextAreaElement && open.classList.contains("item-editor")) open.blur();
    const taken = controller.down({ ...point, button: event.button, shift: event.shiftKey, pointerType: event.pointerType, alt: event.altKey });
    if (!taken) return;
    active = event.pointerId;
    stop(event);
    // The lift reaches the page even past the window edge.
    if (typeof canvas.setPointerCapture === "function") {
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // A pointer that has already lifted takes no capture.
      }
    }
  };
  const onMove = (event: PointerEvent) => {
    if (active === null || event.pointerId !== active) return;
    const events = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [];
    const points: ViewPoint[] = [];
    for (const one of events.length > 0 ? events : [event]) {
      const point = toCanvas(one.clientX, one.clientY);
      if (point) points.push(point);
    }
    if (controller.move(points, event.altKey)) stop(event);
    else active = null;
  };
  const onUp = (event: PointerEvent) => {
    lift(event);
    if (active === null || event.pointerId !== active) return;
    active = null;
    const point = toCanvas(event.clientX, event.clientY) ?? undefined;
    if (controller.up(point)) event.stopPropagation();
  };
  const onCancel = (event: PointerEvent) => {
    lift(event);
    if (active === null || event.pointerId !== active) return;
    active = null;
    controller.cancel();
  };
  // A double-click with a draw tool, or on an item, makes no sticky and opens none (ADR-0184).
  const onDoubleClick = (event: MouseEvent) => {
    if (event.target !== canvas) return;
    const point = toCanvas(event.clientX, event.clientY);
    if (!point) return;
    if (controller.getState().tool !== "select" || controller.hits(point)) event.stopPropagation();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || isTextField(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
    // Tab and Enter grow a mind map only from the board itself, never from a focused control.
    const target = event.target;
    const onBoard = target === document.body || (target instanceof HTMLElement && target.classList.contains("canvas-view"));
    if (controller.key(event.key, { shift: event.shiftKey, onBoard })) event.preventDefault();
  };
  const options = { capture: true } as const;
  window.addEventListener("pointerdown", onDown, options);
  window.addEventListener("pointermove", onMove, options);
  window.addEventListener("pointerup", onUp, options);
  window.addEventListener("pointercancel", onCancel, options);
  window.addEventListener("dblclick", onDoubleClick, options);
  document.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("pointerdown", onDown, options);
    window.removeEventListener("pointermove", onMove, options);
    window.removeEventListener("pointerup", onUp, options);
    window.removeEventListener("pointercancel", onCancel, options);
    window.removeEventListener("dblclick", onDoubleClick, options);
    document.removeEventListener("keydown", onKey);
  };
}
