// 0000222: join and leave sounds of voice (ADR-0223), with a fake AudioContext and a fake clock.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cueMessage, cuesEnabled, CUES_KEY, createVoiceCues, GAP_MS, RECONNECT_MS, setCuesEnabled, type CueAudio, type CuePerson } from "../src/voiceCues";
import { peopleInVoice } from "../src/VoiceCueRunner";

interface Played {
  frequencies: number[];
  pan: number | null;
}

/** A fake AudioContext that records each chime: its notes in order, and its pan. */
function fakeAudio(): CueAudio & { chimes: Played[] } {
  const chimes: Played[] = [];
  let current: Played | null = null;
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
  const node = () => ({ connect: vi.fn() });
  return {
    chimes,
    currentTime: 0,
    destination: {} as AudioNode,
    createStereoPanner() {
      current = { frequencies: [], pan: null };
      chimes.push(current);
      const panner = { ...node(), pan: param() };
      return new Proxy(panner, {
        get: (target, key) => (key === "pan" ? new Proxy(target.pan, { set: (p, k, v) => ((current!.pan = v as number), Reflect.set(p, k, v)) }) : Reflect.get(target, key)),
      }) as unknown as StereoPannerNode;
    },
    createOscillator() {
      const frequency = param();
      const record = current;
      return {
        ...node(),
        type: "sine",
        frequency: new Proxy(frequency, { set: (p, k, v) => (record!.frequencies.push(v as number), Reflect.set(p, k, v)) }),
        start: vi.fn(),
        stop: vi.fn(),
      } as unknown as OscillatorNode;
    },
    createGain() {
      return { ...node(), gain: param() } as unknown as GainNode;
    },
  };
}

const person = (name: string, pan = 0): CuePerson => ({ name, pan });
const people = (entries: Record<string, CuePerson>) => new Map(Object.entries(entries));

describe("0000222 voice cues", () => {
  let audio: ReturnType<typeof fakeAudio>;
  let announce: ReturnType<typeof vi.fn<(message: string) => void>>;
  let enabled: boolean;

  beforeEach(() => {
    vi.useFakeTimers();
    audio = fakeAudio();
    announce = vi.fn<(message: string) => void>();
    enabled = true;
  });
  afterEach(() => vi.useRealTimers());

  const make = () => createVoiceCues({ audio: () => audio, announce, enabled: () => enabled, now: () => Date.now() });

  it("takes the people already in voice quietly, then chimes a rising pair for a join, panned from the person", () => {
    const cues = make();
    cues.update(people({ a: person("Alice") }));
    vi.runAllTimers();
    expect(audio.chimes).toHaveLength(0);
    cues.update(people({ a: person("Alice"), b: person("Bob", -0.5) }));
    vi.runAllTimers();
    expect(audio.chimes).toEqual([{ frequencies: [659.25, 880], pan: -0.5 }]);
    expect(announce).toHaveBeenCalledWith("Bob joined voice.");
  });

  it("chimes a falling pair for a leave after the reconnect wait", () => {
    const cues = make();
    cues.update(people({ a: person("Alice"), b: person("Bob") }));
    cues.update(people({ a: person("Alice") }));
    vi.advanceTimersByTime(RECONNECT_MS - 1);
    expect(audio.chimes).toHaveLength(0);
    vi.advanceTimersByTime(1);
    vi.runAllTimers();
    expect(audio.chimes[0]?.frequencies).toEqual([880, 659.25]);
    expect(announce).toHaveBeenCalledWith("Bob left voice.");
  });

  it("makes no sound for a leave and a rejoin within 3 seconds", () => {
    const cues = make();
    cues.update(people({ b: person("Bob") }));
    cues.update(people({}));
    vi.advanceTimersByTime(RECONNECT_MS - 500);
    cues.update(people({ b: person("Bob") }));
    vi.runAllTimers();
    expect(audio.chimes).toHaveLength(0);
    expect(announce).not.toHaveBeenCalled();
  });

  it("counts people, not tabs: a second tab of someone in voice is the same user id, so it makes no sound", () => {
    const cues = make();
    cues.update(people({ b: person("Bob") }));
    cues.update(people({ b: person("Bob") }));
    vi.runAllTimers();
    expect(audio.chimes).toHaveLength(0);
  });

  it("plays at most one sound per 1.5 seconds, and joins a burst into one sound and one message", () => {
    const cues = make();
    cues.update(people({}));
    cues.update(people({ b: person("Bob") }));
    vi.advanceTimersByTime(0);
    expect(audio.chimes).toHaveLength(1);
    cues.update(people({ b: person("Bob"), c: person("Cleo") }));
    cues.update(people({ b: person("Bob"), c: person("Cleo"), d: person("Dev") }));
    cues.update(people({ b: person("Bob"), c: person("Cleo"), d: person("Dev"), e: person("Eve") }));
    vi.advanceTimersByTime(GAP_MS - 1);
    expect(audio.chimes).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(audio.chimes).toHaveLength(2);
    // A burst plays from the centre.
    expect(audio.chimes[1]?.pan).toBe(0);
    expect(announce).toHaveBeenLastCalledWith("3 people joined voice.");
  });

  it("keeps the message but plays nothing while the sounds are off, and stops on leaving voice", () => {
    enabled = false;
    const cues = make();
    cues.update(people({}));
    cues.update(people({ b: person("Bob") }));
    vi.runAllTimers();
    expect(audio.chimes).toHaveLength(0);
    expect(announce).toHaveBeenCalledWith("Bob joined voice.");
    enabled = true;
    cues.update(null);
    cues.update(people({ b: person("Bob"), c: person("Cleo") }));
    vi.runAllTimers();
    expect(audio.chimes).toHaveLength(0);
  });

  it("words one sound's message for each mix", () => {
    expect(cueMessage(["Alice", "Bob"], [])).toBe("Alice and Bob joined voice.");
    expect(cueMessage(["Alice"], ["Bob"])).toBe("Alice joined voice. Bob left voice.");
  });

  it("remembers the switch in this browser, on by default", () => {
    localStorage.removeItem(CUES_KEY);
    expect(cuesEnabled()).toBe(true);
    setCuesEnabled(false);
    expect(cuesEnabled()).toBe(false);
    setCuesEnabled(true);
    expect(localStorage.getItem(CUES_KEY)).toBeNull();
  });

  it("lists the other people in voice by user id, skips the own tabs and people out of voice, and pans by position", () => {
    const chat = {
      me: { peerId: "p0", userId: "me", name: "Me", position: { x: 0, y: 0 }, voice: "live" },
      people: [
        { peerId: "p1", userId: "bob", name: "bob", position: { x: 400, y: 0 }, voice: "live" },
        { peerId: "p2", userId: "bob", name: "bob", position: { x: 400, y: 0 }, voice: "muted" },
        { peerId: "p3", userId: "me", name: "Me", position: { x: 0, y: 0 }, voice: "live" },
        { peerId: "p4", userId: "cleo", name: "cleo", position: { x: 0, y: 0 }, voice: "off" },
      ],
    };
    const result = peopleInVoice(chat as never, (id) => (id === "bob" ? "Bob" : undefined), (at) => at.x / 800);
    expect([...result]).toEqual([["bob", { name: "Bob", pan: 0.5 }]]);
  });
});
