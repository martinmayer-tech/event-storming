/** A position on the canvas, in scene pixels. */
export type Point = { x: number; y: number };

/** The position a drag gives its sticky. */
export type DragPosition = Point & { id: string };

/** Writes the end position of a drag. */
export type CommitMove = (id: string, position: Point) => void;

/** Writes the end positions of a group drag at once (ADR-0189). */
export type CommitGroupMove = (moves: DragPosition[]) => void;

/**
 * Snaps a drag offset (ADR-0245). It takes the ids in the drag, the offset the pointer gives, and
 * whether Alt or Option is down, and gives the offset to use.
 */
export type SnapDrag = (ids: readonly string[], offset: Point, free: boolean) => Point;

/** A sticky that moves with the grabbed one, and where it started. */
export type DragMember = { id: string; origin: Point };

export type DragHandler = {
  /** Starts a drag of a sticky at `origin`, grabbed at `pointer`. The others move by the same offset. */
  start(id: string, origin: Point, pointer: Point, others?: readonly DragMember[]): void;
  /** Gives the new position of the grabbed sticky, or null when no drag runs. */
  move(pointer: Point): DragPosition | null;
  /** Gives the new position of every sticky in the drag, the grabbed one first. Empty when no drag runs. `free` skips the snap. */
  positions(pointer: Point, free?: boolean): DragPosition[];
  /** Ends the drag and writes its end positions once. */
  end(pointer: Point, free?: boolean): void;
  /** Sets the snap that each position passes through, or none (ADR-0245). */
  setSnap(snap: SnapDrag | null): void;
  /** Ends the drag and writes nothing. */
  cancel(): void;
  /** The id of the grabbed sticky, or null. */
  activeId(): string | null;
  /** Whether the sticky moves in the running drag. */
  isDragged(id: string): boolean;
};

type ActiveDrag = { id: string; origin: Point; pointer: Point; others: readonly DragMember[]; ids: Set<string> };

/**
 * Tracks one drag apart from PixiJS. A move only reports positions;
 * the end writes them once through `commit`, or `commitGroup` for a group (NFR-004, ADR-0189).
 */
export function createDragHandler(commit: CommitMove, commitGroup?: CommitGroupMove): DragHandler {
  let active: ActiveDrag | null = null;
  let snap: SnapDrag | null = null;

  function offsetOf(drag: ActiveDrag, pointer: Point, free: boolean): Point {
    const raw = { x: pointer.x - drag.pointer.x, y: pointer.y - drag.pointer.y };
    if (!snap || (raw.x === 0 && raw.y === 0)) return raw;
    return snap([...drag.ids], raw, free);
  }

  function positionsAt(drag: ActiveDrag, pointer: Point, free = false): DragPosition[] {
    const offset = offsetOf(drag, pointer, free);
    const place = (id: string, origin: Point): DragPosition => ({ id, x: origin.x + offset.x, y: origin.y + offset.y });
    return [place(drag.id, drag.origin), ...drag.others.map((member) => place(member.id, member.origin))];
  }

  return {
    start(id, origin, pointer, others = []) {
      const members = others.filter((member) => member.id !== id);
      active = { id, origin, pointer, others: members, ids: new Set([id, ...members.map((member) => member.id)]) };
    },
    move(pointer) {
      return active ? (positionsAt(active, pointer)[0] ?? null) : null;
    },
    positions(pointer, free = false) {
      return active ? positionsAt(active, pointer, free) : [];
    },
    setSnap(next) {
      snap = next;
    },
    end(pointer, free = false) {
      if (!active) {
        return;
      }
      const drag = active;
      active = null;
      const moves = positionsAt(drag, pointer, free);
      if (drag.others.length > 0 && commitGroup) {
        commitGroup(moves);
        return;
      }
      const [first] = moves;
      if (first) commit(first.id, { x: first.x, y: first.y });
    },
    cancel() {
      active = null;
    },
    activeId() {
      return active?.id ?? null;
    },
    isDragged(id) {
      return active?.ids.has(id) ?? false;
    },
  };
}
