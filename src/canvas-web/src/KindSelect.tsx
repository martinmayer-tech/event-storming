import {
  STICKY_KINDS,
  isStickyKind,
  type StickyKind,
} from "@event-storming/board-model";
import { STICKY_STYLES } from "./stickyStyles";

type KindSelectProps = {
  id: string;
  value: StickyKind;
  onChange(kind: StickyKind): void;
};

/** Picks one of the eight sticky kinds by name, in legend order. */
export function KindSelect({ id, value, onChange }: KindSelectProps) {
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
      {STICKY_KINDS.map((option) => (
        <option key={option} value={option}>
          {STICKY_STYLES[option].name}
        </option>
      ))}
    </select>
  );
}
