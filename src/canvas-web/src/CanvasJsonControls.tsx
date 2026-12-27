import {
  CanvasFullError,
  CanvasJsonError,
  MAX_CANVAS_FILE_CHARS,
  exportCanvas,
  importCanvas,
  parseCanvasJson,
  serialiseCanvas,
} from "@event-storming/board-model";
import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import type * as Y from "yjs";

export type CanvasJsonControlsProps = {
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

/** The export and import actions of one canvas, with the file input and the result lines they need. */
export type CanvasJson = {
  /** Saves the canvas to a JSON file. */
  exportJson(): void;
  /** Opens the file chooser for an import. A viewer gets no import. */
  chooseFile(): void;
  /** The hidden file input. It must stay rendered while a chooser is open. */
  input: ReactNode;
  /** The live region and the alert that report an import. */
  messages: ReactNode;
};

/** Holds the export and import of one canvas (ADR-0063, ADR-0072). The board menu and the controls both use it. */
export function useCanvasJson({ doc, canvasId, readOnly = false }: CanvasJsonControlsProps): CanvasJson {
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<Message | null>(null);

  function exportJson(): void {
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

  const input = readOnly ? null : (
    <input
      ref={fileInput}
      type="file"
      accept=".json,application/json"
      aria-label="Canvas JSON file"
      className="visually-hidden"
      tabIndex={-1}
      onChange={(event) => void handleFile(event)}
    />
  );
  const messages = (
    <>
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
    </>
  );
  return {
    exportJson,
    chooseFile: () => fileInput.current?.click(),
    input,
    messages,
  };
}

/** The buttons that save the canvas to a JSON file and load stickies from one. */
export function CanvasJsonControls(props: CanvasJsonControlsProps) {
  const json = useCanvasJson(props);
  return (
    <div role="group" aria-label="Canvas file" className="canvas-json-controls">
      <button type="button" onClick={json.exportJson}>
        Export JSON
      </button>
      {!props.readOnly && (
        <>
          <button type="button" onClick={json.chooseFile}>
            Import JSON
          </button>
          {json.input}
        </>
      )}
      {json.messages}
    </div>
  );
}
