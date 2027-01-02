/**
 * Undo for the page's own sticky deletes (0000041, ADR-0056) and group steps (ADR-0189). A Y.UndoManager
 * tracks only the origin of this page, so single edits and moves and other people's changes never enter
 * its stack.
 */

import { CONNECTORS_ROOT, FRAMES_ROOT, ITEMS_ROOT, LANES_ROOT, deleteSticky, STICKIES_ROOT } from "@event-storming/board-model";
import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";

/** The name of an undo step, which the Undo button reads: "Undo delete", "Undo move", and so on. */
export type UndoStepName = "delete" | "move" | "duplicate" | "kind change" | "connect" | "tidy up" | ItemStepName;

/** The names of the board item steps (ADR-0240): a stroke, an erase, a new item, a text edit, and so on. */
export type ItemStepName = "draw" | "erase" | "add" | "edit" | "restyle" | "lock" | "resize" | "bring to front" | "arrange";

/** The step that an undo reverted, and the stickies or items it named. `items` marks an item step. */
export type UndoneStep = { name: UndoStepName; ids: readonly string[]; items?: true };

export interface DeleteUndo {
  /** Deletes the sticky as one undo step. Answers false when no such sticky exists. */
  remove(id: string): boolean;
  /** Runs `write` as one undo step, for a group of stickies (ADR-0189). */
  step(name: UndoStepName, ids: readonly string[], write: () => void): void;
  /** Runs `write` as one undo step on board items, which names the items and not stickies. */
  itemStep(name: UndoStepName, ids: readonly string[], write: () => void): void;
  /** Reverts the latest step and answers it, or null on an empty stack. */
  undo(): UndoneStep | null;
  /** True while the stack holds a step. */
  canUndo: boolean;
  /** The name of the step that an undo would revert, or null. */
  next: UndoStepName | null;
}

/** Holds for a key press in a field that keeps its own text undo. */
export function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/** Holds for Ctrl+Z or Cmd+Z with no Shift or Alt. */
export function isUndoKey(event: KeyboardEvent): boolean {
  return (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "z";
}

interface UndoState {
  manager: Y.UndoManager;
  origin: object;
  /** The step of the stack item the last undo applied, or null. */
  restored: UndoneStep | null;
}

/** The meta key that holds the step on each stack item (ADR-0078, ADR-0189). */
const STEP = "step";

type StackItem = { meta: Map<string, unknown> };

function stepOf(item: StackItem | undefined): UndoneStep | null {
  const step = item?.meta.get(STEP);
  return step && typeof step === "object" ? (step as UndoneStep) : null;
}

export function useDeleteUndo(doc: Y.Doc): DeleteUndo {
  const state = useRef<UndoState | null>(null);
  const [next, setNext] = useState<UndoStepName | null>(null);

  // The manager lives with the effect, so a remount under StrictMode builds a fresh one.
  useEffect(() => {
    // The origin object is unique to this page and document.
    const origin = { source: "sticky-delete" };
    // The lanes, frames, and connectors join the scope, so a sticky delete takes its connectors back with it
    // and a frame drag reverts with its contents (ADR-0190). The board items join it too (ADR-0240).
    const scope = [STICKIES_ROOT, LANES_ROOT, FRAMES_ROOT, CONNECTORS_ROOT, ITEMS_ROOT].map((root) => doc.getMap(root));
    const manager = new Y.UndoManager(scope, {
      trackedOrigins: new Set([origin]),
      // Each step is its own, however fast the next one follows.
      captureTimeout: 0,
    });
    // The step meta lands after the item, so the name reads at the next change or step call.
    const update = () => setNext(stepOf(manager.undoStack.at(-1) as StackItem | undefined)?.name ?? null);
    manager.on("stack-item-popped", update);
    // Yjs skips an item whose undo changes nothing and pops the next one. Only the applied
    // item fires this event, so its meta names the restored step (ADR-0078).
    manager.on("stack-item-popped", (event: { stackItem: StackItem }) => {
      if (state.current) state.current.restored = stepOf(event.stackItem);
    });
    state.current = { manager, origin, restored: null };
    setNext(null);
    return () => {
      state.current = null;
      manager.destroy();
    };
  }, [doc]);

  /** Runs a write under this page's origin and names the stack item it added. */
  function record(name: UndoStepName, ids: readonly string[], write: () => void, items = false): void {
    const current = state.current;
    const before = current?.manager.undoStack.length ?? 0;
    doc.transact(write, current?.origin ?? null);
    if (!current || current.manager.undoStack.length === before) return;
    // The write added one stack item: it carries the step from here on.
    const step: UndoneStep = items ? { name, ids: [...ids], items: true } : { name, ids: [...ids] };
    current.manager.undoStack.at(-1)?.meta.set(STEP, step);
    setNext(name);
  }

  return {
    canUndo: next !== null,
    next,
    remove(id) {
      let removed = false;
      record("delete", [id], () => {
        removed = deleteSticky(doc, id);
      });
      return removed;
    },
    step(name, ids, write) {
      record(name, ids, write);
    },
    itemStep(name, ids, write) {
      record(name, ids, write, true);
    },
    undo() {
      const current = state.current;
      if (!current) return null;
      current.restored = null;
      if (current.manager.undo() === null) return null;
      return current.restored;
    },
  };
}
