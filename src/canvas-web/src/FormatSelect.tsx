import {
  FORMATS,
  FORMAT_LABELS,
  isFormat,
  formatOf,
  type Format,
} from "@event-storming/board-model";
import { useEffect, useState } from "react";
import type * as Y from "yjs";

/**
 * Reads the canvas workshop format and follows every change, local or remote.
 * It listens to document updates, so it never creates the canvas root.
 */
export function useFormat(doc: Y.Doc): Format {
  const [format, setFormatState] = useState<Format>(() => formatOf(doc));
  useEffect(() => {
    const refresh = () => setFormatState(formatOf(doc));
    refresh();
    doc.on("update", refresh);
    return () => doc.off("update", refresh);
  }, [doc]);
  return format;
}

type FormatSelectProps = {
  id: string;
  value: Format;
  /** True for a viewer, who sees the format but cannot change it. */
  disabled: boolean;
  onChange(format: Format): void;
};

/**
 * The Workshop format switch of the board top bar: one radio button per format, in FORMATS order (ADR-0183).
 * The book calls Big Picture, Process Modelling, and Software Design workshop formats, so no label says phase (ADR-0198).
 * Each radio covers its segment, so a click anywhere on the segment picks it, and the arrow keys move along.
 */
export function FormatSelect({ id, value, disabled, onChange }: FormatSelectProps) {
  return (
    <fieldset className="format-switch es-segmented" disabled={disabled}>
      <legend className="visually-hidden">Workshop format</legend>
      {FORMATS.map((format) => (
        <label key={format} className="segment" htmlFor={`${id}-${format}`}>
          <input
            id={`${id}-${format}`}
            type="radio"
            name={id}
            value={format}
            checked={value === format}
            onChange={(event) => {
              if (event.target.checked && isFormat(event.target.value)) {
                onChange(event.target.value);
              }
            }}
          />
          <span>{FORMAT_LABELS[format]}</span>
        </label>
      ))}
    </fieldset>
  );
}
