import type { StickyKind } from "@event-storming/board-model";
import { useRef, useState, type KeyboardEvent } from "react";
import { KindSwatch } from "./KindSwatch";
import { STICKY_STYLES } from "./stickyStyles";

/** The swatch size and edge of the tool rail, so the picker shows the same icons (ADR-0183). */
const SWATCH_SCALE = 0.16;
const OUTLINE_OPACITY = 0.35;

/** Letters typed within this time join one type-ahead search. */
export const TYPE_AHEAD_MS = 500;

type KindPickerProps = {
  id: string;
  /** Names the list of options. It matches the visible label of the button. */
  label: string;
  value: StickyKind;
  /** The kinds on offer, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
  /** True when the value stands for stickies of different kinds. The button then reads "Mixed kinds" (ADR-0189). */
  mixed?: boolean;
  onChange(kind: StickyKind): void;
};

/** The words of a picker whose stickies hold more than one kind. */
export const MIXED_KINDS_LABEL = "Mixed kinds";

function KindIcon({ kind }: { kind: StickyKind }) {
  return (
    <span className="kind-picker-icon" aria-hidden="true">
      <KindSwatch kind={kind} scale={SWATCH_SCALE} outlineOpacity={OUTLINE_OPACITY} />
    </span>
  );
}

function isTypeAheadKey(event: KeyboardEvent): boolean {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;
}

/**
 * Picks one sticky kind, with each kind's icon to the left of its name (ADR-0188). It follows the
 * select-only combobox pattern: focus stays on the button, and the active option is its active
 * descendant. Arrow keys, Home, End, Enter, Space, Escape, Tab, and type-ahead work as in a select.
 */
export function KindPicker({ id, label, value, kinds, mixed = false, onChange }: KindPickerProps) {
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<StickyKind>(value);
  const typed = useRef({ text: "", at: 0 });
  const shown = kinds.includes(value) ? value : (kinds[0] ?? value);

  function show(kind: StickyKind): void {
    setActive(kind);
    setOpen(true);
  }

  function choose(kind: StickyKind): void {
    setOpen(false);
    if (kind !== value || mixed) onChange(kind);
  }

  /** Finds the next kind whose name starts with the letters typed so far. */
  function typeAhead(letter: string, from: StickyKind): StickyKind | undefined {
    const now = Date.now();
    const text = now - typed.current.at < TYPE_AHEAD_MS ? typed.current.text + letter : letter;
    typed.current = { text, at: now };
    const start = Math.max(0, kinds.indexOf(from));
    // A repeated first letter moves on to the next match. A longer search may stay put.
    const offset = text.length === 1 ? 1 : 0;
    const order = [...kinds.slice(start + offset), ...kinds.slice(0, start + offset)];
    const search = text.toLowerCase();
    return order.find((kind) => STICKY_STYLES[kind].name.toLowerCase().startsWith(search));
  }

  function typingAhead(): boolean {
    return Date.now() - typed.current.at < TYPE_AHEAD_MS && typed.current.text !== "";
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    const last = kinds[kinds.length - 1] ?? shown;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        show(shown);
      } else if (event.key === "Home" || event.key === "End") {
        event.preventDefault();
        show(event.key === "Home" ? (kinds[0] ?? shown) : last);
      } else if (isTypeAheadKey(event)) {
        event.preventDefault();
        show(typeAhead(event.key, shown) ?? shown);
      }
      return;
    }
    const index = kinds.indexOf(active);
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive(kinds[Math.min(index + 1, kinds.length - 1)] ?? active);
        return;
      case "ArrowUp":
        event.preventDefault();
        setActive(kinds[Math.max(index - 1, 0)] ?? active);
        return;
      case "Home":
        event.preventDefault();
        setActive(kinds[0] ?? active);
        return;
      case "End":
        event.preventDefault();
        setActive(last);
        return;
      case "Enter":
        event.preventDefault();
        choose(active);
        return;
      case "Escape":
        // Escape closes the list only, so the form or panel around it stays open.
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        return;
      case "Tab":
        // Tab keeps the active kind and moves focus on, as a select does.
        choose(active);
        return;
      default:
        if (event.key === " " && !typingAhead()) {
          event.preventDefault();
          choose(active);
        } else if (isTypeAheadKey(event)) {
          event.preventDefault();
          setActive(typeAhead(event.key, active) ?? active);
        }
    }
  }

  return (
    <div className="kind-picker">
      <button
        id={id}
        type="button"
        role="combobox"
        className="kind-picker-button"
        value={shown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show(shown))}
        onKeyDown={handleKeyDown}
        onBlur={() => setOpen(false)}
      >
        {mixed ? (
          <span className="kind-picker-name">{MIXED_KINDS_LABEL}</span>
        ) : (
          <>
            <KindIcon kind={shown} />
            <span className="kind-picker-name">{STICKY_STYLES[shown].name}</span>
          </>
        )}
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-label={label} className="kind-picker-list">
          {kinds.map((kind) => (
            <li
              key={kind}
              id={`${id}-${kind}`}
              role="option"
              data-kind={kind}
              aria-selected={!mixed && kind === shown}
              className={kind === active ? "kind-picker-option kind-picker-active" : "kind-picker-option"}
              // The button keeps focus, so a press on an option never closes the list first.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(kind)}
              onClick={() => choose(kind)}
            >
              <KindIcon kind={kind} />
              <span>{STICKY_STYLES[kind].name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
