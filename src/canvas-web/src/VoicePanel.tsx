import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { SidePanel } from "./SidePanel";
import { usePanelFocus } from "./usePanelFocus";
import type { VoiceError, VoiceManager } from "./voice";

type VoicePanelProps = {
  manager: VoiceManager;
};

const ERRORS: Record<VoiceError, string> = {
  "microphone-blocked": "Microphone blocked",
  "voice-full": "Voice is full",
  unavailable: "Voice is unavailable",
};

/** Plays one remote stream. The element has no controls. */
function RemoteAudio({ stream }: { stream: MediaStream }) {
  return (
    <audio
      autoPlay
      ref={(element) => {
        if (element && element.srcObject !== stream) element.srcObject = stream;
      }}
    />
  );
}

/**
 * The Voice button and the panel it opens (0000025 REQ-004, ADR-0036). The microphone opens only on
 * **Join voice**. Audio keeps playing while the panel is closed, until the person leaves voice.
 */
export function VoicePanel({ manager }: VoicePanelProps) {
  const panelId = useId();
  const headingId = useId();
  const listId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const state = useSyncExternalStore(manager.subscribe, manager.state);

  // Leaving the page leaves voice, so no microphone stays open.
  useEffect(() => () => manager.leave(), [manager]);

  const joined = state.phase === "joined" ? state : null;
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
            Voice links your browser directly to people in voice near your view. Nobody records it.
          </p>
          {state.phase === "error" && <p role="alert">{ERRORS[state.error]}</p>}
          {joined ? (
            <>
              <div className="voice-actions">
                <button type="button" aria-pressed={joined.muted} onClick={() => manager.setMuted(!joined.muted)}>
                  Mute
                </button>
                <button type="button" onClick={() => manager.leave()}>
                  Leave voice
                </button>
              </div>
              <h3 id={listId}>Talking with</h3>
              <ul aria-labelledby={listId} className="voice-list">
                {joined.talking.map((talker) => (
                  <li key={talker.peerId}>{talker.name}</li>
                ))}
              </ul>
              {joined.talking.length === 0 && <p>Nobody nearby in voice</p>}
            </>
          ) : (
            <button type="button" disabled={state.phase === "joining"} onClick={() => void manager.join()}>
              Join voice
            </button>
          )}
        </section>
        </SidePanel>
      )}
      {joined?.talking.map((talker) => talker.stream && <RemoteAudio key={talker.peerId} stream={talker.stream} />)}
    </div>
  );
}
