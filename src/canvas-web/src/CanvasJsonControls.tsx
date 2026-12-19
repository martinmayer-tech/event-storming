import {
  CanvasFullError,
  CanvasJsonError,
  MAX_CANVAS_FILE_CHARS,
  exportCanvas,
  importCanvas,
  parseCanvasJson,
  serialiseCanvas,
} from "@event-storming/board-model";
import { useRef, useState, type ChangeEvent } from "react";
import type * as Y from "yjs";

type CanvasJsonControlsProps = {
  doc: Y.Doc;
  canvasId: string;
  /** A viewer exports but never imports. */
  readOnly?: boolean;
};

type Message = { kind: "status" | "alert"; text: string };

/** Some browsers start a download after the click returns, so the URL outlives it (ADR-0063). */
export const EXPORT_URL_LIFETIME_MS = 40_000;

/** UTF-8 takes at most 3 bytes per UTF-16 code unit, so no larger file can pass the character check. */
const MAX_CANVAS_FILE_BYTES = 3 * MAX_CANVAS_FILE_CHARS;

function plural(count: number): string {
  return `${count} ${count === 1 ? "sticky" : "stickies"}`;
}

function failure(reason: string): Message {
  return { kind: "alert", text: `Import failed: ${reason}` };
}

/** The buttons that save the canvas to a JSON file and load stickies from one. */
export function CanvasJsonControls({
  doc,
  canvasId,
  readOnly = false,
}: CanvasJsonControlsProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message | null>(null);

  function handleExport(): void {
    const json = serialiseCanvas(exportCanvas(doc, canvasId));
    const url = URL.createObjectURL(
      new Blob([json], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${canvasId}.json`;
    link.hidden = true;
    // Some browsers ignore a click on a link outside the document.
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), EXPORT_URL_LIFETIME_MS);
  }

  async function handleFile(
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> {
    const input = event.target;
    const file = input.files?.[0];
    setMessage(null);
    if (!file) {
      return;
    }
    try {
      // The size counts bytes. parseCanvasJson checks the characters after the read.
      if (file.size > MAX_CANVAS_FILE_BYTES) {
        setMessage(failure("the file is too large"));
        return;
      }
      const { added, skipped } = importCanvas(
        doc,
        parseCanvasJson(await file.text()),
      );
      setMessage({
        kind: "status",
        text: `Imported ${plural(added)}. Skipped ${skipped}.`,
      });
    } catch (error) {
      setMessage(
        failure(
          error instanceof CanvasJsonError || error instanceof CanvasFullError
            ? error.message
            : "the file could not be read",
        ),
      );
    } finally {
      // Lets the human choose the same file again.
      input.value = "";
    }
  }

  return (
    <div role="group" aria-label="Canvas file" className="canvas-json-controls">
      <button type="button" onClick={handleExport}>
        Export JSON
      </button>
      {!readOnly && (
        <>
          <button type="button" onClick={() => fileInput.current?.click()}>
            Import JSON
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            aria-label="Canvas JSON file"
            className="visually-hidden"
            tabIndex={-1}
            onChange={(event) => void handleFile(event)}
          />
        </>
      )}
      {/* The live region stays in the accessibility tree, so each result line added to it announces (ADR-0072). */}
      <div aria-live="polite" className="canvas-json-live">
        {message?.kind === "status" && (
          <p role="status" className="canvas-json-message">
            {message.text}
          </p>
        )}
      </div>
      {message?.kind === "alert" && (
        <p role="alert" className="canvas-json-message">
          {message.text}
        </p>
      )}
    </div>
  );
}
