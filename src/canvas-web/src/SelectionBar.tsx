import { STICKY_KINDS, type Sticky, type StickyKind } from "@event-storming/board-model";
import { IconButton } from "./IconButton";
import { KindPicker } from "./KindPicker";

type SelectionBarProps = {
  /** The selected stickies, two or more. */
  stickies: readonly Sticky[];
  /** The kinds of the current phase. The picker adds each selected sticky's own kind. */
  phaseKinds: readonly StickyKind[];
  onKind(kind: StickyKind): void;
  onDuplicate(): void;
  onDelete(): void;
  onClear(): void;
};

/**
 * The bar that acts on a selection of two or more stickies (ADR-0189). It shows the count, the kind
 * picker of ADR-0188, and icon buttons for Duplicate, Delete, and Clear selection.
 */
export function SelectionBar({ stickies, phaseKinds, onKind, onDuplicate, onDelete, onClear }: SelectionBarProps) {
  const count = stickies.length;
  const own = new Set(stickies.map((sticky) => sticky.kind));
  const kinds = STICKY_KINDS.filter((kind) => phaseKinds.includes(kind) || own.has(kind));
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
      <IconButton icon="copy" label={`Duplicate ${count} stickies`} onClick={onDuplicate} />
      <IconButton icon="bin" tone="danger" label={`Delete ${count} stickies`} onClick={onDelete} />
      <IconButton icon="close" label="Clear selection" onClick={onClear} />
    </div>
  );
}
