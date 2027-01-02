import { STICKY_KINDS, type Sticky, type StickyKind } from "@event-storming/board-model";
import type { LayoutAction } from "@event-storming/board-model";
import { ArrangeMenu } from "./ArrangeMenu";
import { IconButton } from "./IconButton";
import { KindPicker } from "./KindPicker";

type SelectionBarProps = {
  /** The selected stickies, two or more. */
  stickies: readonly Sticky[];
  /** The kinds of the current workshop format. The picker adds each selected sticky's own kind. */
  formatKinds: readonly StickyKind[];
  onKind(kind: StickyKind): void;
  onDuplicate(): void;
  onDelete(): void;
  onClear(): void;
  /**
   * With exactly two stickies, the connector between them (ADR-0190): "none" offers Connect from the
   * first selected to the second, and "joined" offers to remove the connector. Absent, the bar offers neither.
   */
  connection?: { state: "none" | "joined"; from: Sticky; to: Sticky; onConnect(): void; onDisconnect(): void };
  /** Lines the selection up as one undo step (ADR-0246). Absent for a viewer. */
  onArrange?(action: LayoutAction): void;
};

/** A sticky's text for a button name, or its kind when the text is empty. */
function nameOf(sticky: Sticky): string {
  const text = sticky.text.trim().split("\n")[0] ?? "";
  return text === "" ? "the empty sticky" : text;
}

/**
 * The bar that acts on a selection of two or more stickies (ADR-0189). It shows the count, the kind
 * picker of ADR-0188, and icon buttons for Duplicate, Delete, and Clear selection.
 */
export function SelectionBar({ stickies, formatKinds, onKind, onDuplicate, onDelete, onClear, connection, onArrange }: SelectionBarProps) {
  const count = stickies.length;
  const own = new Set(stickies.map((sticky) => sticky.kind));
  const kinds = STICKY_KINDS.filter((kind) => formatKinds.includes(kind) || own.has(kind));
  const [first] = own;
  const shared = own.size === 1 && first !== undefined ? first : null;
  return (
    <div role="toolbar" aria-label="Selection" className="selection-bar board-float">
      <p className="selection-count">{count} selected</p>
      <label className="visually-hidden" htmlFor="selection-kind">
        Change kind
      </label>
      <KindPicker
        id="selection-kind"
        label="Change kind"
        value={shared ?? kinds[0] ?? "domain-event"}
        mixed={shared === null}
        kinds={kinds}
        onChange={onKind}
      />
      {connection?.state === "none" && (
        <IconButton
          icon="connect"
          label={`Connect ${nameOf(connection.from)} to ${nameOf(connection.to)}`}
          onClick={connection.onConnect}
        />
      )}
      {connection?.state === "joined" && (
        <IconButton icon="disconnect" label="Remove the connector" onClick={connection.onDisconnect} />
      )}
      {onArrange && <ArrangeMenu count={count} onPick={onArrange} />}
      <IconButton icon="copy" label={`Duplicate ${count} stickies`} onClick={onDuplicate} />
      <IconButton icon="bin" tone="danger" label={`Delete ${count} stickies`} onClick={onDelete} />
      <IconButton icon="close" label="Clear selection" onClick={onClear} />
    </div>
  );
}
