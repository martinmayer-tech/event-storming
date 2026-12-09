import {
  MAX_STICKY_TEXT_LENGTH,
  addSticky,
  listStickies,
  type Sticky,
} from "@event-storming/board-model";
import { useEffect, useState, type FormEvent } from "react";
import type { CanvasSession, ConnectionStatus } from "./session";
import { StickyScene } from "./StickyScene";

type CanvasPageProps = {
  canvasId: string;
  session: CanvasSession;
};

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: "Connected",
  disconnected: "Disconnected",
};

/** Spreads new stickies over a grid of 8 columns. */
function nextPosition(count: number): { x: number; y: number } {
  return {
    x: 40 + (count % 8) * 180,
    y: 40 + Math.floor(count / 8) * 140,
  };
}

export function CanvasPage({ canvasId, session }: CanvasPageProps) {
  const [stickies, setStickies] = useState<Sticky[]>(() =>
    listStickies(session.doc),
  );
  const [status, setStatus] = useState<ConnectionStatus>(session.status);
  const [text, setText] = useState("");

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
    addSticky(session.doc, { text, ...nextPosition(stickies.length) });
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
      <StickyScene stickies={stickies} />
      <ul aria-label="Stickies" className="sticky-list">
        {stickies.map((sticky) => (
          <li key={sticky.id}>{sticky.text}</li>
        ))}
      </ul>
    </main>
  );
}
