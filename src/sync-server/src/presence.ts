/**
 * The presence registry (REQ-001, ADR-0023). It keeps one in-memory map per canvas with one
 * entry per present actor. Nothing stores it, so it resets when the server restarts.
 *
 * An actor stays present while it holds a Yjs connection or an open event stream on the
 * canvas. A REST call keeps it present for 60 s after the call.
 */

import type { Caller } from "./api";
import { cleanFullName } from "@event-storming/board-model";

/** A REST call keeps its actor present this long after the call. */
export const REST_PRESENCE_MS = 60_000;
/** The longest display name. The server cuts a longer `preferred_username` to this length. */
export const MAX_DISPLAY_NAME_LENGTH = 64;
/** A person with no `preferred_username` shows this many subject characters. */
const SUBJECT_PREFIX_LENGTH = 8;

/** An actor as the registry receives it. `id` is the subject or the agent token id. */
export interface PresenceActor {
  kind: "human" | "agent";
  id: string;
  /** The display name, from verified data only. */
  name: string;
}

/** One entry of the registry, as the presence push and the presence route send it. */
export interface PresenceEntry extends PresenceActor {
  /** The ISO time of the actor's latest join or REST call. */
  lastSeenAt: string;
}

/** Hears each presence change with the full sorted list of the canvas. */
export type PresenceListener = (canvasId: string, actors: PresenceEntry[]) => void;

export interface PresenceRegistryOptions {
  onChange: PresenceListener;
}

export interface PresenceRegistry {
  /**
   * Marks the actor present for a Yjs connection or an event stream. Returns a release that
   * ends this hold. A second call of the release does nothing.
   */
  hold: (canvasId: string, actor: PresenceActor) => () => void;
  /** Marks the actor present for 60 s after a REST call. */
  touch: (canvasId: string, actor: PresenceActor) => void;
  /** Gives a present actor a new name and tells the board (ADR-0215). An absent actor stays absent. */
  rename: (canvasId: string, actor: PresenceActor) => void;
  /** The present actors of a canvas: persons first, then agents, each by name and then by id. */
  list: (canvasId: string) => PresenceEntry[];
  /** Clears every REST timer and every entry. */
  stop: () => void;
}

/**
 * The display name of a person: the verified `preferred_username`, cut to 64 code points.
 * With no such claim, or a claim that holds `@`, "Person " plus the first 8 characters of the subject. Never an email.
 */
export function personName(subject: string, username: string | undefined): string {
  // S-002: a username shaped as an email would show the address to every member.
  if (username !== undefined && username.trim().length > 0 && !username.includes("@")) {
    return Array.from(username).slice(0, MAX_DISPLAY_NAME_LENGTH).join("");
  }
  return `Person ${Array.from(subject).slice(0, SUBJECT_PREFIX_LENGTH).join("")}`;
}

/**
 * The full name of a person for the avatar tooltip: the verified `given_name` and `family_name`, joined,
 * trimmed, and cut to 64 code points, or undefined. A name that holds `@` or no letter never shows (ADR-0239).
 */
export function personFullName(givenName: string | undefined, familyName: string | undefined): string | undefined {
  const parts = [givenName, familyName].map((part) => part?.trim() ?? "");
  if (parts.some((part) => part.includes("@"))) return undefined;
  return cleanFullName(parts.filter((part) => part !== "").join(" "));
}

/** The display name of a verified caller: the token name for an agent. */
export function callerName(caller: Caller): string {
  return caller.kind === "agent" ? caller.name : personName(caller.subject, caller.verified.username);
}

/** The registry actor of a verified caller. The id matches the actor that `actorOf` gives. */
export function presenceActorOf(caller: Caller): PresenceActor {
  return {
    kind: caller.kind,
    id: caller.kind === "agent" ? caller.tokenId : caller.subject,
    name: callerName(caller),
  };
}

interface Presence {
  kind: PresenceActor["kind"];
  id: string;
  name: string;
  lastSeenAt: number;
  /** Open Yjs connections and event streams of the actor on the canvas. */
  holds: number;
  /** Set while a REST call keeps the actor present. */
  restTimer?: NodeJS.Timeout;
}

const actorKey = (actor: Pick<PresenceActor, "kind" | "id">) => `${actor.kind}\u0000${actor.id}`;

function compareEntries(a: PresenceEntry, b: PresenceEntry): number {
  if (a.kind !== b.kind) return a.kind === "human" ? -1 : 1;
  if (a.name !== b.name) return a.name < b.name ? -1 : 1;
  if (a.id !== b.id) return a.id < b.id ? -1 : 1;
  return 0;
}

export function createPresenceRegistry(options: PresenceRegistryOptions): PresenceRegistry {
  const { onChange } = options;
  const canvases = new Map<string, Map<string, Presence>>();

  function list(canvasId: string): PresenceEntry[] {
    const actors = canvases.get(canvasId);
    if (!actors) return [];
    return [...actors.values()]
      .map(({ kind, id, name, lastSeenAt }) => ({
        kind,
        id,
        name,
        lastSeenAt: new Date(lastSeenAt).toISOString(),
      }))
      .sort(compareEntries);
  }

  function notify(canvasId: string): void {
    onChange(canvasId, list(canvasId));
  }

  /** Adds the actor or refreshes its entry. Returns the entry and whether the list changed. */
  function see(canvasId: string, actor: PresenceActor): { presence: Presence; changed: boolean } {
    let actors = canvases.get(canvasId);
    if (!actors) {
      actors = new Map();
      canvases.set(canvasId, actors);
    }
    const key = actorKey(actor);
    const known = actors.get(key);
    if (known) {
      known.lastSeenAt = Date.now();
      const renamed = known.name !== actor.name;
      known.name = actor.name;
      return { presence: known, changed: renamed };
    }
    const presence: Presence = { kind: actor.kind, id: actor.id, name: actor.name, lastSeenAt: Date.now(), holds: 0 };
    actors.set(key, presence);
    return { presence, changed: true };
  }

  /** Drops the entry once it holds no link and no REST timer. Returns true when it left. */
  function dropIfIdle(canvasId: string, presence: Presence): boolean {
    if (presence.holds > 0 || presence.restTimer !== undefined) return false;
    const actors = canvases.get(canvasId);
    if (!actors) return false;
    actors.delete(actorKey(presence));
    if (actors.size === 0) canvases.delete(canvasId);
    return true;
  }

  function hold(canvasId: string, actor: PresenceActor): () => void {
    const { presence, changed } = see(canvasId, actor);
    presence.holds += 1;
    if (changed) notify(canvasId);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      presence.holds -= 1;
      if (dropIfIdle(canvasId, presence)) notify(canvasId);
    };
  }

  function touch(canvasId: string, actor: PresenceActor): void {
    const { presence, changed } = see(canvasId, actor);
    clearTimeout(presence.restTimer);
    presence.restTimer = setTimeout(() => {
      presence.restTimer = undefined;
      if (dropIfIdle(canvasId, presence)) notify(canvasId);
    }, REST_PRESENCE_MS);
    // The timer must not keep the process alive after the server stops.
    presence.restTimer.unref?.();
    if (changed) notify(canvasId);
  }

  function rename(canvasId: string, actor: PresenceActor): void {
    const known = canvases.get(canvasId)?.get(actorKey(actor));
    if (!known || known.name === actor.name) return;
    known.name = actor.name;
    notify(canvasId);
  }

  function stop(): void {
    for (const actors of canvases.values()) {
      for (const presence of actors.values()) clearTimeout(presence.restTimer);
    }
    canvases.clear();
  }

  return { hold, touch, rename, list, stop };
}
