/**
 * The voice icons' side of the proximity SDK's contract 1.1.0 (ADR-0218):
 *
 * - `chat.speaking`, the sorted peer ids of this person and the voices that play on the page, with a
 *   `speaking` event.
 * - `chat.level(peerId)`, from 0 to 1 at the source, with no event, so the cones read it on each frame.
 * - `chat.face(degrees | null)`, which turns this person's ears. 0 is up the page, clockwise.
 * - `person.facing` in `chat.people`, from 0 to 360, or absent.
 *
 * SDK 0.90.0, the vendored version at pin e39c650, has them all (ADR-0219). An older SDK lacks them, so
 * the page checks at run time: the speaking set then stays empty, and nothing turns.
 */
import type { Chat } from "proximity-client";
import type { ProximitySpace } from "./proximity";
import { MEDIUM_LEVEL } from "./voiceIcons";

/** Who speaks, by user id, and how loud, from 0 to 1. */
export interface SpeakingView {
  speaking: ReadonlySet<string>;
  level(userId: string): number;
}

export interface SpeakingSource {
  current(): SpeakingView;
  subscribe(listener: () => void): () => void;
}

export const NO_SPEAKING: SpeakingView = { speaking: new Set(), level: () => 0 };

/** A source with nobody speaking, for pages with no voice. */
export const SILENT_SOURCE: SpeakingSource = { current: () => NO_SPEAKING, subscribe: () => () => {} };

/** The parts of a contract 1.1.0 space that the page reads. An SDK before 0.90.0 lacks them all. */
interface ContractChat {
  speaking: readonly string[];
  on(event: "speaking", handler: (peerIds: readonly string[]) => void): () => void;
  level?(peerId: string): number;
  face?(degrees: number | null): void;
}

function hasSpeaking(chat: Chat): chat is Chat & ContractChat {
  return Array.isArray((chat as Partial<ContractChat>).speaking);
}

/** True when the SDK can turn this person's ears. */
export function canFace(chat: Chat | null): boolean {
  return chat !== null && typeof (chat as Partial<ContractChat>).face === "function";
}

/** Turns this person's ears, or clears the facing with null. It does nothing on an SDK without `face`. */
export function faceIn(chat: Chat | null, degrees: number | null): void {
  if (!chat || !canFace(chat)) return;
  (chat as unknown as Required<Pick<ContractChat, "face">>).face(degrees);
}

/** The way a person faces, as the service reports it, or undefined. A person with many tabs takes the first. */
export function facingOf(chat: Chat | null, userId: string): number | undefined {
  if (!chat) return undefined;
  for (const person of chat.people) {
    const facing = (person as { facing?: unknown }).facing;
    if (person.userId === userId && typeof facing === "number" && Number.isFinite(facing)) return facing;
  }
  return undefined;
}

/**
 * Calls the listener whenever the people of the space's current chat change, and when the chat itself
 * changes. `person.facing` arrives this way.
 */
export function onPeopleOf(space: Pick<ProximitySpace, "chat" | "subscribe">, listener: () => void): () => void {
  let watched: Chat | null = null;
  let stop: (() => void) | undefined;
  const watch = () => {
    const chat = space.chat();
    if (chat === watched) return;
    stop?.();
    watched = chat;
    stop = chat?.on("people", () => listener());
    listener();
  };
  const unsubscribe = space.subscribe(watch);
  watch();
  return () => {
    unsubscribe();
    stop?.();
  };
}

/** The peer ids of each user, so a level reads every tab of a person. */
function peersByUser(chat: Pick<Chat, "people" | "me">): Map<string, string[]> {
  const byUser = new Map<string, string[]>();
  for (const person of [chat.me, ...chat.people]) {
    const peers = byUser.get(person.userId) ?? [];
    if (!peers.includes(person.peerId)) peers.push(person.peerId);
    byUser.set(person.userId, peers);
  }
  return byUser;
}

/** Turns speaking peer ids into user ids, so a person with two tabs speaks once. */
export function speakingUsers(chat: Pick<Chat, "people" | "me">, peerIds: readonly string[]): Set<string> {
  const byPeer = new Map(chat.people.map((person) => [person.peerId, person.userId]));
  byPeer.set(chat.me.peerId, chat.me.userId);
  const users = new Set<string>();
  for (const peerId of peerIds) {
    const userId = byPeer.get(peerId);
    if (userId) users.add(userId);
  }
  return users;
}

/**
 * A view from a set of speaking users. `levelOf` gives a level from 0 to 1, or undefined where the SDK
 * gives none, and then each speaker shows a fixed medium level.
 */
export function speakingView(users: ReadonlySet<string>, levelOf?: ReadonlyMap<string, number> | ((userId: string) => number | undefined)): SpeakingView {
  const read = typeof levelOf === "function" ? levelOf : (userId: string) => levelOf?.get(userId);
  return {
    speaking: users,
    level: (userId) => (users.has(userId) ? Math.max(0, Math.min(1, read(userId) ?? MEDIUM_LEVEL)) : 0),
  };
}

/**
 * A view of a contract 1.1.0 space. The level has no event, so each call reads `chat.level` afresh,
 * and the layer calls it on each frame. A person with two tabs takes the louder.
 */
function chatView(chat: Chat & ContractChat, peerIds: readonly string[]): SpeakingView {
  const users = speakingUsers(chat, peerIds);
  if (typeof chat.level !== "function") return speakingView(users);
  const level = chat.level.bind(chat);
  const byUser = peersByUser(chat);
  return speakingView(users, (userId) => Math.max(0, ...(byUser.get(userId) ?? []).map((peerId) => level(peerId))));
}

/** A test stub that end-to-end screenshots set before the page loads. It changes only this screen's cones. */
declare global {
  var __eventStormingSpeakingStub: Record<string, number> | undefined;
}

function stubView(): SpeakingView | null {
  const stub = globalThis.__eventStormingSpeakingStub;
  if (!stub || typeof stub !== "object") return null;
  const levels = new Map(Object.entries(stub).filter((entry): entry is [string, number] => typeof entry[1] === "number" && Number.isFinite(entry[1])));
  return speakingView(new Set(levels.keys()), levels);
}

/** Follows the speaking list of the board's space, through every rejoin. */
export function speakingFromSpace(space: Pick<ProximitySpace, "chat" | "subscribe">): SpeakingSource {
  const listeners = new Set<() => void>();
  const stub = stubView();
  let view: SpeakingView = stub ?? NO_SPEAKING;
  let watched: Chat | null = null;
  let stop: (() => void) | undefined;

  function publish(next: SpeakingView): void {
    view = next;
    for (const listener of [...listeners]) listener();
  }

  function watch(): void {
    if (stub) return;
    const chat = space.chat();
    if (chat === watched) return;
    stop?.();
    stop = undefined;
    watched = chat;
    if (!chat || !hasSpeaking(chat)) {
      if (view !== NO_SPEAKING) publish(NO_SPEAKING);
      return;
    }
    const read = (peerIds: readonly string[]) => publish(chatView(chat, peerIds));
    stop = chat.on("speaking", read);
    read(chat.speaking);
  }

  space.subscribe(watch);
  watch();
  return {
    current: () => view,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
