/**
 * One voice at a time: nearby voice on the board, or the voice of one direct or group conversation
 * (ADR-0216). A conversation's voice lives in its own side space of the proximity service, which
 * admits its members by ticket. Everyone there stands at one point, so all hear each other fully.
 *
 * A switch leaves the old voice before it joins the new one, because two microphone captures in one
 * page are untested, especially in Safari. A failed join leaves the person in no voice, and says so.
 * It never drops them back into nearby voice without a word.
 */
import type { BearerSource } from "./auth";
import { createProximitySpace, type ProximityApi, type ProximitySpace } from "./proximity";
import { createVoiceManager, type NameOf, type VoiceError, type VoiceManager } from "./voice";
import type { JoinOptions, Chat } from "proximity-client";

export type VoiceTarget = { kind: "nearby" } | { kind: "conversation"; id: string; name: string };

export interface VoiceSwitchState {
  /** Where voice runs now, or null for no voice. */
  active: VoiceTarget | null;
  /** The target of a switch that runs. */
  switching: VoiceTarget | null;
  /** Why the last switch or the last conversation voice ended without the person's choice. */
  notice: { target: VoiceTarget; reason: VoiceError | "removed" } | null;
}

export interface VoiceSwitch {
  state(): VoiceSwitchState;
  subscribe(listener: () => void): () => void;
  /** The manager of the active voice, or of nearby voice when none runs. */
  manager(): VoiceManager;
  /** The side space of a conversation voice that runs, or null for nearby voice or none (0000221). */
  sideSpace(): ProximitySpace | null;
  /** Leaves the active voice, then joins the target. Call it inside a click. It never throws. */
  switchTo(target: VoiceTarget): Promise<void>;
  /** Leaves the active voice. */
  leave(): void;
  /** Leaves conversation voice for good, such as when the page closes. */
  close(): void;
}

export interface VoiceSwitchOptions {
  nearby: VoiceManager;
  /** The ticket route of a conversation's side space. */
  ticketsFor: (conversationId: string) => ProximityApi;
  accessToken: BearerSource;
  nameOf?: NameOf;
  /** For tests. */
  joinSpace?: (options: JoinOptions) => Promise<Chat>;
}

/** The point where everyone stands in a side space, so all hear each other at full volume. */
const MEETING_POINT = { x: 0, y: 0 };

function sameTarget(a: VoiceTarget | null, b: VoiceTarget | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind === "nearby" || b.kind === "nearby") return a.kind === b.kind;
  return a.id === b.id;
}

export function createVoiceSwitch(options: VoiceSwitchOptions): VoiceSwitch {
  const { nearby } = options;
  const listeners = new Set<() => void>();
  let state: VoiceSwitchState = { active: null, switching: null, notice: null };
  let side: { space: ProximitySpace; manager: VoiceManager; target: VoiceTarget; stop: () => void } | null = null;
  let generation = 0;

  function set(next: Partial<VoiceSwitchState>): void {
    state = { ...state, ...next };
    for (const listener of [...listeners]) listener();
  }

  // Nearby voice can also start and end from its own buttons, so the switch follows it.
  nearby.subscribe(() => {
    const phase = nearby.state().phase;
    if (state.switching) return;
    if (phase === "joined" && state.active?.kind !== "nearby") {
      closeSide();
      set({ active: { kind: "nearby" }, notice: null });
    } else if (phase !== "joined" && phase !== "joining" && state.active?.kind === "nearby") set({ active: null });
  });

  /** Leaves the side space, which frees one of the person's connections to the service. */
  function closeSide(): void {
    const open = side;
    side = null;
    if (!open) return;
    open.stop();
    open.manager.leave();
    open.space.close();
  }

  function leaveActive(): void {
    if (state.active?.kind === "nearby") nearby.leave();
    closeSide();
  }

  async function joinSide(target: Extract<VoiceTarget, { kind: "conversation" }>, mine: number): Promise<VoiceError | "removed" | null> {
    const space = createProximitySpace({
      api: options.ticketsFor(target.id),
      accessToken: options.accessToken,
      position: () => MEETING_POINT,
      ...(options.joinSpace ? { joinSpace: options.joinSpace } : {}),
    });
    const manager = createVoiceManager(space, options.nameOf);
    // A removal from the group, or a lost board, closes the side space. The person is then in no voice.
    // A drop to `unavailable` waits instead: the SDK can close before it names the removal, and the space
    // tries again, so its next ticket either brings voice back or ends in `closed`.
    const stopStatus = space.subscribe(() => {
      if (side?.space !== space) return;
      const status = space.status();
      if (status === "closed" || status === "too-many" || status === "full") {
        closeSide();
        set({ active: null, notice: { target, reason: status === "closed" ? "removed" : "unavailable" } });
      }
    });
    side = { space, manager, target, stop: stopStatus };
    await manager.join();
    if (mine !== generation) return null;
    const after = manager.state();
    if (after.phase === "joined") return null;
    closeSide();
    if (after.phase === "error") return after.error;
    if (after.phase === "full") return "voice-full";
    return "unavailable";
  }

  return {
    state: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    manager: () => side?.manager ?? nearby,
    sideSpace: () => side?.space ?? null,
    async switchTo(target) {
      if (sameTarget(state.active, target) || state.switching) return;
      const mine = ++generation;
      set({ switching: target, notice: null });
      leaveActive();
      set({ active: null });
      let failure: VoiceError | "removed" | null;
      if (target.kind === "nearby") {
        await nearby.join();
        const after = nearby.state();
        failure = after.phase === "joined" ? null : after.phase === "error" ? after.error : "unavailable";
      } else {
        failure = await joinSide(target, mine);
      }
      if (mine !== generation) return;
      set(failure === null ? { active: target, switching: null } : { active: null, switching: null, notice: { target, reason: failure } });
    },
    leave() {
      generation += 1;
      leaveActive();
      set({ active: null, switching: null, notice: null });
    },
    close() {
      generation += 1;
      closeSide();
      listeners.clear();
    },
  };
}
