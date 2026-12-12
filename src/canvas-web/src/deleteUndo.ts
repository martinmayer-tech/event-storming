/**
 * Undo for the page's own sticky deletes (0000041, ADR-0056). A Y.UndoManager tracks only the
 * delete origin of this page, so edits, moves, and other people's changes never enter its stack.
 */

import { deleteSticky, STICKIES_ROOT } from "@event-storming/board-model";
import { useEffect, useRef, useState } from "react";
import * as Y from "yjs";

export interface DeleteUndo {
  /** Deletes the sticky as one undo step. Answers false when no such sticky exists. */
  remove(id: string): boolean;
  /** Restores the latest delete and answers its sticky id, or null on an empty stack. */
  undo(): string | null;
  /** True while the stack holds a delete. */
  canUndo: boolean;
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
  /** The sticky id of the stack item the last undo applied, or null. */
  restored: string | null;
}

/** The meta key that holds the sticky id on each stack item (ADR-0078). */
const STICKY_ID = "stickyId";

export function useDeleteUndo(doc: Y.Doc): DeleteUndo {
  const state = useRef<UndoState | null>(null);
  const [canUndo, setCanUndo] = useState(false);

  // The manager lives with the effect, so a remount under StrictMode builds a fresh one.
  useEffect(() => {
    // The origin object is unique to this page and document.
    const origin = { source: "sticky-delete" };
    const manager = new Y.UndoManager(doc.getMap(STICKIES_ROOT), {
      trackedOrigins: new Set([origin]),
      // Each delete is its own step, however fast the next one follows.
      captureTimeout: 0,
    });
    const update = () => setCanUndo(manager.undoStack.length > 0);
    manager.on("stack-item-added", update);
    manager.on("stack-item-popped", update);
    // Yjs skips an item whose undo changes nothing and pops the next one. Only the applied
    // item fires this event, so its meta names the sticky that came back (ADR-0078).
    manager.on("stack-item-popped", (event: { stackItem: { meta: Map<string, unknown> } }) => {
      const id = event.stackItem.meta.get(STICKY_ID);
      if (state.current) state.current.restored = typeof id === "string" ? id : null;
    });
    state.current = { manager, origin, restored: null };
    setCanUndo(false);
    return () => {
      state.current = null;
      manager.destroy();
    };
  }, [doc]);

  return {
    canUndo,
    remove(id) {
      const current = state.current;
      let removed = false;
      doc.transact(() => {
        removed = deleteSticky(doc, id);
      }, current?.origin ?? null);
      // The delete added one stack item: it carries the sticky id from here on.
      if (removed) current?.manager.undoStack.at(-1)?.meta.set(STICKY_ID, id);
      return removed;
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
