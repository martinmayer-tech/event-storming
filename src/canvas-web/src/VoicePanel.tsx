import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { CONTRACT_MISMATCH, SPACE_FULL, TOO_MANY_TABS } from "./proximity";
import { SidePanel } from "./SidePanel";
import { usePanelFocus } from "./usePanelFocus";
import type { VoiceError, VoiceManager } from "./voice";
import type { VoiceSwitch, VoiceSwitchState, VoiceTarget } from "./voiceSwitch";
import type { VoiceBoard, VoiceBoardState } from "./voiceBoard";
import { VOICE_PALETTE } from "./voiceIcons";
import "./voice-icons.css";
import { headphonesTipHidden, hideHeadphonesTip, playHeadphoneTest, type TestSound } from "./headphoneTest";
import { cuesEnabled, setCuesEnabled, subscribeCues } from "./voiceCues";

/** The switch of the join and leave sounds, on by default and kept in this browser (0000222, ADR-0223). */
function CueSwitch() {
  const id = useId();
  const on = useSyncExternalStore(subscribeCues, cuesEnabled);
  return (
    <div className="voice-cues">
      <input id={id} type="checkbox" role="switch" checked={on} onChange={(event) => setCuesEnabled(event.target.checked)} />
      <label htmlFor={id}>Join and leave sounds</label>
    </div>
  );
}

type VoicePanelProps = {
  /** Nearby voice on the board. */
  manager: VoiceManager;
  /** Moves voice between nearby and one conversation (ADR-0216). Without it the panel offers nearby voice only. */
  switcher?: VoiceSwitch;
  /** The person's direct and group conversations, by name. */
  conversations?: readonly { id: string; name: string }[];
  /** The voice icons on the board (ADR-0218). Without it the panel offers no **Move voice** and no colour. */
  board?: Pick<VoiceBoard, "state" | "subscribe" | "moveHere" | "chooseColour">;
  /** Plays the stereo test sound. Tests pass a fake. */
  playTest?: () => TestSound;
};

/**
 * The stereo test sound and the wired headphones tip (ADR-0218). The sound plays in its own audio
 * context, so it never reaches the voice service.
 */
function HeadphonesCheck({ playTest }: { playTest: () => TestSound }) {
  const captionId = useId();
  const [playing, setPlaying] = useState(false);
  const [said, setSaid] = useState("");
  const [tipHidden, setTipHidden] = useState(headphonesTipHidden);
  const sound = useRef<TestSound | null>(null);
  useEffect(() => () => sound.current?.stop(), []);

  function test(): void {
    if (playing) return;
    let started: TestSound;
    try {
      started = playTest();
    } catch {
      setSaid("This browser can't play the test sound.");
      return;
    }
    sound.current = started;
    setPlaying(true);
    setSaid("Test sound playing, from left to right.");
    void started.done.then(() => {
      if (sound.current !== started) return;
      sound.current = null;
      setPlaying(false);
      setSaid("Test sound finished.");
    });
  }

  return (
    <div className="voice-headphones">
      <button type="button" aria-describedby={captionId} disabled={playing} onClick={test}>
        Test headphones
      </button>
      <p id={captionId} className="voice-note">
        You should hear this move from your left ear to your right. If it stays in the middle, your headphones are in mono.
      </p>
      {!tipHidden && (
        <p className="voice-note voice-tip">
          For the best sound, use wired headphones. Voices then come from where people stand, and many wireless headsets switch to mono while their microphone is on.{" "}
          <button
            type="button"
            className="voice-tip-dismiss"
            onClick={() => {
              hideHeadphonesTip();
              setTipHidden(true);
            }}
          >
            Hide tip
          </button>
        </p>
      )}
      <p className="visually-hidden" aria-live="polite" data-testid="headphones-status">
        {said}
      </p>
    </div>
  );
}

const ERRORS: Record<VoiceError, string> = {
  "microphone-blocked": "Microphone blocked",
  "microphone-lost": "Your microphone stopped, for example after a call or a screen lock. Join voice again to talk.",
  "voice-full": "Voice is full. Chat still works.",
  unavailable: "Voice is unavailable",
};

const NEARBY = "nearby";
const NO_STATE: VoiceSwitchState = { active: null, switching: null, notice: null };
const noSwitch = { subscribe: () => () => {}, state: () => NO_STATE };
const NO_BOARD: VoiceBoardState = { inVoice: false, colour: null, chosen: null };
const noBoard = { subscribe: () => () => {}, state: () => NO_BOARD };

function targetName(target: VoiceTarget): string {
  return target.kind === "nearby" ? "people nearby" : target.name;
}

/** The text of a voice that ended or never started without the person's choice. Both say the person is in no voice. */
function noticeText(notice: NonNullable<VoiceSwitchState["notice"]>): string {
  const name = targetName(notice.target);
  if (notice.reason === "removed") return `Voice with ${name} ended, because you're no longer in that conversation. You're in no voice now.`;
  return `Voice with ${name} didn't start: ${ERRORS[notice.reason]}. You're in no voice now.`;
}

/**
 * The Voice button and the panel it opens (0000025 REQ-004, ADR-0213, ADR-0216). The microphone opens only on
 * **Join voice** or **Switch voice**. The SDK plays the audio, so it keeps playing while the panel is closed,
 * until the person leaves voice. A person talks in one place at a time: nearby, or one conversation.
 */
export function VoicePanel({ manager: nearby, switcher, conversations = [], board, playTest = playHeadphoneTest }: VoicePanelProps) {
  const panelId = useId();
  const headingId = useId();
  const listId = useId();
  const choiceId = useId();
  const colourId = useId();
  const boardState = useSyncExternalStore((board ?? noBoard).subscribe, (board ?? noBoard).state);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState(NEARBY);
  const focus = usePanelFocus(open, () => setOpen(false));
  const switchState = useSyncExternalStore((switcher ?? noSwitch).subscribe, (switcher ?? noSwitch).state);
  const manager = switcher ? switcher.manager() : nearby;
  const state = useSyncExternalStore(manager.subscribe, manager.state);

  // Leaving the page leaves voice, so no microphone stays open.
  useEffect(() => () => nearby.leave(), [nearby]);
  useEffect(() => () => switcher?.close(), [switcher]);

  const targets: VoiceTarget[] = [{ kind: "nearby" }, ...conversations.map((entry) => ({ kind: "conversation" as const, id: entry.id, name: entry.name }))];
  const chosen = targets.find((target) => (target.kind === "nearby" ? NEARBY : target.id) === choice) ?? targets[0]!;
  const joined = state.phase === "joined" ? state : null;
  const active: VoiceTarget | null = switcher ? switchState.active : joined ? { kind: "nearby" } : null;
  const busy = state.phase === "joining" || switchState.switching !== null;
  const nearbyDown = state.phase === "unavailable" || state.phase === "full";
  const chosenIsActive = active !== null && (active.kind === "nearby" ? chosen.kind === "nearby" : chosen.kind === "conversation" && chosen.id === active.id);

  function start(): void {
    if (!switcher) {
      void nearby.join();
      return;
    }
    void switcher.switchTo(chosen);
  }

  function leave(): void {
    if (switcher) switcher.leave();
    else nearby.leave();
  }

  const where = active ? `You're in voice with ${targetName(active)}.` : "You're in no voice.";
  return (
    <div className="voice">
      <button
        ref={focus.toggle}
        type="button"
        className="voice-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((shown) => !shown)}
      >
        Voice
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
        <section id={panelId} className="voice-panel" aria-labelledby={headingId} onKeyDown={focus.handleKeyDown}>
          <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
            Voice
          </h2>
          <p className="voice-note">
            {board
              ? "Voice carries your audio to the people in voice near your icon on this board. Drag your icon next to the people you want to talk to. Nobody records it."
              : "Voice carries your audio to the people in voice near your view on this board. Nobody records it."}
          </p>
          <HeadphonesCheck playTest={playTest} />
          <CueSwitch />
          {switcher && (
            <p className="voice-where" role="status">
              {switchState.switching ? `Switching to voice with ${targetName(switchState.switching)}` : where}
            </p>
          )}
          {switchState.notice && <p role="alert">{noticeText(switchState.notice)}</p>}
          {!switchState.notice && state.phase === "error" && <p role="alert">{ERRORS[state.error]}</p>}
          {state.phase === "unavailable" && (
            <p role="status">{state.reason === "mismatch" ? CONTRACT_MISMATCH : "Voice is unavailable right now. Everything else on the board still works."}</p>
          )}
          {state.phase === "full" && <p role="status">{state.reason === "space" ? SPACE_FULL : TOO_MANY_TABS}</p>}
          {switcher && conversations.length > 0 && (
            <fieldset className="voice-choice">
              <legend id={choiceId}>Talk with</legend>
              <p className="voice-note">You talk in one place at a time. Switching leaves your current voice first, so the people there stop hearing you.</p>
              {targets.map((target) => {
                const value = target.kind === "nearby" ? NEARBY : target.id;
                return (
                  <label key={value} className="voice-choice-row">
                    <input type="radio" name={choiceId} value={value} checked={choice === value} onChange={() => setChoice(value)} />
                    {target.kind === "nearby" ? "People nearby on the board" : target.name}
                  </label>
                );
              })}
            </fieldset>
          )}
          {joined && (
            <>
              <div className="voice-actions">
                <button type="button" aria-pressed={joined.muted} onClick={() => manager.setMuted(!joined.muted)}>
                  Mute
                </button>
                <button type="button" onClick={leave}>
                  Leave voice
                </button>
                {board && boardState.inVoice && (
                  <button type="button" onClick={() => board.moveHere()}>
                    Move voice
                  </button>
                )}
              </div>
              {board && boardState.inVoice && (
                <fieldset className="voice-colours">
                  <legend id={colourId}>Your icon colour on this screen</legend>
                  {VOICE_PALETTE.map((colour) => (
                    <label
                      key={colour.id}
                      className="voice-colour"
                      title={colour.name}
                      style={{ ["--voice-line" as string]: colour.line, ["--voice-fill" as string]: colour.fill }}
                    >
                      <input
                        type="radio"
                        name={colourId}
                        value={colour.id}
                        aria-label={colour.name}
                        checked={boardState.colour?.id === colour.id}
                        onChange={() => board.chooseColour(colour)}
                      />
                    </label>
                  ))}
                </fieldset>
              )}
              {board && boardState.inVoice && (
                <p className="voice-note">Others may see your icon in another colour. Your name is what they know you by.</p>
              )}
              <h3 id={listId}>Talking with</h3>
              <ul aria-labelledby={listId} className="voice-list">
                {joined.talking.map((talker) => (
                  <li key={talker.peerId}>{talker.name}</li>
                ))}
              </ul>
              {joined.talking.length === 0 && <p>{active?.kind === "conversation" ? "Nobody else in this voice yet" : "Nobody nearby in voice"}</p>}
              {board && active?.kind === "conversation" && (
                <p className="voice-note">Your icon leaves the board while you talk here, so nobody sees who is in this conversation.</p>
              )}
            </>
          )}
          {!chosenIsActive && (
            <button
              type="button"
              disabled={busy || (chosen.kind === "nearby" && nearbyDown && !joined)}
              onClick={start}
            >
              {active ? `Switch voice to ${targetName(chosen)}` : chosen.kind === "nearby" ? "Join voice" : `Join voice with ${chosen.name}`}
            </button>
          )}
        </section>
        </SidePanel>
      )}
    </div>
  );
}
