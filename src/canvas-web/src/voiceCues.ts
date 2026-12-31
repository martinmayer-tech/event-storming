/**
 * Join and leave sounds of voice (0000222, ADR-0223). While this person is in voice, a short chime plays when
 * another person joins or leaves the same voice: nearby voice on the board, or a conversation's voice. The page
 * makes the sound with Web Audio on its own context, so it never reaches the microphone or the voice service.
 *
 * - People count, not tabs: the engine keys on user ids, so a second tab of someone in voice makes no sound.
 * - A leave waits 3 s. A rejoin in that time cancels both, so a reconnect makes no sound.
 * - At most one sound plays per 1.5 s. Changes in between join one sound and one message.
 * - Joining voice yourself takes the people already there quietly.
 */

/** A person in the voice, by user id. `pan` runs from -1 at the left to 1 at the right. */
export interface CuePerson {
  name: string;
  pan: number;
}

/** The parts of Web Audio that the cues use. A test passes a fake. */
export interface CueAudio {
  readonly currentTime: number;
  readonly destination: AudioNode;
  readonly state?: string;
  resume?(): Promise<void>;
  createOscillator(): OscillatorNode;
  createGain(): GainNode;
  createStereoPanner?(): StereoPannerNode;
}

export interface VoiceCueOptions {
  /** The audio context, made on first use. Null where the browser has none. */
  audio(): CueAudio | null;
  announce(message: string): void;
  /** False while the person turned the sounds off. Messages still go to the live region. */
  enabled(): boolean;
  now?: () => number;
  setTimer?: (callback: () => void, ms: number) => unknown;
  clearTimer?: (timer: unknown) => void;
}

export interface VoiceCues {
  /** The other people in the same voice now, or null when this person is in no voice. */
  update(people: ReadonlyMap<string, CuePerson> | null): void;
  stop(): void;
}

export const RECONNECT_MS = 3000;
export const GAP_MS = 1500;
const JOIN_NOTES = [659.25, 880] as const;
const LEAVE_NOTES = [880, 659.25] as const;
const NOTE_S = 0.16;
const VOLUME = 0.06;

/** Plays two soft notes, rising for a join and falling for a leave, in under half a second. */
export function playChime(audio: CueAudio, kind: "join" | "leave", pan = 0): void {
  if (audio.state === "suspended") void audio.resume?.().catch(() => {});
  const start = audio.currentTime + 0.01;
  const panner = audio.createStereoPanner?.();
  if (panner) {
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    panner.connect(audio.destination);
  }
  const out = panner ?? audio.destination;
  (kind === "join" ? JOIN_NOTES : LEAVE_NOTES).forEach((frequency, index) => {
    const at = start + index * (NOTE_S - 0.02);
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = "sine";
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(VOLUME, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + NOTE_S + 0.1);
    tone.connect(gain);
    gain.connect(out);
    tone.start(at);
    tone.stop(at + NOTE_S + 0.12);
  });
}

function names(list: readonly string[]): string {
  if (list.length === 1) return list[0]!;
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.length} people`;
}

/** The polite message of one sound, such as "Alice joined voice." */
export function cueMessage(joined: readonly string[], left: readonly string[]): string {
  const parts: string[] = [];
  if (joined.length > 0) parts.push(`${names(joined)} joined voice.`);
  if (left.length > 0) parts.push(`${names(left)} left voice.`);
  return parts.join(" ");
}

export function createVoiceCues(options: VoiceCueOptions): VoiceCues {
  const now = options.now ?? (() => Date.now());
  const setTimer = options.setTimer ?? ((callback: () => void, ms: number) => setTimeout(callback, ms));
  const clearTimer = options.clearTimer ?? ((timer: unknown) => clearTimeout(timer as ReturnType<typeof setTimeout>));

  let known: Map<string, CuePerson> | null = null;
  /** Leaves that wait out a possible reconnect, by user id. */
  const leaving = new Map<string, { person: CuePerson; timer: unknown }>();
  /** Changes that wait for the next free slot. */
  let joined = new Map<string, CuePerson>();
  let left = new Map<string, CuePerson>();
  let lastPlayed = -Infinity;
  let flushTimer: unknown = null;

  function flush(): void {
    flushTimer = null;
    if (joined.size === 0 && left.size === 0) return;
    const joins = [...joined.values()];
    const leaves = [...left.values()];
    joined = new Map();
    left = new Map();
    lastPlayed = now();
    options.announce(cueMessage(joins.map((p) => p.name), leaves.map((p) => p.name)));
    if (!options.enabled()) return;
    const audio = options.audio();
    if (!audio) return;
    const kind = joins.length > 0 ? "join" : "leave";
    const only = joins.length + leaves.length === 1 ? (joins[0] ?? leaves[0])! : null;
    playChime(audio, kind, only ? only.pan : 0);
  }

  function schedule(): void {
    if (flushTimer !== null) return;
    const wait = Math.max(0, lastPlayed + GAP_MS - now());
    flushTimer = setTimer(flush, wait);
  }

  function reset(): void {
    for (const { timer } of leaving.values()) clearTimer(timer);
    leaving.clear();
    if (flushTimer !== null) clearTimer(flushTimer);
    flushTimer = null;
    joined = new Map();
    left = new Map();
  }

  return {
    update(people) {
      if (people === null) {
        known = null;
        reset();
        return;
      }
      if (known === null) {
        // Joining voice takes the people already there quietly.
        known = new Map(people);
        return;
      }
      for (const [userId, person] of people) {
        if (known.has(userId)) continue;
        const back = leaving.get(userId);
        if (back) {
          // A reconnect inside the wait makes no sound.
          clearTimer(back.timer);
          leaving.delete(userId);
        } else if (left.has(userId)) {
          left.delete(userId);
        } else {
          joined.set(userId, person);
          schedule();
        }
      }
      for (const [userId, person] of known) {
        if (people.has(userId) || leaving.has(userId)) continue;
        if (joined.delete(userId)) continue;
        const timer = setTimer(() => {
          leaving.delete(userId);
          left.set(userId, person);
          schedule();
        }, RECONNECT_MS);
        leaving.set(userId, { person, timer });
      }
      known = new Map(people);
    },
    stop() {
      known = null;
      reset();
    },
  };
}

/** The stored choice of the join and leave sounds. They stay on unless the person turns them off in this browser. */
export const CUES_KEY = "event-storming.voice-cues";
const cueListeners = new Set<() => void>();

function cueStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function cuesEnabled(): boolean {
  try {
    return cueStorage()?.getItem(CUES_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setCuesEnabled(on: boolean): void {
  try {
    if (on) cueStorage()?.removeItem(CUES_KEY);
    else cueStorage()?.setItem(CUES_KEY, "off");
  } catch {
    // A full or denied store keeps the choice for this page only.
  }
  for (const listener of [...cueListeners]) listener();
}

export function subscribeCues(listener: () => void): () => void {
  cueListeners.add(listener);
  return () => cueListeners.delete(listener);
}
