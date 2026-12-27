import {
  MAX_CANVAS_NAME_LENGTH,
  nameOf,
  normaliseCanvasName,
  setCanvasName,
} from "@event-storming/board-model";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type * as Y from "yjs";

/**
 * Reads the canvas name and follows every change, local or remote (ADR-0181).
 * It listens to document updates, so it never creates the canvas root.
 */
export function useCanvasName(doc: Y.Doc): string {
  const [name, setName] = useState(() => nameOf(doc));
  useEffect(() => {
    const refresh = () => setName(nameOf(doc));
    refresh();
    doc.on("update", refresh);
    return () => doc.off("update", refresh);
  }, [doc]);
  return name;
}

type CanvasNameProps = {
  doc: Y.Doc;
  /** True for a viewer, who sees the name but cannot change it. */
  readOnly: boolean;
};

const NAME_HELP = `Use 1 to ${MAX_CANVAS_NAME_LENGTH} characters, with no line breaks or control characters.`;

/**
 * The canvas name as the page heading. A person with edit access renames the canvas in place.
 * Enter or Save keeps the name, and Escape or Cancel leaves it as it was (ADR-0181).
 */
export function CanvasName({ doc, readOnly }: CanvasNameProps) {
  const name = useCanvasName(doc);
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const renameButton = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const helpId = useId();
  const editing = draft !== null && !readOnly;

  useEffect(() => {
    document.title = `${name} · Event Storming`;
  }, [name]);

  // The Rename button renders again after the form closes, so focus moves once it is back.
  const focusRename = useRef(false);
  useEffect(() => {
    if (editing) {
      input.current?.focus();
      input.current?.select();
    } else if (focusRename.current) {
      focusRename.current = false;
      renameButton.current?.focus();
    }
  }, [editing]);

  function close(): void {
    focusRename.current = true;
    setDraft(null);
    setInvalid(false);
  }

  function save(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const next = normaliseCanvasName(draft);
    if (next === null) {
      setInvalid(true);
      input.current?.focus();
      return;
    }
    setCanvasName(doc, next);
    close();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  }

  return (
    <div className="canvas-name">
      <h1>{name}</h1>
      {!readOnly && !editing && (
        <button
          ref={renameButton}
          type="button"
          className="es-button es-button-secondary es-button-small"
          aria-label="Rename canvas"
          onClick={() => setDraft(name)}
        >
          Rename
        </button>
      )}
      {editing && (
        <form className="canvas-name-form" aria-label="Rename canvas" onSubmit={save}>
          <label htmlFor={inputId}>Canvas name</label>
          <input
            ref={input}
            id={inputId}
            className="es-input"
            type="text"
            value={draft}
            maxLength={MAX_CANVAS_NAME_LENGTH * 2}
            aria-invalid={invalid}
            aria-describedby={invalid ? helpId : undefined}
            onChange={(event) => {
              setDraft(event.target.value);
              setInvalid(false);
            }}
            onKeyDown={onKeyDown}
          />
          <button type="submit" className="es-button es-button-primary es-button-small">
            Save
          </button>
          <button type="button" className="es-button es-button-secondary es-button-small" onClick={close}>
            Cancel
          </button>
          {invalid && (
            <p id={helpId} role="alert" className="es-error">
              {NAME_HELP}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
