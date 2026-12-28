/**
 * The board's live lists of lanes, frames, and connectors (ADR-0190). Each list reads its root again
 * only after a change to that root, so a sticky edit leaves all three lists as the same objects and the
 * scene skips them.
 */
import {
  CONNECTORS_ROOT,
  FRAMES_ROOT,
  LANES_ROOT,
  STICKIES_ROOT,
  listConnectors,
  listFrames,
  listLanes,
  type Connector,
  type Frame,
  type Lane,
} from "@event-storming/board-model";
import { useMemo, useSyncExternalStore } from "react";
import type * as Y from "yjs";

export type BoardObjects = {
  lanes: readonly Lane[];
  frames: readonly Frame[];
  connectors: readonly Connector[];
};

type Store = { get(): BoardObjects; subscribe(listener: () => void): () => void };

export function createBoardObjectStore(doc: Y.Doc): Store {
  let state: BoardObjects = { lanes: listLanes(doc), frames: listFrames(doc), connectors: listConnectors(doc) };
  const listeners = new Set<() => void>();
  const roots = {
    lanes: doc.getMap(LANES_ROOT),
    frames: doc.getMap(FRAMES_ROOT),
    connectors: doc.getMap(CONNECTORS_ROOT),
    stickies: doc.getMap(STICKIES_ROOT),
  };
  const notify = () => {
    for (const listener of listeners) listener();
  };
  const onLanes = () => {
    state = { ...state, lanes: listLanes(doc) };
    notify();
  };
  const onFrames = () => {
    state = { ...state, frames: listFrames(doc) };
    notify();
  };
  const onConnectors = () => {
    state = { ...state, connectors: listConnectors(doc) };
    notify();
  };
  // A sticky that arrives or goes can bring a connector back into the list or take it out.
  const onStickies = (event: Y.YMapEvent<unknown>) => {
    if (state.connectors.length === 0 && roots.connectors.size === 0) return;
    for (const change of event.changes.keys.values()) {
      if (change.action !== "update") {
        onConnectors();
        return;
      }
    }
  };
  return {
    get: () => state,
    subscribe(listener) {
      if (listeners.size === 0) {
        state = { lanes: listLanes(doc), frames: listFrames(doc), connectors: listConnectors(doc) };
        roots.lanes.observeDeep(onLanes);
        roots.frames.observeDeep(onFrames);
        roots.connectors.observeDeep(onConnectors);
        roots.stickies.observe(onStickies);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          roots.lanes.unobserveDeep(onLanes);
          roots.frames.unobserveDeep(onFrames);
          roots.connectors.unobserveDeep(onConnectors);
          roots.stickies.unobserve(onStickies);
        }
      };
    },
  };
}

/** Subscribes the page to the lanes, frames, and connectors of a document. */
export function useBoardObjects(doc: Y.Doc): BoardObjects {
  const store = useMemo(() => createBoardObjectStore(doc), [doc]);
  return useSyncExternalStore(store.subscribe, store.get);
}
