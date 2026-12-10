import { isStickyKind, type StickyKind } from "@event-storming/board-model";
import { STICKY_STYLES } from "./stickyStyles";

type KindSelectProps = {
  id: string;
  value: StickyKind;
  /** The kinds on offer, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
  onChange(kind: StickyKind): void;
};

/** Picks one of the offered sticky kinds by name, in legend order. */
export function KindSelect({ id, value, kinds, onChange }: KindSelectProps) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => {
        if (isStickyKind(event.target.value)) {
          onChange(event.target.value);
        }
      }}
    >
      {kinds.map((option) => (
        <option key={option} value={option}>
          {STICKY_STYLES[option].name}
        </option>
      ))}
    </select>
  );
}
