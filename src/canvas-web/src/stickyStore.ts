/**
 * The board's live list of stickies (ADR-0186). It patches the list by id from the Yjs events, so a
 * change to one sticky reads that sticky alone, and every other sticky keeps its object. The scene and
 * the list rows then skip each sticky whose object stayed the same.
 */

import { compareStickies, getSticky, stickiesOf, type Sticky } from "@event-storming/board-model";
import { useMemo, useSyncExternalStore } from "react";
import type * as Y from "yjs";

export type StickyStore = {
  /** The stickies in list order. The array changes only when a sticky does. */
  list(): readonly Sticky[];
  /** Calls `listener` after each change. Returns the call that stops it. */
  subscribe(listener: () => void): () => void;
};

/** The ids of the stickies that a set of deep events changed, and whether one came or went. */
export function changedIds(
  events: ReadonlyArray<Y.YEvent<Y.AbstractType<unknown>>>,
  root: unknown,
): { ids: Set<string>; membership: boolean } {
  const ids = new Set<string>();
  let membership = false;
  for (const event of events) {
    if (event.target === root) {
      for (const [key, change] of event.changes.keys) {
        ids.add(key);
        if (change.action !== "update") membership = true;
      }
      continue;
    }
    const id = event.path[0];
    if (typeof id === "string") ids.add(id);
  }
  return { ids, membership };
}

/** Builds the store for one document. It listens to the document only while something subscribes. */
export function createStickyStore(doc: Y.Doc): StickyStore {
  const root = stickiesOf(doc);
  const byId = new Map<string, Sticky>();
  let list: readonly Sticky[] = [];
  const listeners = new Set<() => void>();

  function reload(): void {
    byId.clear();
    for (const id of root.keys()) {
      const sticky = getSticky(doc, id);
      if (sticky) byId.set(id, sticky);
    }
    list = Array.from(byId.values()).sort(compareStickies);
  }

  function apply(events: Array<Y.YEvent<Y.AbstractType<unknown>>>): void {
    const { ids, membership } = changedIds(events, root);
    if (ids.size === 0) return;
    let reorder = membership;
    for (const id of ids) {
      const before = byId.get(id);
      const after = getSticky(doc, id);
      if (after) byId.set(id, after);
      else byId.delete(id);
      if (!before || !after || before.createdAt !== after.createdAt) reorder = true;
    }
    // An edit keeps every place in the list, so only the changed entries take new objects.
    list = reorder
      ? Array.from(byId.values()).sort(compareStickies)
      : list.map((sticky) => (ids.has(sticky.id) ? (byId.get(sticky.id) ?? sticky) : sticky));
    for (const listener of listeners) listener();
  }

  reload();
  return {
    list: () => list,
    subscribe(listener) {
      if (listeners.size === 0) {
        // Changes while nobody listened left no events here, so the list reads the document again.
        reload();
        root.observeDeep(apply);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) root.unobserveDeep(apply);
      };
    },
  };
}

/** The stickies of a document in list order, kept current as the document changes. */
export function useStickies(doc: Y.Doc): readonly Sticky[] {
  const store = useMemo(() => createStickyStore(doc), [doc]);
  return useSyncExternalStore(store.subscribe, store.list);
}
