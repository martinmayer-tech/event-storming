/**
 * Proximity voice through the proximity service (ADR-0213). The SDK carries the audio through LiveKit,
 * and plays the nearest voices with their place in the room. The page shares one space with chat.
 */
import type { Chat, Person } from "proximity-client";
import type { ProximitySpace } from "./proximity";

/** A person whose voice this browser plays now. */
export interface VoiceTalker {
  peerId: string;
  name: string;
}

export type VoiceError = "microphone-blocked" | "microphone-lost" | "voice-full" | "unavailable";

export type VoiceState =
  | { phase: "idle" }
  | { phase: "joining" }
  | {
      phase: "joined";
      muted: boolean;
      /** The people this browser hears now, by name. */
      talking: VoiceTalker[];
      /** True when this browser plays the voice of at least one other person (ADR-0213). */
      heard: boolean;
    }
  /** `voice-full` rejects joinVoice and unmute, and the person stays in the space, so chat still works. */
  | { phase: "error"; error: VoiceError }
  /** The service is down, the server has no proximity settings, or the service speaks another contract. Everything else works. */
  | { phase: "unavailable"; reason?: "mismatch" }
  /** A cap of the service ended the visit: the space is full, or this person holds too many connections (0000209). */
  | { phase: "full"; reason: "space" | "person" };

export interface VoiceManager {
  /** Asks for the microphone and joins voice. Call it inside a click. It never throws. A failure shows in the state. */
  join(): Promise<void>;
  setMuted(muted: boolean): void;
  /** Leaves voice and turns the microphone off. The page stays in the space for chat. */
  leave(): void;
  /** The current state. The object changes only when the state changes. */
  state(): VoiceState;
  subscribe(listener: () => void): () => void;
}

/** True when the state is joined and this browser hears another person (ADR-0213). */
export function isVoiceHeard(state: VoiceState): boolean {
  return state.phase === "joined" && state.heard;
}

/**
 * Calls the listener once, the first time this browser hears another person in voice, then stops
 * listening. The page keeps the result, so leaving voice never undoes a finished voice step.
 * Returns the unsubscribe.
 */
export function onceVoiceHeard(manager: VoiceManager, listener: () => void): () => void {
  if (isVoiceHeard(manager.state())) {
    listener();
    return () => {};
  }
  const unsubscribe = manager.subscribe(() => {
    if (!isVoiceHeard(manager.state())) return;
    unsubscribe();
    listener();
  });
  return unsubscribe;
}

const ERRORS: Record<string, VoiceError> = {
  "microphone-blocked": "microphone-blocked",
  "microphone-missing": "microphone-blocked",
  // The browser or the phone ended the microphone, such as after a call or a lock (0000214).
  "microphone-lost": "microphone-lost",
  "voice-full": "voice-full",
};

function errorCode(error: unknown): string {
  return typeof error === "object" && error !== null && typeof (error as { code?: unknown }).code === "string"
    ? (error as { code: string }).code
    : "";
}

/** The name the rest of the page shows for a subject, or undefined when it knows none. */
export type NameOf = (userId: string) => string | undefined;

/** A name to show: the page's own name for the person first, so every panel agrees. The page writes it as text, never as HTML. */
function shownName(person: Person | undefined, nameOf: NameOf): string {
  const own = person ? nameOf(person.userId) : undefined;
  const name = own ?? person?.name.trim() ?? "";
  return name === "" ? "Someone" : name;
}

function sameTalkers(a: readonly VoiceTalker[], b: readonly VoiceTalker[]): boolean {
  return a.length === b.length && a.every((talker, index) => talker.peerId === b[index]?.peerId && talker.name === b[index]?.name);
}

/** Builds the voice manager. It asks for no microphone until `join`. */
export function createVoiceManager(space: ProximitySpace, nameOf: NameOf = () => undefined): VoiceManager {
  const listeners = new Set<() => void>();
  let state: VoiceState = { phase: "idle" };
  /** The last failure, shown until the next join. */
  let failure: VoiceError | null = null;
  let joining = false;
  let watched: Chat | null = null;
  let unwatch: (() => void)[] = [];

  function setState(next: VoiceState): void {
    if (next.phase === state.phase) {
      if (next.phase === "full" && state.phase === "full" && next.reason === state.reason) return;
      if (next.phase === "unavailable" && state.phase === "unavailable" && next.reason === state.reason) return;
      if (next.phase !== "joined" && next.phase !== "error" && next.phase !== "full" && next.phase !== "unavailable") return;
      if (next.phase === "error" && state.phase === "error" && next.error === state.error) return;
      if (next.phase === "joined" && state.phase === "joined" && next.muted === state.muted && sameTalkers(next.talking, state.talking)) return;
    }
    state = next;
    for (const listener of [...listeners]) listener();
  }

  function derive(): void {
    const chat = space.chat();
    const status = space.status();
    if (!chat) {
      if (joining) return setState({ phase: "joining" });
      if (status === "full") return setState({ phase: "full", reason: "space" });
      if (status === "too-many") return setState({ phase: "full", reason: "person" });
      if (status === "mismatch") return setState({ phase: "unavailable", reason: "mismatch" });
      if (status === "unavailable" || status === "closed") return setState({ phase: "unavailable" });
      return setState(failure ? { phase: "error", error: failure } : { phase: "idle" });
    }
    if (!chat.voice.available) return setState({ phase: "unavailable" });
    if (chat.voice.status === "off") {
      if (joining) return setState({ phase: "joining" });
      return setState(failure ? { phase: "error", error: failure } : { phase: "idle" });
    }
    if (chat.voice.status === "joining") return setState({ phase: "joining" });
    // `hearing` holds peer ids. One person with two tabs has two peers, so the list shows each person once,
    // and the person's own other tabs never count as someone heard (0000209).
    const byPeer = new Map(chat.people.map((person) => [person.peerId, person]));
    const seen = new Set<string>();
    const talking: VoiceTalker[] = [];
    for (const peerId of [...chat.hearing].sort()) {
      const person = byPeer.get(peerId);
      if (peerId === chat.me.peerId || person?.userId === chat.me.userId) continue;
      const key = person ? `user:${person.userId}` : `peer:${peerId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      talking.push({ peerId, name: shownName(person, nameOf) });
    }
    talking.sort((a, b) => a.name.localeCompare(b.name) || (a.peerId < b.peerId ? -1 : 1));
    setState({ phase: "joined", muted: chat.voice.muted, talking, heard: talking.length > 0 });
  }

  /** Follows the events of the current space, so the state tracks voice, people, and hearing. */
  function watch(): void {
    const chat = space.chat();
    if (chat !== watched) {
      for (const stop of unwatch) stop();
      watched = chat;
      unwatch = chat
        ? [
            chat.on("voice", derive),
            chat.on("people", derive),
            chat.on("hearing", derive),
            // A microphone that ends during a call ends voice, and the panel says why.
            chat.on("error", (error) => {
              if (errorCode(error) !== "microphone-lost") return;
              failure = "microphone-lost";
              derive();
            }),
          ]
        : [];
    }
    derive();
  }

  space.subscribe(watch);
  watch();

  return {
    async join() {
      if (joining || state.phase === "joined") return;
      joining = true;
      failure = null;
      derive();
      try {
        const chat = await space.connect();
        if (!chat) return;
        watch();
        await chat.joinVoice();
      } catch (error) {
        const code = errorCode(error);
        if (code !== "voice-cancelled") failure = ERRORS[code] ?? "unavailable";
      } finally {
        joining = false;
        watch();
      }
    },
    setMuted(muted) {
      const chat = space.chat();
      if (!chat) return;
      if (muted) chat.mute();
      else
        void chat.unmute().catch((error: unknown) => {
          failure = ERRORS[errorCode(error)] ?? "unavailable";
          derive();
        });
    },
    leave() {
      joining = false;
      failure = null;
      space.chat()?.leaveVoice();
      derive();
    },
    state: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
