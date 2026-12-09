import {
  DEFAULT_STICKY_KIND,
  MAX_STICKY_TEXT_LENGTH,
  addSticky,
  deleteSticky,
  listStickies,
  updateSticky,
  type Sticky,
  type StickyKind,
  type StickyPatch,
} from "@event-storming/board-model";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { CanvasSession, ConnectionStatus } from "./session";
import type { Point } from "./dragHandler";
import { CanvasJsonControls } from "./CanvasJsonControls";
import { KindLegend } from "./KindLegend";
import { KindSelect } from "./KindSelect";
import { StickyEditForm } from "./StickyEditForm";
import { StickyScene, type SceneControls } from "./StickyScene";
import { styleForKind } from "./stickyStyles";
import { ZoomControls } from "./ZoomControls";

/** The factor of one press of "Zoom in". */
const ZOOM_STEP = 1.25;

type CanvasPageProps = {
  canvasId: string;
  session: CanvasSession;
};

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: "Connected",
  disconnected: "Disconnected",
};

/** Spreads new stickies over a grid of 5 columns. A cell fits any kind. */
function nextPosition(count: number): { x: number; y: number } {
  return {
    x: 40 + (count % 5) * 240,
    y: 40 + Math.floor(count / 5) * 200,
  };
}

export function CanvasPage({ canvasId, session }: CanvasPageProps) {
  const [stickies, setStickies] = useState<Sticky[]>(() =>
    listStickies(session.doc),
  );
  const [status, setStatus] = useState<ConnectionStatus>(session.status);
  const [text, setText] = useState("");
  const [kind, setKind] = useState<StickyKind>(DEFAULT_STICKY_KIND);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [controls, setControls] = useState<SceneControls | null>(null);
  const [scale, setScale] = useState(1);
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

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    addSticky(session.doc, { text, kind, ...nextPosition(stickies.length) });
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

  return (
    <main className="canvas-page">
      <header className="canvas-header">
        <h1>{canvasId}</h1>
        <p role="status" className={`status status-${status}`}>
          {STATUS_LABELS[status]}
        </p>
      </header>
      <form className="add-sticky" onSubmit={handleSubmit}>
        <label htmlFor="sticky-kind">Sticky kind</label>
        <KindSelect id="sticky-kind" value={kind} onChange={setKind} />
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
      <KindLegend />
      <ZoomControls
        scale={scale}
        ready={controls !== null}
        onZoomIn={() => controls?.zoomBy(ZOOM_STEP)}
        onZoomOut={() => controls?.zoomBy(1 / ZOOM_STEP)}
        onReset={() => controls?.reset()}
      />
      <CanvasJsonControls doc={session.doc} canvasId={canvasId} />
      <StickyScene
        stickies={stickies}
        onMove={handleMove}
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
              {isEditing && (
                <StickyEditForm
                  sticky={sticky}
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
