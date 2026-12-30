import { isStickyKind, type StickyKind } from "@event-storming/board-model";
import { STICKY_STYLES } from "./stickyStyles";

type KindSelectProps = {
  id: string;
  value: StickyKind;
  /** The kinds on offer, in STICKY_KINDS order. */
  kinds: readonly StickyKind[];
  onChange(kind: StickyKind): void;
  /** The id of a note that describes the choice, such as a kind outside the format (ADR-0207). */
  describedBy?: string;
};

/** Picks one of the offered sticky kinds by name, in legend order. */
export function KindSelect({ id, value, kinds, onChange, describedBy }: KindSelectProps) {
  return (
    <select
      id={id}
      aria-describedby={describedBy}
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
