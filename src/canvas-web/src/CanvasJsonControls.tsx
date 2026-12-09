import {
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
    link.click();
    URL.revokeObjectURL(url);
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
      if (file.size > MAX_CANVAS_FILE_CHARS) {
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
          error instanceof CanvasJsonError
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
      <p
        role="status"
        aria-live="polite"
        className="canvas-json-message"
        hidden={message?.kind !== "status"}
      >
        {message?.kind === "status" ? message.text : ""}
      </p>
      {message?.kind === "alert" && (
        <p role="alert" className="canvas-json-message">
          {message.text}
        </p>
      )}
    </div>
  );
}
