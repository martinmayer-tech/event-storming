import { Icon } from "./Icon";
import {
  CAUTION_TEXT,
  EXPIRY_CHOICES,
  expiryWarning,
  isExpiryChoice,
  WARNING_TEXT,
  type ExpiryChoiceId,
} from "./tokenExpiry";

/**
 * The Ends after choice of a new agent token, with its warning under it (ADR-0197). The Share panel
 * and the Agent tokens page both use it. A 6 or 12 month choice shows a warning that screen readers
 * announce, and it stays in view while that choice holds.
 */
export function ExpiryField({ id, value, onChange }: { id: string; value: ExpiryChoiceId; onChange: (value: ExpiryChoiceId) => void }) {
  const warning = expiryWarning(value);
  const noteId = `${id}-note`;
  return (
    <div className="es-field">
      <label htmlFor={id}>Ends after</label>
      <select
        id={id}
        className="es-select"
        value={value}
        aria-describedby={warning === "none" ? undefined : noteId}
        onChange={(event) => {
          if (isExpiryChoice(event.target.value)) onChange(event.target.value);
        }}
      >
        {EXPIRY_CHOICES.map((choice) => (
          <option key={choice.id} value={choice.id}>
            {choice.label}
          </option>
        ))}
      </select>
      {warning === "caution" && (
        <p id={noteId} className="es-help">
          {CAUTION_TEXT}
        </p>
      )}
      {warning === "warning" && (
        <p id={noteId} role="alert" className="es-warning-note">
          <Icon name="warning" size={16} />
          <span>{WARNING_TEXT}</span>
        </p>
      )}
    </div>
  );
}
