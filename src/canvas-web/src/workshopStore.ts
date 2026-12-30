/**
 * The board's live workshop data (ADR-0191): the facilitator state, the ballots, the pins, the
 * people, and the reactions (ADR-0206). Each part reads its root again only after a change to that root, so a sticky edit leaves the
 * data as the same object and nothing that reads it renders again.
 */
import {
  PEOPLE_ROOT,
  PINS_ROOT,
  REACTIONS_ROOT,
  VOTES_ROOT,
  WORKSHOP_ROOT,
  allReactions,
  peopleOf,
  readWorkshop,
  type PersonReactions,
  type WorkshopState,
} from "@event-storming/board-model";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type * as Y from "yjs";
import type { CanvasSession, SelfInfo } from "./session";

export type WorkshopData = {
  state: WorkshopState;
  /** Each subject's ballot, one sticky id per vote. */
  ballots: ReadonlyMap<string, readonly string[]>;
  /** Each subject's pinned sticky ids. */
  pins: ReadonlyMap<string, readonly string[]>;
  /** Each subject's display name, as the server recorded it. */
  people: ReadonlyMap<string, string>;
  /** Each subject's emoji reactions, by sticky id (ADR-0206). */
  reactions: ReadonlyMap<string, PersonReactions>;
};

type Store = { get(): WorkshopData; subscribe(listener: () => void): () => void };

function idLists(doc: Y.Doc, root: string): Map<string, readonly string[]> {
  const lists = new Map<string, readonly string[]>();
  if (!doc.share.has(root)) return lists;
  for (const [subject, value] of doc.getMap<unknown>(root)) {
    if (Array.isArray(value)) lists.set(subject, value.filter((id): id is string => typeof id === "string"));
  }
  return lists;
}

function readAll(doc: Y.Doc): WorkshopData {
  return {
    state: readWorkshop(doc),
    ballots: idLists(doc, VOTES_ROOT),
    pins: idLists(doc, PINS_ROOT),
    people: peopleOf(doc),
    reactions: allReactions(doc),
  };
}

export function createWorkshopStore(doc: Y.Doc): Store {
  let data = readAll(doc);
  const listeners = new Set<() => void>();
  const notify = () => {
    for (const listener of listeners) listener();
  };
  const roots = {
    workshop: doc.getMap(WORKSHOP_ROOT),
    votes: doc.getMap(VOTES_ROOT),
    pins: doc.getMap(PINS_ROOT),
    people: doc.getMap(PEOPLE_ROOT),
    reactions: doc.getMap(REACTIONS_ROOT),
  };
  const onWorkshop = () => {
    data = { ...data, state: readWorkshop(doc) };
    notify();
  };
  const onVotes = () => {
    data = { ...data, ballots: idLists(doc, VOTES_ROOT) };
    notify();
  };
  const onPins = () => {
    data = { ...data, pins: idLists(doc, PINS_ROOT) };
    notify();
  };
  const onPeople = () => {
    data = { ...data, people: peopleOf(doc) };
    notify();
  };
  const onReactions = () => {
    data = { ...data, reactions: allReactions(doc) };
    notify();
  };
  return {
    get: () => data,
    subscribe(listener) {
      if (listeners.size === 0) {
        data = readAll(doc);
        roots.workshop.observe(onWorkshop);
        roots.votes.observe(onVotes);
        roots.pins.observe(onPins);
        roots.people.observe(onPeople);
        roots.reactions.observe(onReactions);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          roots.workshop.unobserve(onWorkshop);
          roots.votes.unobserve(onVotes);
          roots.pins.unobserve(onPins);
          roots.people.unobserve(onPeople);
          roots.reactions.unobserve(onReactions);
        }
      };
    },
  };
}

/** Subscribes the page to the workshop data of a document. */
export function useWorkshop(doc: Y.Doc): WorkshopData {
  const store = useMemo(() => createWorkshopStore(doc), [doc]);
  return useSyncExternalStore(store.subscribe, store.get);
}

/** Who this page is, from the server's self message. Null until it arrives. */
export function useSelf(session: CanvasSession): SelfInfo | null {
  const [self, setSelf] = useState<SelfInfo | null>(session.self ?? null);
  useEffect(() => {
    setSelf(session.self ?? null);
    return session.onSelf?.((next) => setSelf(next));
  }, [session]);
  return self;
}
