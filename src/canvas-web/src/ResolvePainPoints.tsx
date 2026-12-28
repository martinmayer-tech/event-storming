/** The hotspot status parts of the Pain points panel (ADR-0191): the open count and the resolve button. */
import { updateSticky, type Sticky } from "@event-storming/board-model";
import type * as Y from "yjs";
import "./walkthrough.css";

/** The label of a hotspot whose text holds only white space, as the panel reads it. */
const UNTITLED = "Untitled";

/** The count of open hotspots above the list. */
export function OpenCount(props: { stickies: readonly Sticky[] }) {
  let hotspots = 0;
  let open = 0;
  for (const sticky of props.stickies) {
    if (sticky.kind !== "hotspot") continue;
    hotspots += 1;
    if (!sticky.resolved) open += 1;
  }
  if (hotspots === 0) return null;
  return (
    <p className="walkthrough-open-count">
      {open} open of {hotspots} {hotspots === 1 ? "hotspot" : "hotspots"}
    </p>
  );
}

/** Marks one hotspot resolved or open. */
export function ResolveButton(props: { doc: Y.Doc; sticky: Sticky; readOnly: boolean; announce(message: string): void }) {
  const { doc, sticky, readOnly, announce } = props;
  if (sticky.kind !== "hotspot") return null;
  const resolved = sticky.resolved === true;
  const text = sticky.text.trim() === "" ? UNTITLED : sticky.text;
  return (
    <span className="walkthrough-status">
      <span className={resolved ? "walkthrough-status-word walkthrough-resolved" : "walkthrough-status-word"}>
        {resolved ? "Resolved" : "Open"}
      </span>
      {!readOnly && (
        <button
          type="button"
          className="es-button walkthrough-resolve"
          onClick={() => {
            updateSticky(doc, sticky.id, { resolved: !resolved });
            announce(resolved ? `Reopened Hotspot: ${text}` : `Marked Hotspot: ${text} as resolved`);
          }}
        >
          {resolved ? `Reopen ${text}` : `Mark ${text} resolved`}
        </button>
      )}
    </span>
  );
}
