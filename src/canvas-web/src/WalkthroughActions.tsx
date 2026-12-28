/** The walk-through toggles of a sticky's edit menu (ADR-0191): Validated on an event, Resolved on a hotspot. */
import { updateSticky, type Sticky } from "@event-storming/board-model";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import { styleForKind } from "./stickyStyles";
import "./walkthrough.css";

export function WalkthroughActions(props: { doc: Y.Doc; sticky: Sticky; announce(message: string): void }) {
  const { doc, sticky, announce } = props;
  const label = `${styleForKind(sticky.kind).name}: ${sticky.text}`;
  if (sticky.kind === "domain-event") {
    const validated = sticky.validated === true;
    return (
      <IconButton
        icon="check"
        label="Validated"
        className="walkthrough-toggle"
        aria-pressed={validated}
        onClick={() => {
          updateSticky(doc, sticky.id, { validated: !validated });
          announce(validated ? `Cleared the validated mark of ${label}` : `Marked ${label} as validated`);
        }}
      />
    );
  }
  if (sticky.kind === "hotspot") {
    const resolved = sticky.resolved === true;
    return (
      <IconButton
        icon="resolve"
        label="Resolved"
        className="walkthrough-toggle"
        aria-pressed={resolved}
        onClick={() => {
          updateSticky(doc, sticky.id, { resolved: !resolved });
          announce(resolved ? `Reopened ${label}` : `Marked ${label} as resolved`);
        }}
      />
    );
  }
  return null;
}
