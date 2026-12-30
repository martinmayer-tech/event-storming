/**
 * The emoji reaction controls of a selected sticky (ADR-0206): the picker in its edit menu, and a button
 * over each pill that the board draws along its bottom edge. A viewer, or a page that does not yet know
 * who it is, gets neither.
 */
import { REACTIONS, reactionsOf, toggleReaction, type ReactionId, type Sticky } from "@event-storming/board-model";
import { reactionRow } from "@event-storming/board-model/image/badgeLook";
import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import type { SelfInfo } from "./session";
import type { ShownReaction, StickyDecoration } from "./stickyBadges";
import { styleForSticky } from "./stickyStyles";
import "./reactions.css";

function stickyName(sticky: Sticky): string {
  return sticky.text.trim() || "this sticky";
}

function emojiOf(id: ReactionId): string {
  return REACTIONS.find((reaction) => reaction.id === id)?.emoji ?? "";
}

/** Gives or takes back one reaction, and says which in the live region. */
function toggle(doc: Y.Doc, self: SelfInfo, sticky: Sticky, reaction: ReactionId, announce: (message: string) => void): void {
  const now = toggleReaction(doc, self.id, sticky.id, reaction);
  const emoji = emojiOf(reaction);
  announce(now ? `Reacted ${emoji} to ${stickyName(sticky)}` : `Removed your ${emoji} from ${stickyName(sticky)}`);
}

/** Holds when this page may give reactions: it knows who it is, and the person is no viewer. */
export function canReact(self: SelfInfo | null): self is SelfInfo {
  return self !== null && self.role !== "viewer";
}

type PickerProps = {
  doc: Y.Doc;
  sticky: Sticky;
  self: SelfInfo | null;
  open: boolean;
  onOpenChange(open: boolean): void;
  announce(message: string): void;
  buttonRef: RefObject<HTMLButtonElement | null>;
};

/**
 * The reaction button of the edit menu and its picker of seven emoji. Each choice shows whether the
 * person gave it. A pick toggles it and closes the picker. Escape closes it and gives focus back.
 */
export function ReactionPicker({ doc, sticky, self, open, onOpenChange, announce, buttonRef }: PickerProps) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);
  if (!canReact(self)) return null;
  const given = reactionsOf(doc, self.id)[sticky.id] ?? [];
  const close = () => {
    onOpenChange(false);
    buttonRef.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    // Escape closes the picker only, so the board keeps its selection.
    event.stopPropagation();
    close();
  };
  return (
    <span className="reaction-picker-anchor">
      <IconButton
        ref={buttonRef}
        icon="smile"
        label="Add a reaction"
        aria-expanded={open}
        className={open ? "reaction-open reaction-open-on" : "reaction-open"}
        onClick={() => onOpenChange(!open)}
      />
      {open && (
        <div role="group" aria-label="Reactions" className="reaction-picker" onKeyDown={onKeyDown}>
          {REACTIONS.map((reaction, index) => (
            <button
              key={reaction.id}
              ref={index === 0 ? first : undefined}
              type="button"
              className="reaction-choice"
              aria-label={`${reaction.emoji} ${reaction.name}`}
              aria-pressed={given.includes(reaction.id)}
              data-tooltip={reaction.name}
              onClick={() => {
                toggle(doc, self, sticky, reaction.id, announce);
                close();
              }}
            >
              <span aria-hidden="true">{reaction.emoji}</span>
            </button>
          ))}
        </div>
      )}
    </span>
  );
}

/** The accessible name of one pill, such as "👍 3, you reacted". */
export function pillLabel(reaction: Pick<ShownReaction, "emoji" | "count" | "mine">): string {
  return `${reaction.emoji} ${reaction.count}${reaction.mine ? ", you reacted" : ""}`;
}

type PillsProps = {
  doc: Y.Doc;
  sticky: Sticky;
  self: SelfInfo | null;
  decoration: StickyDecoration | undefined;
  /** True when the sticky shows its author's name, which keeps room on the bottom line. */
  named: boolean;
  /** The display name of a subject, for the names on hover. */
  nameOf(subject: string): string;
  announce(message: string): void;
  /** Opens the picker, which the "+N" pill does. */
  onMore(): void;
};

/**
 * A button over each pill the board draws on the selected sticky, at the same place and turn. Each has
 * an accessible name with its count, says whether the person reacted, and lists who reacted on hover.
 */
export function ReactionPills({ doc, sticky, self, decoration, named, nameOf, announce, onMore }: PillsProps) {
  const reactions = decoration?.reactions ?? [];
  if (reactions.length === 0 || !canReact(self)) return null;
  const style = styleForSticky(sticky);
  const row = reactionRow(style, reactions, decoration?.pins?.length ?? 0, named);
  return (
    <div role="group" aria-label={`Reactions on ${stickyName(sticky)}`} className="reaction-pills">
      {row.pills.map((pill) => {
        const place = {
          left: pill.spot.x,
          top: pill.spot.y,
          width: pill.width,
          transform: pill.spot.angle === 0 ? undefined : `rotate(${pill.spot.angle}deg)`,
        };
        if (pill.kind === "more") {
          return (
            <button
              key="more"
              type="button"
              className="reaction-pill-button"
              style={place}
              aria-label={`${pill.hidden} more ${pill.hidden === 1 ? "reaction" : "reactions"}`}
              onClick={onMore}
            />
          );
        }
        const shown = reactions.find((reaction) => reaction.reaction === pill.reaction);
        return (
          <button
            key={pill.reaction}
            type="button"
            className="reaction-pill-button"
            style={place}
            aria-label={pillLabel(pill)}
            aria-pressed={pill.mine}
            title={(shown?.subjects ?? []).map(nameOf).join(", ")}
            onClick={() => toggle(doc, self, sticky, pill.reaction, announce)}
          />
        );
      })}
    </div>
  );
}

/** The text a sticky's row in the Stickies list shows for its reactions, such as "Reactions: 👍 3, ❤️ 1". */
export function reactionsText(reactions: readonly ShownReaction[] | undefined): string | undefined {
  if (!reactions || reactions.length === 0) return undefined;
  return `Reactions: ${reactions.map((reaction) => `${reaction.emoji} ${reaction.count}`).join(", ")}`;
}
