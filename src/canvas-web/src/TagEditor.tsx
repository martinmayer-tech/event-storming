import { ITEM_PALETTE, MAX_TAG_LENGTH, MAX_TAGS, normaliseTags, tagColour } from "@event-storming/board-model";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { IconButton } from "./IconButton";

type TagEditorProps = {
  tags: readonly string[];
  /** Writes the new list. The model keeps the first spelling of a name that repeats in another case. */
  onChange(tags: string[]): void;
};

/** A tag's chip colours, from the same hash the board draws with (ADR-0250). */
export function chipStyle(name: string): { background: string; color: string } {
  const palette = ITEM_PALETTE[tagColour(name)];
  return { background: palette.fill, color: palette.text };
}

/**
 * Edits the tags of a sticky or an item (ADR-0250): a chip with a remove button for each tag, and a
 * field that adds a tag on Enter or a comma. A name the board refuses shows why and writes nothing.
 */
export function TagEditor({ tags, onChange }: TagEditorProps) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    field.current?.focus();
  }, []);

  function add(): void {
    const name = draft.trim();
    if (name === "") return;
    if (tags.length >= MAX_TAGS) {
      setProblem(`A sticky or item holds at most ${MAX_TAGS} tags.`);
      return;
    }
    try {
      const next = normaliseTags([...tags, name]);
      setProblem(null);
      setDraft("");
      if (next.length !== tags.length) onChange(next);
    } catch {
      setProblem(`A tag holds 1 to ${MAX_TAG_LENGTH} characters, with no comma.`);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add();
    } else if (event.key === "Backspace" && draft === "" && tags.length > 0) {
      onChange(tags.slice(0, -1));
    }
  }

  return (
    <div className="tag-editor" role="group" aria-label="Tags">
      <ul className="tag-list" aria-label="Tags held">
        {tags.map((name) => (
          <li key={name} className="tag-chip" style={chipStyle(name)}>
            <span>{name}</span>
            <button type="button" className="tag-remove" aria-label={`Remove tag ${name}`} onClick={() => onChange(tags.filter((tag) => tag !== name))}>
              ×
            </button>
          </li>
        ))}
      </ul>
      <label className="visually-hidden" htmlFor={`${id}-add`}>
        Add a tag
      </label>
      <input
        ref={field}
        id={`${id}-add`}
        className="tag-field"
        placeholder="Add a tag"
        maxLength={MAX_TAG_LENGTH + 8}
        value={draft}
        aria-describedby={problem === null ? undefined : `${id}-problem`}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {problem !== null && (
        <p id={`${id}-problem`} className="tag-problem" role="status">
          {problem}
        </p>
      )}
    </div>
  );
}

/** The Tags button of a sticky or item menu, which opens the tag editor below it. */
export function TagButton({ tags, onChange }: TagEditorProps) {
  const [open, setOpen] = useState(false);
  const count = tags.length;
  return (
    <span className="tag-button">
      <IconButton
        icon="tag"
        label={count === 0 ? "Tags" : `Tags, ${count}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          className="tag-popover board-float"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation();
              setOpen(false);
            }
          }}
        >
          <TagEditor tags={tags} onChange={onChange} />
        </div>
      )}
    </span>
  );
}
