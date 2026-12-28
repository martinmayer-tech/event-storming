/**
 * The Rephrase toggle in a sticky's edit menu (ADR-0193). It flags a sticky whose words need another
 * try. The book tilts such a sticky as a quiet signal. We draw a flag on it and never rotate it.
 */
import { updateSticky, type Sticky } from "@event-storming/board-model";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import { styleForKind } from "./stickyStyles";

type RephraseToggleProps = { doc: Y.Doc; sticky: Sticky; announce(message: string): void };

/** Flags the sticky to rephrase, or clears the flag. A label is board structure, so it gets no toggle. */
export function RephraseToggle(props: RephraseToggleProps) {
  const { doc, sticky, announce } = props;
  if (sticky.kind === "label") return null;
  const flagged = sticky.rephrase === true;
  const label = `${styleForKind(sticky.kind).name}: ${sticky.text}`;
  return (
    <IconButton
      icon="flag"
      label="Rephrase"
      className="rephrase-toggle"
      aria-pressed={flagged}
      onClick={() => {
        updateSticky(doc, sticky.id, { rephrase: !flagged });
        announce(flagged ? `Cleared the rephrase flag of ${label}` : `Flagged ${label} to rephrase`);
      }}
    />
  );
}
