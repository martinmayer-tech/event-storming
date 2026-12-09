import {
  MAX_STICKY_TEXT_LENGTH,
  STICKY_KINDS,
  isStickyKind,
  type Sticky,
  type StickyKind,
  type StickyPatch,
} from "@event-storming/board-model";
import { useId, useState, type FormEvent } from "react";
import { STICKY_STYLES } from "./stickyStyles";

type StickyEditFormProps = {
  sticky: Sticky;
  onSave(patch: StickyPatch): void;
  onCancel(): void;
};

/** Reads a coordinate field. Blank or non-finite input gives null. */
function parseCoordinate(value: string): number | null {
  if (value.trim() === "") {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

/**
 * Edits the text, kind, and position of one sticky. Save hands over only
 * the fields the collaborator changed since the form opened.
 */
export function StickyEditForm({ sticky, onSave, onCancel }: StickyEditFormProps) {
  const id = useId();
  const [opened] = useState(sticky);
  const [text, setText] = useState(sticky.text);
  const [kind, setKind] = useState<StickyKind>(sticky.kind);
  const [x, setX] = useState(String(sticky.x));
  const [y, setY] = useState(String(sticky.y));

  const parsedX = parseCoordinate(x);
  const parsedY = parseCoordinate(y);
  const valid = parsedX !== null && parsedY !== null;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (parsedX === null || parsedY === null) {
      return;
    }
    const patch: StickyPatch = {};
    if (text !== opened.text) patch.text = text;
    if (kind !== opened.kind) patch.kind = kind;
    if (parsedX !== opened.x) patch.x = parsedX;
    if (parsedY !== opened.y) patch.y = parsedY;
    onSave(patch);
  }

  return (
    <form aria-label="Edit sticky" className="edit-sticky" onSubmit={handleSubmit}>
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
      <select
        id={`${id}-kind`}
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
      <label htmlFor={`${id}-x`}>X</label>
      <input
        id={`${id}-x`}
        type="number"
        value={x}
        onChange={(event) => setX(event.target.value)}
      />
      <label htmlFor={`${id}-y`}>Y</label>
      <input
        id={`${id}-y`}
        type="number"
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
