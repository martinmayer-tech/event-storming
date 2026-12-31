import { useEffect, useMemo, useSyncExternalStore } from "react";
import type { Chat } from "proximity-client";
import type { ProximitySpace } from "./proximity";
import { onPeopleOf } from "./speaking";
import type { NameOf, VoiceManager } from "./voice";
import { createVoiceCues, cuesEnabled, type CueAudio, type CuePerson } from "./voiceCues";
import type { VoiceSwitch, VoiceSwitchState } from "./voiceSwitch";

export interface VoiceCueRunnerProps {
  voice: VoiceManager;
  switcher?: VoiceSwitch | null;
  /** The board's own space, of nearby voice. */
  space: ProximitySpace;
  /** The own voice position on the board, for the pan of nearby voice. */
  position(): { x: number; y: number } | null;
  nameOf: NameOf;
  announce(message: string): void;
}

/** One board width of distance pans a sound fully to one side. */
const PAN_SPAN = 800;
const NO_SWITCH: VoiceSwitchState = { active: null, switching: null, notice: null };
const noSubscribe = () => () => {};

let context: AudioContext | null = null;
/** One audio context for the page, made on first use. It plays to the speakers only. */
function pageAudio(): CueAudio | null {
  if (context) return context;
  const Make = typeof window === "undefined" ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
  if (!Make) return null;
  try {
    context = new Make();
  } catch {
    return null;
  }
  return context;
}

/** The other people in a voice, by user id. Tabs of one person count once. */
export function peopleInVoice(chat: Chat | null, nameOf: NameOf, panOf: (at: { x: number; y: number }) => number): Map<string, CuePerson> {
  const people = new Map<string, CuePerson>();
  if (!chat) return people;
  for (const person of chat.people) {
    if (person.voice === "off" || person.userId === chat.me.userId || people.has(person.userId)) continue;
    const name = nameOf(person.userId) ?? (person.name.trim() || "Someone");
    people.set(person.userId, { name, pan: person.position ? panOf(person.position) : 0 });
  }
  return people;
}

/** Plays the join and leave sounds of the voice the person is in, and renders nothing (0000222, ADR-0223). */
export function VoiceCueRunner({ voice, switcher, space, position, nameOf, announce }: VoiceCueRunnerProps) {
  const switchState = useSyncExternalStore(switcher?.subscribe ?? noSubscribe, switcher?.state ?? (() => NO_SWITCH));
  const voiceState = useSyncExternalStore(voice.subscribe, voice.state);
  const active = switcher ? switchState.active : voiceState.phase === "joined" ? ({ kind: "nearby" } as const) : null;
  const activeKey = active ? (active.kind === "nearby" ? "nearby" : `conversation:${active.id}`) : null;
  const cues = useMemo(() => createVoiceCues({ audio: pageAudio, announce, enabled: cuesEnabled }), [announce]);
  useEffect(() => () => cues.stop(), [cues]);

  useEffect(() => {
    if (!activeKey) {
      cues.update(null);
      return;
    }
    const nearby = activeKey === "nearby";
    const watched = nearby ? space : switcher?.sideSpace();
    if (!watched) return;
    // A conversation's voice meets at one point, so its sounds play from the centre.
    const panOf = (at: { x: number; y: number }) => {
      const own = nearby ? position() : null;
      return own ? Math.max(-1, Math.min(1, (at.x - own.x) / PAN_SPAN)) : 0;
    };
    cues.update(null);
    const stop = onPeopleOf(watched, () => cues.update(peopleInVoice(watched.chat(), nameOf, panOf)));
    return () => {
      stop();
      cues.update(null);
    };
  }, [activeKey, cues, space, switcher, position, nameOf]);

  return null;
}
