/**
 * The microphone indicator in the board header (0000221, ADR-0222). It shows while the person is in voice: nearby,
 * a group, or a direct conversation. It reads the voice switch and the active voice manager, and never the network.
 */
import type { VoiceState } from "./voice";
import type { VoiceSwitchState, VoiceTarget } from "./voiceSwitch";

export type MicView =
  | { kind: "hidden" }
  | { kind: "live"; target: VoiceTarget }
  | { kind: "muted"; target: VoiceTarget }
  /** The browser or the phone ended the microphone. A select tries again. */
  | { kind: "lost"; target: VoiceTarget };

const NEARBY: VoiceTarget = { kind: "nearby" };

/**
 * What the indicator shows. `last` is the voice the person was in before it ended, so a lost microphone can
 * name it and rejoin it.
 */
export function micView(sw: Pick<VoiceSwitchState, "active" | "notice">, manager: VoiceState, last: VoiceTarget | null): MicView {
  if (manager.phase === "error" && manager.error === "microphone-lost") return { kind: "lost", target: sw.active ?? last ?? NEARBY };
  if (sw.notice?.reason === "microphone-lost") return { kind: "lost", target: sw.notice.target };
  if (sw.active && manager.phase === "joined") return { kind: manager.muted ? "muted" : "live", target: sw.active };
  return { kind: "hidden" };
}

/** Who hears the person: "people near you", or the name of the group or person of the conversation. */
export function audienceOf(target: VoiceTarget): string {
  return target.kind === "nearby" ? "people near you" : target.name;
}

/** The accessible name of the button, which also says what a select does. */
export function micLabel(view: MicView): string {
  switch (view.kind) {
    case "live":
      return `Microphone on, broadcasting to ${audienceOf(view.target)}. Mute`;
    case "muted":
      return "Microphone muted. Unmute";
    case "lost":
      return "Microphone stopped. Select to retry.";
    default:
      return "";
  }
}

/** The polite message for a change, or null for none. */
export function micAnnouncement(before: MicView, after: MicView): string | null {
  if (before.kind === after.kind) return null;
  switch (after.kind) {
    case "live":
      return before.kind === "hidden" ? null : `Microphone on, broadcasting to ${audienceOf(after.target)}.`;
    case "muted":
      return "Microphone muted.";
    case "lost":
      return "Microphone stopped. Select the microphone button to retry.";
    default:
      return null;
  }
}

/**
 * The level the pulse ring follows, from 0 to 1. A browser that can't measure the microphone reports 0 while the
 * person talks, so a speaking person with no level shows 1.
 */
export function pulseLevel(speaking: boolean, level: number): number {
  if (!speaking) return 0;
  return level > 0 ? Math.min(1, level) : 1;
}
