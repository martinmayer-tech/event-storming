import {
  DEFAULT_STICKY_KIND,
  MAX_STICKY_TEXT_LENGTH,
  PHASE_KINDS,
  addSticky,
  deleteSticky,
  listStickies,
  setPhase,
  updateSticky,
  type Sticky,
  type StickyKind,
  type StickyPatch,
} from "@event-storming/board-model";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type {
  CanvasAccess,
  CanvasSession,
  ConnectionStatus,
  DenialReason,
  PresenceActor,
} from "./session";
import type { Point } from "./dragHandler";
import { CanvasJsonControls } from "./CanvasJsonControls";
import { HistoryPanel } from "./HistoryPanel";
import type { HistoryApi } from "./historyApi";
import { KindLegend } from "./KindLegend";
import { KindSelect } from "./KindSelect";
import { PainPointsPanel } from "./PainPointsPanel";
import { PhaseSelect, usePhase } from "./PhaseSelect";
import { PresenceList } from "./PresenceList";
import { SharePanel } from "./SharePanel";
import type { ShareApi } from "./shareApi";
import { StickyEditForm } from "./StickyEditForm";
import { StickyScene, type SceneNavigation } from "./StickyScene";
import { styleForKind } from "./stickyStyles";
import { ZoomControls } from "./ZoomControls";

/** The factor of one press of "Zoom in". */
const ZOOM_STEP = 1.25;

type CanvasPageProps = {
  canvasId: string;
  session: CanvasSession;
  /** The sharing API for this canvas. Absent in tests that do not need it. */
  shareApi?: ShareApi;
  /** The history API for this canvas. Without it the page shows no History button. */
  historyApi?: HistoryApi;
};

const DENIAL_MESSAGES: Record<DenialReason, string> = {
  forbidden:
    "You do not have access to this canvas. Ask its owner to share it with you.",
  "invalid-token":
    "Your sign-in has expired. Reload the page to sign in again.",
  "invalid-update":
    "The server refused a change from this page. Reload the page to continue.",
  origin: "The sync server does not accept this web address.",
  unknown: "The sync server refused the connection.",
};

// The connected label stays exactly "Connected". Browser tests wait for that text.
const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: "Connected",
  reconnecting: "Reconnecting",
  offline: "Offline",
};

function unsyncedLabel(count: number): string {
  return count === 1 ? "1 unsynced change" : `${count} unsynced changes`;
}

/** Spreads new stickies over a grid of 5 columns. A cell fits any kind. */
function nextPosition(count: number): { x: number; y: number } {
  return {
    x: 40 + (count % 5) * 240,
    y: 40 + Math.floor(count / 5) * 200,
  };
}

export function CanvasPage({ canvasId, session, shareApi, historyApi }: CanvasPageProps) {
  const [stickies, setStickies] = useState<Sticky[]>(() =>
    listStickies(session.doc),
  );
  const [status, setStatus] = useState<ConnectionStatus>(session.status);
  const [unsynced, setUnsynced] = useState(session.unsyncedChanges);
  const [access, setAccess] = useState<CanvasAccess>(session.access);
  const [presence, setPresence] = useState<PresenceActor[]>(session.presence ?? []);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<StickyKind>(DEFAULT_STICKY_KIND);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [controls, setControls] = useState<SceneNavigation | null>(null);
  const [scale, setScale] = useState(1);
  const phase = usePhase(session.doc);
  const phaseKinds = PHASE_KINDS[phase];
  // The phase can drop the chosen kind. The palette then offers its first kind.
  const paletteKind = phaseKinds.includes(kind) ? kind : (phaseKinds[0] ?? DEFAULT_STICKY_KIND);
  const textInput = useRef<HTMLInputElement>(null);
  const editButtons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    const stickiesMap = session.doc.getMap("stickies");
    const refresh = () => setStickies(listStickies(session.doc));
    refresh();
    stickiesMap.observeDeep(refresh);
    return () => stickiesMap.unobserveDeep(refresh);
  }, [session]);

  useEffect(() => {
    setStatus(session.status);
    return session.onStatus(setStatus);
  }, [session]);

  useEffect(() => {
    setUnsynced(session.unsyncedChanges);
    return session.onUnsyncedChanges(setUnsynced);
  }, [session]);

  useEffect(() => {
    setAccess(session.access);
    return session.onAccess(setAccess);
  }, [session]);

  useEffect(() => {
    setPresence(session.presence ?? []);
    return session.onPresence?.(setPresence);
  }, [session]);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    addSticky(session.doc, { text, kind: paletteKind, ...nextPosition(stickies.length) });
    setText("");
  }

  function closeEditForm(id: string): void {
    setEditingId(null);
    editButtons.current.get(id)?.focus();
  }

  function handleSave(id: string, patch: StickyPatch): void {
    updateSticky(session.doc, id, patch);
    closeEditForm(id);
  }

  function handleDelete(id: string): void {
    const index = stickies.findIndex((sticky) => sticky.id === id);
    const next = stickies[index + 1];
    deleteSticky(session.doc, id);
    const nextButton = next ? editButtons.current.get(next.id) : undefined;
    (nextButton ?? textInput.current)?.focus();
  }

  function handleMove(id: string, position: Point): void {
    updateSticky(session.doc, id, position);
  }

  // The form closes when its sticky goes, here or in another client.
  const editing = stickies.find((sticky) => sticky.id === editingId);
  // Until the server answers, the page offers no edits. The server enforces the role anyway.
  const readOnly = access.state !== "granted" || access.readOnly;

  if (access.state === "denied") {
    return (
      <main className="canvas-page">
        <header className="canvas-header">
          <h1>{canvasId}</h1>
        </header>
        <p role="alert" className="access-message">
          {DENIAL_MESSAGES[access.reason]}
        </p>
      </main>
    );
  }

  return (
    <main className="canvas-page">
      <header className="canvas-header">
        <h1>{canvasId}</h1>
        <p role="status" className={`status status-${status}`}>
          {STATUS_LABELS[status]}
        </p>
        <p className="unsynced-count" data-testid="unsynced-count">
          {unsyncedLabel(unsynced)}
        </p>
        {access.state === "granted" && access.readOnly && (
          <p className="view-only-badge">View only</p>
        )}
        <PresenceList actors={presence} />
        <PhaseSelect
          id="canvas-phase"
          value={phase}
          disabled={readOnly}
          onChange={(next) => setPhase(session.doc, next)}
        />
        <PainPointsPanel
          stickies={stickies}
          onSelect={(id) => controls?.centreOnSticky(id)}
        />
        {historyApi && access.state === "granted" && (
          <HistoryPanel api={historyApi} onHistory={session.onHistory} />
        )}
        {shareApi && access.state === "granted" && (
          <SharePanel api={shareApi} />
        )}
      </header>
      {!readOnly && (
        <form className="add-sticky" onSubmit={handleSubmit}>
          <label htmlFor="sticky-kind">Sticky kind</label>
          <KindSelect
            id="sticky-kind"
            value={paletteKind}
            kinds={phaseKinds}
            onChange={setKind}
          />
          <label htmlFor="sticky-text">Sticky text</label>
          <input
            id="sticky-text"
            ref={textInput}
            type="text"
            value={text}
            maxLength={MAX_STICKY_TEXT_LENGTH}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit">Add sticky</button>
        </form>
      )}
      <KindLegend kinds={phaseKinds} />
      <ZoomControls
        scale={scale}
        ready={controls !== null}
        onZoomIn={() => controls?.zoomBy(ZOOM_STEP)}
        onZoomOut={() => controls?.zoomBy(1 / ZOOM_STEP)}
        onReset={() => controls?.reset()}
      />
      <CanvasJsonControls
        doc={session.doc}
        canvasId={canvasId}
        readOnly={readOnly}
      />
      <StickyScene
        stickies={stickies}
        onMove={readOnly ? undefined : handleMove}
        onViewReady={setControls}
        onScaleChange={setScale}
      />
      <ul aria-label="Stickies" className="sticky-list">
        {stickies.map((sticky) => {
          const style = styleForKind(sticky.kind);
          const label = `${style.name}: ${sticky.text}`;
          const isEditing = editing?.id === sticky.id;
          return (
            <li key={sticky.id} style={{ borderLeftColor: style.fill }}>
              <span className="sticky-label">
                <span className="sticky-kind">{style.name}:</span> {sticky.text}
              </span>
              {sticky.note && (
                <span className="sticky-note">Technology note: {sticky.note}</span>
              )}
              {!readOnly && (
                <>
                  <button
                    type="button"
                    aria-label={`Edit ${label}`}
                    aria-expanded={isEditing}
                    ref={(button) => {
                      if (button) {
                        editButtons.current.set(sticky.id, button);
                      } else {
                        editButtons.current.delete(sticky.id);
                      }
                    }}
                    onClick={() => setEditingId(sticky.id)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${label}`}
                    onClick={() => handleDelete(sticky.id)}
                  >
                    Delete
                  </button>
                </>
              )}
              {isEditing && !readOnly && (
                <StickyEditForm
                  sticky={sticky}
                  phaseKinds={phaseKinds}
                  onSave={(patch) => handleSave(sticky.id, patch)}
                  onCancel={() => closeEditForm(sticky.id)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
