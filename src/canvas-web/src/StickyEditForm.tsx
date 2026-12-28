import {
  MAX_COORDINATE,
  MAX_STICKY_NOTE_LENGTH,
  MAX_STICKY_TEXT_LENGTH,
  STICKY_KINDS,
  isStickyCoordinate,
  type Sticky,
  type StickyKind,
  type StickyPatch,
} from "@event-storming/board-model";
import { useId, useState, type FormEvent, type KeyboardEvent } from "react";
import { KindPicker } from "./KindPicker";

type StickyEditFormProps = {
  sticky: Sticky;
  /** The kinds of the current workshop format. The form adds the sticky's own kind. */
  formatKinds: readonly StickyKind[];
  onSave(patch: StickyPatch): void;
  onCancel(): void;
};

/**
 * Reads a coordinate field. Blank or non-finite input gives null, and so does a value past
 * MAX_COORDINATE. An unchanged value passes, so a far sticky of an older canvas keeps its other edits (ADR-0080).
 */
function parseCoordinate(value: string, opened: number): number | null {
  if (value.trim() === "") {
    return null;
  }
  const number = Number(value);
  return isStickyCoordinate(number) || number === opened ? number : null;
}

/**
 * Edits the text, kind, technology note, and position of one sticky.
 * Save hands over only the fields the collaborator changed since the form opened.
 * An emptied note goes over as "", which clears it.
 */
export function StickyEditForm({ sticky, formatKinds, onSave, onCancel }: StickyEditFormProps) {
  const id = useId();
  const [opened] = useState(sticky);
  const [text, setText] = useState(sticky.text);
  const [kind, setKind] = useState<StickyKind>(sticky.kind);
  const [note, setNote] = useState(sticky.note ?? "");
  const [x, setX] = useState(String(sticky.x));
  const [y, setY] = useState(String(sticky.y));

  // A sticky of a kind outside the format keeps its kind on offer, so it stays editable.
  const kinds = STICKY_KINDS.filter(
    (option) => formatKinds.includes(option) || option === opened.kind,
  );
  const parsedX = parseCoordinate(x, opened.x);
  const parsedY = parseCoordinate(y, opened.y);
  const valid = parsedX !== null && parsedY !== null;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (parsedX === null || parsedY === null) {
      return;
    }
    const patch: StickyPatch = {};
    if (text !== opened.text) patch.text = text;
    if (kind !== opened.kind) patch.kind = kind;
    if (note !== (opened.note ?? "")) patch.note = note;
    if (parsedX !== opened.x) patch.x = parsedX;
    if (parsedY !== opened.y) patch.y = parsedY;
    onSave(patch);
  }

  // Escape anywhere in the form acts as Cancel (REQ-003 of 0000011).
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>): void {
    if (event.key !== "Escape") {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    onCancel();
  }

  return (
    <form
      aria-label="Edit sticky"
      className="edit-sticky"
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <label htmlFor={`${id}-text`}>Text</label>
      <input
        id={`${id}-text`}
        type="text"
        autoFocus
        value={text}
        maxLength={MAX_STICKY_TEXT_LENGTH}
        onChange={(event) => setText(event.target.value)}
      />
      <label htmlFor={`${id}-kind`}>Kind</label>
      <KindPicker id={`${id}-kind`} label="Kind" value={kind} kinds={kinds} onChange={setKind} />
      <label htmlFor={`${id}-note`}>Technology note</label>
      <textarea
        id={`${id}-note`}
        value={note}
        maxLength={MAX_STICKY_NOTE_LENGTH}
        onChange={(event) => setNote(event.target.value)}
      />
      {/* A drag or an agent can set a fraction, so the browser must not snap to whole steps (ADR-0091). */}
      <label htmlFor={`${id}-x`}>X</label>
      <input
        id={`${id}-x`}
        type="number"
        step="any"
        min={Math.min(-MAX_COORDINATE, opened.x)}
        max={Math.max(MAX_COORDINATE, opened.x)}
        value={x}
        onChange={(event) => setX(event.target.value)}
      />
      <label htmlFor={`${id}-y`}>Y</label>
      <input
        id={`${id}-y`}
        type="number"
        step="any"
        min={Math.min(-MAX_COORDINATE, opened.y)}
        max={Math.max(MAX_COORDINATE, opened.y)}
        value={y}
        onChange={(event) => setY(event.target.value)}
      />
      <button type="submit" disabled={!valid}>
        Save
      </button>
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
}
