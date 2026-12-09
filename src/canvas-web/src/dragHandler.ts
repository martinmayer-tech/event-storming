/** A position on the canvas, in scene pixels. */
export type Point = { x: number; y: number };

/** The position a drag gives its sticky. */
export type DragPosition = Point & { id: string };

/** Writes the end position of a drag. */
export type CommitMove = (id: string, position: Point) => void;

export type DragHandler = {
  /** Starts a drag of a sticky at `origin`, grabbed at `pointer`. */
  start(id: string, origin: Point, pointer: Point): void;
  /** Gives the new sticky position, or null when no drag runs. */
  move(pointer: Point): DragPosition | null;
  /** Ends the drag and writes its end position once. */
  end(pointer: Point): void;
  /** The id of the dragged sticky, or null. */
  activeId(): string | null;
};

type ActiveDrag = { id: string; offset: Point };

/**
 * Tracks one drag apart from PixiJS. A move only reports a position;
 * the end writes it once through `commit` (NFR-004).
 */
export function createDragHandler(commit: CommitMove): DragHandler {
  let active: ActiveDrag | null = null;

  function positionAt(drag: ActiveDrag, pointer: Point): DragPosition {
    return {
      id: drag.id,
      x: pointer.x - drag.offset.x,
      y: pointer.y - drag.offset.y,
    };
  }

  return {
    start(id, origin, pointer) {
      active = {
        id,
        offset: { x: pointer.x - origin.x, y: pointer.y - origin.y },
      };
    },
    move(pointer) {
      return active ? positionAt(active, pointer) : null;
    },
    end(pointer) {
      if (!active) {
        return;
      }
      const { id, x, y } = positionAt(active, pointer);
      active = null;
      commit(id, { x, y });
    },
    activeId() {
      return active?.id ?? null;
    },
  };
}
