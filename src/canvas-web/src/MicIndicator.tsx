import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { micAnnouncement, micLabel, micView, pulseLevel, type MicView } from "./micState";
import { speakingFromSpace, type SpeakingSource } from "./speaking";
import type { VoiceManager } from "./voice";
import type { VoiceSwitch, VoiceSwitchState, VoiceTarget } from "./voiceSwitch";

export interface MicIndicatorProps {
  /** Nearby voice. */
  voice: VoiceManager;
  /** The switch between nearby and conversation voice, where the board has conversations. */
  switcher?: VoiceSwitch | null;
  /** The speaking list of the board's own space, for nearby voice. */
  speaking: SpeakingSource;
  /** The user id of this person, whose level the ring follows. */
  selfId: string | undefined;
  /** The fill and line of the own voice icon on this screen. */
  colour: { fill: string; line: string } | null;
  /** Puts a polite message in the page's live region. */
  announce(message: string): void;
}

const NO_SWITCH: VoiceSwitchState = { active: null, switching: null, notice: null };
const noSubscribe = () => () => {};

function reducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A microphone badge beside **Share** while the person is in voice (0000221, ADR-0222). A soft ring follows the
 * person's own level. A select mutes or unmutes, or retries a lost microphone.
 */
export function MicIndicator({ voice, switcher, speaking, selfId, colour, announce }: MicIndicatorProps) {
  const switchState = useSyncExternalStore(switcher?.subscribe ?? noSubscribe, switcher?.state ?? (() => NO_SWITCH));
  const manager = switcher ? switcher.manager() : voice;
  const managerState = useSyncExternalStore(manager.subscribe, manager.state);
  // Without a switch, nearby voice is the only voice.
  const active: VoiceTarget | null = switcher ? switchState.active : managerState.phase === "joined" ? { kind: "nearby" } : null;
  const last = useRef<VoiceTarget | null>(null);
  if (active) last.current = active;
  const view = micView({ active, notice: switchState.notice }, managerState, last.current);

  // Conversation voice runs in a side space, with its own speaking list.
  const sideSpace = active?.kind === "conversation" ? (switcher?.sideSpace() ?? null) : null;
  const source = useMemo(() => (sideSpace ? speakingFromSpace(sideSpace) : speaking), [sideSpace, speaking]);

  const before = useRef<MicView>(view);
  useEffect(() => {
    const message = micAnnouncement(before.current, view);
    before.current = view;
    if (message) announce(message);
  });

  const ring = useRef<HTMLSpanElement>(null);
  const [speakingNow, setSpeakingNow] = useState(false);
  const live = view.kind === "live";
  useEffect(() => {
    if (!live || !selfId) {
      setSpeakingNow(false);
      ring.current?.style.setProperty("--mic-level", "0");
      return;
    }
    const still = reducedMotion();
    let frame = 0;
    const read = (current: SpeakingSource) => {
      const view = current.current();
      const talking = view.speaking.has(selfId);
      setSpeakingNow(talking);
      // Less motion keeps one steady ring while the person talks.
      const level = still ? (talking ? 1 : 0) : pulseLevel(talking, view.level(selfId));
      ring.current?.style.setProperty("--mic-level", level.toFixed(2));
    };
    const tick = () => {
      read(source);
      frame = window.requestAnimationFrame(tick);
    };
    if (still) {
      read(source);
      const stop = source.subscribe(() => read(source));
      return stop;
    }
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [live, selfId, source]);

  if (view.kind === "hidden") return null;

  function select(): void {
    if (view.kind === "live") manager.setMuted(true);
    else if (view.kind === "muted") manager.setMuted(false);
    else if (view.kind === "lost") {
      if (active) void manager.join();
      else if (switcher) void switcher.switchTo(view.target);
      else void voice.join();
    }
  }

  const style = colour ? ({ "--mic-fill": colour.fill, "--mic-line": colour.line } as CSSProperties) : undefined;
  return (
    <button
      type="button"
      className={`mic-indicator mic-${view.kind}${speakingNow ? " mic-speaking" : ""}`}
      data-testid="mic-indicator"
      data-state={view.kind}
      aria-label={micLabel(view)}
      title={micLabel(view)}
      onClick={select}
      style={style}
    >
      <span className="mic-ring" ref={ring} aria-hidden="true" />
      <svg className="mic-glyph" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
        <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
        <path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        {(view.kind === "muted" || view.kind === "lost") && <path d="M4 4l16 16" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
      </svg>
      {view.kind === "live" && <span className="mic-dot" aria-hidden="true" />}
      {view.kind === "lost" && (
        <span className="mic-warning" aria-hidden="true">
          !
        </span>
      )}
    </button>
  );
}
