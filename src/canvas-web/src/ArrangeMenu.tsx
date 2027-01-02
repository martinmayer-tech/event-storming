import { LAYOUT_ACTIONS, LAYOUT_LABELS, layoutMinimum, type LayoutAction } from "@event-storming/board-model";

type ArrangeMenuProps = {
  /** How many boxes the selection holds. An action that needs more stays off. */
  count: number;
  onPick(action: LayoutAction): void;
};

/**
 * The Arrange menu of ADR-0246: align six ways, distribute two ways, and tidy. A native select works
 * with a keyboard, a screen reader, and a phone. Each pick runs once and the menu returns to its title.
 */
export function ArrangeMenu({ count, onPick }: ArrangeMenuProps) {
  if (count < 2) return null;
  return (
    <select
      className="arrange-menu"
      aria-label="Arrange"
      value=""
      onChange={(event) => {
        const action = event.target.value as LayoutAction;
        event.target.value = "";
        if (action) onPick(action);
      }}
    >
      <option value="" disabled>
        Arrange
      </option>
      {LAYOUT_ACTIONS.map((action) => (
        <option key={action} value={action} disabled={count < layoutMinimum(action)}>
          {LAYOUT_LABELS[action]}
        </option>
      ))}
    </select>
  );
}
