import {
  MAX_STICKY_TEXT_LENGTH,
  STICKY_KINDS,
  type Sticky,
  type StickyKind,
} from "@event-storming/board-model";
import { useId, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { KindSelect } from "./KindSelect";
import { KIND_LABEL_HEIGHT, boundingBox, labelArea, styleForKind } from "./stickyStyles";

/** Where Tab, Shift+Tab, and Enter put the next sticky (ADR-0184). */
export type NextDirection = "right" | "left" | "below";

/** The gap in canvas pixels between a sticky and the next one that Tab or Enter adds: one grid step. */
export const NEXT_STICKY_GAP = 24;

/** Gives the top-left of the next sticky of the same kind beside a sticky. */
export function nextStickyPosition(sticky: Sticky, direction: NextDirection): { x: number; y: number } {
  const box = boundingBox(styleForKind(sticky.kind));
  switch (direction) {
    case "right":
      return { x: sticky.x + box.width + NEXT_STICKY_GAP, y: sticky.y };
    case "left":
      return { x: sticky.x - box.width - NEXT_STICKY_GAP, y: sticky.y };
    case "below":
      return { x: sticky.x, y: sticky.y + box.height + NEXT_STICKY_GAP };
  }
}

/** Maps a key in the text field to the next sticky it adds, or null for any other key. */
export function nextDirectionForKey(event: Pick<KeyboardEvent, "key" | "shiftKey" | "ctrlKey" | "metaKey" | "altKey">): NextDirection | null {
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (event.key === "Tab") return event.shiftKey ? "left" : "right";
  if (event.key === "Enter") return "below";
  return null;
}

/** The text stays one line, so a pasted line break becomes a space. */
function oneLine(text: string): string {
  return text.replace(/\s*[\r\n]+\s*/g, " ");
}

type StickyOverlayProps = {
  sticky: Sticky;
  /** The kinds of the current workshop format. The menu adds the sticky's own kind. */
  formatKinds: readonly StickyKind[];
  /** The format's name when the sticky's kind lies outside it, for a soft note that blocks nothing (ADR-0207). */
  outsideFormat?: string;
  /** The text being written, or null when the sticky's text is closed. */
  draft: string | null;
  onDraft(text: string): void;
  /** Writes the text and closes it: Escape. */
  onDone(): void;
  /** Writes the text and closes it when focus leaves the field. */
  onLeave(): void;
  /** Writes the text and adds the next sticky. */
  onNext(direction: NextDirection): void;
  onKind(kind: StickyKind): void;
  /** Marks a domain event as pivotal or clears the mark (ADR-0190). Without it, the menu offers no toggle. */
  onPivotal?(pivotal: boolean): void;
  onDuplicate(): void;
  onDelete(): void;
  /** More toggles before Duplicate, such as the walk-through ticks and the interest pin (ADR-0191). */
  actions?: ReactNode;
  /** Controls that sit on the sticky itself at canvas size, such as the reaction pills (ADR-0206). */
  marks?: ReactNode;
  /**
   * The words for a sticky that another person holds, such as "Locked: Ana is editing this sticky"
   * (ADR-0209). The menu then offers only Duplicate, and the text stays closed.
   */
  locked?: string;
};

/**
 * The parts that float over the selected sticky (ADR-0184): the edit menu above it, the text field
 * on it while its text is open, and the key hint below it. StickyScene places the frame.
 */
export function StickyOverlay({
  sticky,
  formatKinds,
  outsideFormat,
  draft,
  onDraft,
  onDone,
  onLeave,
  onNext,
  onKind,
  onPivotal,
  onDuplicate,
  actions,
  marks,
  onDelete,
  locked,
}: StickyOverlayProps) {
  const id = useId();
  const style = styleForKind(sticky.kind);
  const box = boundingBox(style);
  const area = labelArea(style);
  const label = `${style.name}: ${sticky.text}`;
  // A sticky of a kind outside the format keeps its kind on offer, as in the edit form.
  const kinds = STICKY_KINDS.filter((option) => formatKinds.includes(option) || option === sticky.kind);
  const textTop = area.y + KIND_LABEL_HEIGHT;

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    // A key that picks a word in an input method stays with the input method.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      // Escape ends the edit only, so no panel or dialog around the board closes too.
      event.stopPropagation();
      onDone();
      return;
    }
    const direction = nextDirectionForKey(event);
    if (direction) {
      event.preventDefault();
      onNext(direction);
    }
  }

  if (locked !== undefined) {
    return (
      <>
        <div role="group" aria-label={`Edit menu for ${label}`} aria-describedby={`${id}-locked`} className="sticky-menu sticky-menu-locked">
          <span id={`${id}-locked`} className="sticky-menu-lock">
            <Icon name="lock" size={16} />
            {locked}
          </span>
          <IconButton icon="copy" label="Duplicate" onClick={onDuplicate} />
        </div>
        {marks}
      </>
    );
  }

  return (
    <>
      <div role="group" aria-label={`Edit menu for ${label}`} className="sticky-menu">
        <span className="sticky-menu-kind">
          <span className="sticky-menu-swatch" aria-hidden="true" style={{ background: style.fill }} />
          <label className="visually-hidden" htmlFor={`${id}-kind`}>
            Change kind
          </label>
          <KindSelect
            id={`${id}-kind`}
            value={sticky.kind}
            kinds={kinds}
            onChange={onKind}
            describedBy={outsideFormat === undefined ? undefined : `${id}-outside`}
          />
        </span>
        {outsideFormat !== undefined && (
          <span id={`${id}-outside`} className="sticky-menu-outside" title={`This kind is not part of ${outsideFormat}. It stays on the board.`}>
            Not in {outsideFormat}
          </span>
        )}
        {onPivotal && sticky.kind === "domain-event" && (
          <IconButton
            icon="pivot"
            label="Pivotal event"
            aria-pressed={sticky.pivotal === true}
            onClick={() => onPivotal(sticky.pivotal !== true)}
          />
        )}
        {actions}
        <IconButton icon="copy" label="Duplicate" onClick={onDuplicate} />
        <IconButton icon="bin" tone="danger" label="Delete" className="sticky-menu-delete" onClick={onDelete} />
      </div>
      {marks}
      {draft !== null && (
        <>
          <div className="sticky-editor-frame">
            <textarea
              key={sticky.id}
              className="sticky-editor"
              aria-label={`${style.name} text`}
              aria-describedby={`${id}-hint`}
              autoFocus
              rows={1}
              spellCheck
              value={draft}
              maxLength={MAX_STICKY_TEXT_LENGTH}
              style={{
                left: area.x,
                top: textTop,
                width: area.width,
                height: Math.max(box.height - textTop - area.x, 20),
              }}
              onChange={(event) => onDraft(oneLine(event.target.value))}
              onKeyDown={handleKeyDown}
              onBlur={onLeave}
            />
          </div>
          <p id={`${id}-hint`} className="sticky-hint">
            <span>
              <kbd>Tab</kbd> next right
            </span>
            <span>
              <kbd>Shift+Tab</kbd> left
            </span>
            <span>
              <kbd>Enter</kbd> below
            </span>
            <span>
              <kbd>Esc</kbd> done
            </span>
          </p>
        </>
      )}
    </>
  );
}
