import { afterEach, describe, expect, it } from "vitest";
import { canFace, faceIn, facingOf, NO_SPEAKING, onPeopleOf, speakingFromSpace, speakingUsers, speakingView } from "../src/speaking";
import { MEDIUM_LEVEL } from "../src/voiceIcons";

type Handler = (peerIds: readonly string[]) => void;

function chatWith(speaking?: string[]) {
  const handlers = new Set<Handler>();
  const peopleHandlers = new Set<() => void>();
  const chat = {
    me: { peerId: "p-me", userId: "me", name: "Me", position: null, voice: {} },
    people: [
      { peerId: "p-ana-1", userId: "ana", name: "Ana", position: null, voice: {} },
      { peerId: "p-ana-2", userId: "ana", name: "Ana", position: null, voice: {} },
      { peerId: "p-ben", userId: "ben", name: "Ben", position: null, voice: {} },
    ],
    ...(speaking ? { speaking } : {}),
    on(event: string, handler: Handler) {
      const set = event === "people" ? peopleHandlers : handlers;
      if (event === "speaking" || event === "people") set.add(handler as never);
      return () => set.delete(handler as never);
    },
  };
  return { chat, emit: (ids: string[]) => handlers.forEach((handler) => handler(ids)), emitPeople: () => peopleHandlers.forEach((handler) => handler()) };
}

function spaceOf(chat: unknown) {
  return { chat: () => chat as never, subscribe: () => () => {} };
}

/** 0000219: the speaking list of the SDK's contract 1.1.0 feeds the cones (ADR-0218). */
describe("0000219 voice icons: who speaks", () => {
  afterEach(() => {
    globalThis.__eventStormingSpeakingStub = undefined;
  });

  it("maps peer ids to people, merging a person's tabs and including this person", () => {
    const { chat } = chatWith();
    expect([...speakingUsers(chat as never, ["p-ana-1", "p-ana-2", "p-me", "p-gone"])].sort()).toEqual(["ana", "me"]);
  });

  it("gives each speaker a medium level until the SDK gives a level of its own", () => {
    const view = speakingView(new Set(["ana"]));
    expect(view.level("ana")).toBe(MEDIUM_LEVEL);
    expect(view.level("ben")).toBe(0);
    expect(speakingView(new Set(["ana"]), new Map([["ana", 2]])).level("ana")).toBe(1);
  });

  it("follows the list and its event when the SDK has them", () => {
    const { chat, emit } = chatWith(["p-ben"]);
    const source = speakingFromSpace(spaceOf(chat));
    expect([...source.current().speaking]).toEqual(["ben"]);
    let heard = 0;
    source.subscribe(() => (heard += 1));
    emit(["p-ana-2"]);
    expect(heard).toBe(1);
    expect([...source.current().speaking]).toEqual(["ana"]);
  });

  it("stays silent with an SDK before 0.90.0, which has no speaking list", () => {
    const { chat } = chatWith();
    expect(speakingFromSpace(spaceOf(chat)).current()).toBe(NO_SPEAKING);
    expect(speakingFromSpace(spaceOf(null)).current()).toBe(NO_SPEAKING);
  });

  it("reads the screenshot stub instead, when a test sets one before the page loads", () => {
    globalThis.__eventStormingSpeakingStub = { ana: 0.9, bad: Number.NaN };
    const view = speakingFromSpace(spaceOf(null)).current();
    expect([...view.speaking]).toEqual(["ana"]);
    expect(view.level("ana")).toBe(0.9);
  });

  it("reads each speaker's level from chat.level on every call, taking the louder tab", () => {
    const { chat } = chatWith(["p-ana-1", "p-me"]);
    const levels = new Map([
      ["p-ana-1", 0.2],
      ["p-ana-2", 0.7],
      ["p-me", 1],
    ]);
    const source = speakingFromSpace(spaceOf({ ...chat, level: (peerId: string) => levels.get(peerId) ?? 0 }));
    const view = source.current();
    expect(view.level("ana")).toBe(0.7);
    expect(view.level("me")).toBe(1);
    expect(view.level("ben")).toBe(0);
    // The level has no event, so the next frame reads the new value.
    levels.set("p-ana-2", 0.1);
    expect(view.level("ana")).toBe(0.2);
  });

  it("turns the ears through chat.face, and reads person.facing, only on an SDK that has them", () => {
    const faced: Array<number | null> = [];
    const { chat } = chatWith([]);
    const withFace = {
      ...chat,
      people: [...chat.people, { peerId: "p-cy", userId: "cy", name: "Cy", position: null, voice: {}, facing: 270 }],
      face: (degrees: number | null) => faced.push(degrees),
    };
    expect(canFace(withFace as never)).toBe(true);
    faceIn(withFace as never, 90);
    faceIn(withFace as never, null);
    expect(faced).toEqual([90, null]);
    expect(facingOf(withFace as never, "cy")).toBe(270);
    expect(facingOf(withFace as never, "ana")).toBeUndefined();
    // An SDK before 0.90.0 has no face call, so nothing happens.
    expect(canFace(chat as never)).toBe(false);
    expect(() => faceIn(chat as never, 90)).not.toThrow();
    expect(canFace(null)).toBe(false);
  });

  it("0000220: calls back on each change of the people, and follows a new chat", () => {
    const first = chatWith([]);
    const second = chatWith([]);
    let current: unknown = first.chat;
    let spaceChanged: () => void = () => {};
    const space = { chat: () => current as never, subscribe: (listener: () => void) => ((spaceChanged = listener), () => {}) };
    let calls = 0;
    const stop = onPeopleOf(space, () => (calls += 1));
    expect(calls).toBe(1);
    first.emitPeople();
    expect(calls).toBe(2);
    current = second.chat;
    spaceChanged();
    expect(calls).toBe(3);
    // The old chat no longer calls back.
    first.emitPeople();
    second.emitPeople();
    expect(calls).toBe(4);
    stop();
    second.emitPeople();
    expect(calls).toBe(4);
  });
});
