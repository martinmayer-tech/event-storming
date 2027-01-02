/**
 * The board's live list of items (ADR-0240). A change reads again only the entries it touched, so an
 * unchanged item keeps its object and the item layer skips it (ADR-0186). The list never creates the
 * items root: it waits for the first transaction that brings one.
 */
import { ITEMS_ROOT, compareItems, itemsOf, listItems, type Item } from "@event-storming/board-model";
import { useMemo, useSyncExternalStore } from "react";
import * as Y from "yjs";

type Store = { get(): readonly Item[]; subscribe(listener: () => void): () => void };

const NO_ITEMS: readonly Item[] = [];

/** The ids of the items a transaction touched: an entry added, deleted, or changed in a field. */
function touchedIds(transaction: Y.Transaction, root: unknown): Set<string> {
  const touched = new Set<string>();
  for (const [type, keys] of transaction.changed) {
    if (type === root) {
      for (const key of keys) if (key !== null) touched.add(key);
      continue;
    }
    const item = type._item;
    if (item && item.parent === root && typeof item.parentSub === "string") touched.add(item.parentSub);
  }
  return touched;
}

export function createItemStore(doc: Y.Doc): Store {
  let list: readonly Item[] = NO_ITEMS;
  let byId = new Map<string, Item>();
  // Whether the root existed at the last read. Its first arrival reads the whole list.
  let rooted = false;
  const listeners = new Set<() => void>();

  const readAll = () => {
    rooted = doc.share.has(ITEMS_ROOT);
    const fresh = rooted ? listItems(doc) : [];
    const next = new Map<string, Item>();
    for (const item of fresh) next.set(item.id, item);
    byId = next;
    list = fresh.length === 0 ? NO_ITEMS : fresh;
  };

  const readTouched = (ids: Set<string>): boolean => {
    const root = itemsOf(doc);
    let changed = false;
    let reorder = false;
    const replaced = new Map<string, Item>();
    for (const id of ids) {
      const entry = root.get(id);
      const held = byId.get(id);
      if (entry instanceof Y.Map) {
        const item = entry.toJSON() as Item;
        byId.set(id, item);
        changed = true;
        if (!held || held.z !== item.z) reorder = true;
        else replaced.set(id, item);
      } else if (held) {
        byId.delete(id);
        changed = true;
        reorder = true;
      }
    }
    if (!changed) return false;
    if (reorder) {
      list = byId.size === 0 ? NO_ITEMS : [...byId.values()].sort(compareItems);
    } else {
      list = list.map((item) => replaced.get(item.id) ?? item);
    }
    return true;
  };

  const onTransaction = (transaction: Y.Transaction) => {
    if (!doc.share.has(ITEMS_ROOT)) return;
    if (!rooted) {
      readAll();
    } else {
      const ids = touchedIds(transaction, doc.share.get(ITEMS_ROOT)!);
      if (ids.size === 0 || !readTouched(ids)) return;
    }
    for (const listener of listeners) listener();
  };

  return {
    get: () => list,
    subscribe(listener) {
      if (listeners.size === 0) {
        readAll();
        doc.on("afterTransaction", onTransaction);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) doc.off("afterTransaction", onTransaction);
      };
    },
  };
}

/** Subscribes the page to the items of a document, bottom to top. */
export function useItems(doc: Y.Doc): readonly Item[] {
  const store = useMemo(() => createItemStore(doc), [doc]);
  return useSyncExternalStore(store.subscribe, store.get);
}
