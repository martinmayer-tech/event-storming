import { MAX_PASTE_LINES } from "@event-storming/board-model";
import { useEffect, useRef, useState } from "react";

type PastePanelProps = {
  /** Adds the text as stickies, or as a link card when it is one web address (ADR-0255). */
  onAdd(text: string): void;
  onClose(): void;
};

/**
 * The rail's Paste panel (ADR-0255). A phone has no paste shortcut on the board, so the panel takes the
 * text in a field, where the system paste works. Each line becomes a plain sticky, and a single web
 * address becomes a link card.
 */
export function PastePanel({ onAdd, onClose }: PastePanelProps) {
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => field.current?.focus(), []);
  const lines = text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== "").length;
  return (
    <div role="dialog" aria-label="Paste onto the board" className="paste-panel board-float">
      <label htmlFor="paste-panel-text">Paste lines or a link</label>
      <textarea
        id="paste-panel-text"
        ref={field}
        rows={5}
        value={text}
        placeholder={"One sticky per line\nor one web address for a link card"}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            onClose();
          }
        }}
      />
      <p className="paste-panel-count" aria-live="polite">
        {lines > MAX_PASTE_LINES ? `At most ${MAX_PASTE_LINES} lines` : lines === 1 ? "1 line" : `${lines} lines`}
      </p>
      <div className="paste-panel-actions">
        <button type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          disabled={lines === 0 || lines > MAX_PASTE_LINES}
          onClick={() => {
            onAdd(text);
            onClose();
          }}
        >
          Add to board
        </button>
      </div>
    </div>
  );
}
