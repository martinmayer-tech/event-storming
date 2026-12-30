import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ExpiryField } from "./ExpiryField";
import { DEFAULT_EXPIRY, type ExpiryChoiceId } from "./tokenExpiry";

/**
 * The status, the expiry date, and the renewal form of an agent token (ADR-0211). The Share panel
 * and the Agent tokens page both use this module, so board tokens and team tokens follow one set of rules.
 */

/** What the server says about a listed token. An older server sends no status. */
export type ServerTokenStatus = "active" | "expired";

/** What a person sees: a token that works, one that ends within EXPIRING_SOON_HOURS, or one that ended. */
export type TokenStatus = "active" | "expiring" | "expired";

/** A token counts as expiring soon for its last 48 hours. */
export const EXPIRING_SOON_HOURS = 48;

const HOUR_MS = 60 * 60 * 1000;

export const STATUS_LABELS: Record<TokenStatus, string> = {
  active: "Active",
  expiring: "Expiring soon",
  expired: "Expired",
};

const STATUS_BADGES: Record<TokenStatus, string> = {
  active: "es-badge-neutral",
  expiring: "es-badge-warning",
  expired: "es-badge-outline",
};

/** The status of a token. The server's word on expiry wins over the page clock. */
export function tokenStatus(
  token: { expiresAt: string; status?: ServerTokenStatus },
  now: Date = new Date(),
): TokenStatus {
  const left = Date.parse(token.expiresAt) - now.getTime();
  if (token.status === "expired" || left <= 0) return "expired";
  return left <= EXPIRING_SOON_HOURS * HOUR_MS ? "expiring" : "active";
}

/** A date in British style, such as "28 March 2027". */
export function dateText(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/** The expiry line of a token: "Ends 28 March 2027", or "Expired 28 March 2027" once it ended. */
export function expiryLine(token: { expiresAt: string; status?: ServerTokenStatus }, now: Date = new Date()): string {
  const verb = tokenStatus(token, now) === "expired" ? "Expired" : "Ends";
  return `${verb} ${dateText(token.expiresAt)}`;
}

/** A small badge with the status name, so the text tells the state as well as the colour. */
export function TokenStatusBadge({ status }: { status: TokenStatus }) {
  return <span className={`es-badge ${STATUS_BADGES[status]} token-status`}>{STATUS_LABELS[status]}</span>;
}

/** Rotate replaces the secret of a token that works. Regenerate brings back one that ended. */
export type RenewalMode = "rotate" | "regenerate";

const RENEWAL_TEXT: Record<RenewalMode, string> = {
  rotate:
    "Rotate issues a new secret with the same name, permission, and boards. The current secret stops at once, so update the agent's settings.",
  regenerate:
    "Regenerate issues a new secret with the same name, permission, and boards. Copy it into the agent's settings.",
};

export const RENEWAL_VERBS: Record<RenewalMode, string> = { rotate: "Rotate", regenerate: "Regenerate" };

/**
 * Asks for the new lifetime of a token before a rotate or a regenerate. The form takes focus when it
 * opens, Escape cancels it, and focus goes back to the button that opened it.
 */
export function RenewalForm(props: {
  id: string;
  name: string;
  mode: RenewalMode;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (expiresIn: ExpiryChoiceId) => void;
}) {
  const [expiresIn, setExpiresIn] = useState<ExpiryChoiceId>(DEFAULT_EXPIRY);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    heading.current?.focus();
    return () => {
      if (opener?.isConnected && opener !== document.body) opener.focus();
    };
  }, []);
  const verb = RENEWAL_VERBS[props.mode];
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    props.onConfirm(expiresIn);
  }
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>): void {
    if (event.key !== "Escape") return;
    // Escape closes the form, not the dialog or page around it.
    event.preventDefault();
    event.stopPropagation();
    props.onCancel();
  }
  return (
    <form
      className="token-renewal"
      aria-labelledby={`${props.id}-title`}
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <h3 id={`${props.id}-title`} ref={heading} tabIndex={-1} className="share-heading">
        {verb} {props.name}
      </h3>
      <p className="es-help">{RENEWAL_TEXT[props.mode]}</p>
      <ExpiryField id={`${props.id}-expiry`} value={expiresIn} onChange={setExpiresIn} />
      <div className="share-actions">
        <button type="button" className="es-button es-button-secondary es-button-small" onClick={props.onCancel}>
          Cancel
        </button>
        <button type="submit" className="es-button es-button-primary es-button-small" disabled={props.busy}>
          {verb} token
        </button>
      </div>
    </form>
  );
}
