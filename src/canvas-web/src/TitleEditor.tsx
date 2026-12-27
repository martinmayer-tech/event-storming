import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

type TitleEditorProps = {
  /** The title when the edit starts. */
  initial: string;
  /** The name of the form, such as "Rename canvas". */
  formLabel: string;
  /** The label of the field, such as "Canvas name". The label stays hidden, as the field sits in the title's place. */
  fieldLabel: string;
  /** The rule that a refused title breaks. */
  help: string;
  maxLength: number;
  /** Returns the title to store, or null when the rule refuses it. */
  normalise(value: string): string | null;
  /** Stores a title that differs from the initial one. */
  onSave(next: string): void;
  /**
   * Ends the edit. `returnFocus` is true after Enter or Escape, so focus goes back to the rename
   * button. After a blur, focus stays where the person put it.
   */
  onClose(returnFocus: boolean): void;
  className?: string;
};

/**
 * A title that turns into a text field in place (ADR-0185). Enter or a blur saves it, and Escape
 * leaves it as it was. Enter on a refused title shows the rule and keeps the field. A blur on a
 * refused title leaves the title as it was.
 */
export function TitleEditor({
  initial,
  formLabel,
  fieldLabel,
  help,
  maxLength,
  normalise,
  onSave,
  onClose,
  className,
}: TitleEditorProps) {
  const [draft, setDraft] = useState(initial);
  const [invalid, setInvalid] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  // Set once the edit ends, so the blur that follows a close saves nothing a second time.
  const ended = useRef(false);
  const inputId = useId();
  const helpId = useId();

  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, []);

  function finish(returnFocus: boolean): void {
    ended.current = true;
    onClose(returnFocus);
  }

  function commit(next: string): void {
    if (next !== initial) onSave(next);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (ended.current) return;
    const next = normalise(draft);
    if (next === null) {
      setInvalid(true);
      input.current?.focus();
      return;
    }
    commit(next);
    finish(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key !== "Escape") return;
    event.preventDefault();
    // Escape ends the edit only, so no panel or dialog around the title closes too.
    event.stopPropagation();
    finish(true);
  }

  function handleBlur(): void {
    if (ended.current) return;
    const next = normalise(draft);
    if (next !== null) commit(next);
    finish(false);
  }

  return (
    <form className={["title-editor", className ?? ""].join(" ").trim()} aria-label={formLabel} onSubmit={handleSubmit}>
      <label htmlFor={inputId} className="visually-hidden">
        {fieldLabel}
      </label>
      <input
        ref={input}
        id={inputId}
        className="es-input title-editor-input"
        type="text"
        value={draft}
        maxLength={maxLength}
        aria-invalid={invalid}
        aria-describedby={invalid ? helpId : undefined}
        onChange={(event) => {
          setDraft(event.target.value);
          setInvalid(false);
        }}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
      />
      {invalid && (
        <p id={helpId} role="alert" className="es-error title-editor-error">
          {help}
        </p>
      )}
    </form>
  );
}

/**
 * The text of a title that a press turns into a field (ADR-0185). The press is for the pointer.
 * The pencil button beside the title is the keyboard path, so the title adds no extra tab stop.
 */
export function editableTitleProps({ editable, onEdit }: { editable: boolean; onEdit(): void }) {
  if (!editable) return {};
  return { className: "editable-title", onClick: onEdit };
}
