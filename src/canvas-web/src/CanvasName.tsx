import {
  MAX_CANVAS_NAME_LENGTH,
  nameOf,
  normaliseCanvasName,
  setCanvasName,
} from "@event-storming/board-model";
import { useEffect, useRef, useState } from "react";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import { editableTitleProps, TitleEditor } from "./TitleEditor";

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
 * The canvas name as the page heading. A person with edit access presses the name, or the pencil
 * button, to rename the canvas in place. Enter or a blur keeps the name, and Escape leaves it
 * as it was (ADR-0181, ADR-0185).
 */
export function CanvasName({ doc, readOnly }: CanvasNameProps) {
  const name = useCanvasName(doc);
  const [editing, setEditing] = useState(false);
  const renameButton = useRef<HTMLButtonElement>(null);
  const open = editing && !readOnly;

  useEffect(() => {
    document.title = `${name} · Event Storming`;
  }, [name]);

  // The pencil renders again after the field closes, so focus moves once it is back.
  const focusRename = useRef(false);
  useEffect(() => {
    if (!open && focusRename.current) {
      focusRename.current = false;
      renameButton.current?.focus();
    }
  }, [open]);

  function close(returnFocus: boolean): void {
    focusRename.current = returnFocus;
    setEditing(false);
  }

  if (open) {
    return (
      <div className="canvas-name">
        {/* The heading stays for screen readers while the field takes its place. */}
        <h1 className="visually-hidden">{name}</h1>
        <TitleEditor
          initial={name}
          formLabel="Rename canvas"
          fieldLabel="Canvas name"
          help={NAME_HELP}
          maxLength={MAX_CANVAS_NAME_LENGTH * 2}
          normalise={normaliseCanvasName}
          onSave={(next) => setCanvasName(doc, next)}
          onClose={close}
          className="canvas-name-form"
        />
      </div>
    );
  }

  return (
    <div className="canvas-name">
      <h1 {...editableTitleProps({ editable: !readOnly, onEdit: () => setEditing(true) })}>{name}</h1>
      {!readOnly && (
        <IconButton ref={renameButton} icon="pencil" label="Rename canvas" onClick={() => setEditing(true)} />
      )}
    </div>
  );
}
