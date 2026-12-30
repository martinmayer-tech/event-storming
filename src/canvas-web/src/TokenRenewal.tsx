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

/** The most code points the server accepts in an agent token name (ADR-0079, ADR-0215). */
export const MAX_TOKEN_NAME_LENGTH = 64;

/** The rule a new name breaks, as a sentence, or null for a name the page may send. The server checks the rest. */
export function tokenNameProblem(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return "Enter a name for the agent token.";
  if (Array.from(trimmed).length > MAX_TOKEN_NAME_LENGTH) {
    return `Use at most ${MAX_TOKEN_NAME_LENGTH} characters for the agent token name.`;
  }
  if (trimmed.includes("@")) return "Leave out the @ sign, so the name can't read as an email address.";
  return null;
}

/**
 * Asks for the new name of a token (ADR-0215). The name field takes focus with the current name
 * selected, Escape cancels, and focus goes back to the button that opened it. A rename keeps the secret.
 */
export function RenameForm(props: {
  id: string;
  name: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (name: string) => void;
}) {
  const [name, setName] = useState(props.name);
  const [problem, setProblem] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    field.current?.focus();
    field.current?.select();
    return () => {
      if (opener?.isConnected && opener !== document.body) opener.focus();
    };
  }, []);
  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const found = tokenNameProblem(name);
    setProblem(found);
    if (found === null) props.onConfirm(name.trim());
  }
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>): void {
    if (event.key !== "Escape") return;
    // Escape closes the form, not the dialog or page around it.
    event.preventDefault();
    event.stopPropagation();
    props.onCancel();
  }
  const help = `${props.id}-help`;
  const error = `${props.id}-error`;
  return (
    <form className="token-renewal" aria-labelledby={`${props.id}-title`} onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
      <h3 id={`${props.id}-title`} className="share-heading token-rename-title">
        Rename {props.name}
      </h3>
      <div className="es-field">
        <label htmlFor={`${props.id}-name`}>New agent token name</label>
        <input
          ref={field}
          id={`${props.id}-name`}
          className="es-input"
          type="text"
          required
          value={name}
          aria-invalid={problem !== null}
          aria-describedby={problem === null ? help : `${help} ${error}`}
          onChange={(event) => setName(event.target.value)}
        />
        <p id={help} className="es-help">
          Stickies, presence, and new chat messages show the new name. The secret stays the same.
        </p>
        {problem !== null && (
          <p id={error} role="alert" className="es-help token-rename-error">
            {problem}
          </p>
        )}
      </div>
      <div className="share-actions">
        <button type="button" className="es-button es-button-secondary es-button-small" onClick={props.onCancel}>
          Cancel
        </button>
        <button type="submit" className="es-button es-button-primary es-button-small" disabled={props.busy}>
          Rename token
        </button>
      </div>
    </form>
  );
}
