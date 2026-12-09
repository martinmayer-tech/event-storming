import {
  DEFAULT_STICKY_KIND,
  MAX_STICKY_TEXT_LENGTH,
  STICKY_KINDS,
  addSticky,
  isStickyKind,
  listStickies,
  type Sticky,
  type StickyKind,
} from "@event-storming/board-model";
import { useEffect, useState, type FormEvent } from "react";
import type { CanvasSession, ConnectionStatus } from "./session";
import { KindLegend } from "./KindLegend";
import { StickyScene } from "./StickyScene";
import { STICKY_STYLES, styleForKind } from "./stickyStyles";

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
        <select
          id="sticky-kind"
          value={kind}
          onChange={(event) => {
            if (isStickyKind(event.target.value)) {
              setKind(event.target.value);
            }
          }}
        >
          {STICKY_KINDS.map((option) => (
            <option key={option} value={option}>
              {STICKY_STYLES[option].name}
            </option>
          ))}
        </select>
        <label htmlFor="sticky-text">Sticky text</label>
        <input
          id="sticky-text"
          type="text"
          value={text}
          maxLength={MAX_STICKY_TEXT_LENGTH}
          onChange={(event) => setText(event.target.value)}
        />
        <button type="submit">Add sticky</button>
      </form>
      <KindLegend />
      <StickyScene stickies={stickies} />
      <ul aria-label="Stickies" className="sticky-list">
        {stickies.map((sticky) => {
          const style = styleForKind(sticky.kind);
          return (
            <li key={sticky.id} style={{ borderLeftColor: style.fill }}>
              <span className="sticky-kind">{style.name}:</span> {sticky.text}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
