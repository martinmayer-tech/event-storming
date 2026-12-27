import { useEffect, useRef, useState } from "react";
import { AppHeader } from "./AppHeader";
import { TeamApiError, type ConfirmOutcome } from "./teamApi";

export interface ConfirmEmailPageProps {
  /** The token from the link in the email to the new address, or null when the link has none. */
  token: string | null;
  confirm: (token: string) => Promise<ConfirmOutcome>;
}

type State = { kind: "working" } | ConfirmOutcome | { kind: "taken" } | { kind: "failed" };

/** A date and time in British style, such as "30 December 2026, 10:00". */
function dateTimeText(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function message(state: State): string {
  if ("kind" in state) {
    if (state.kind === "working") return "Confirming your new email address.";
    if (state.kind === "taken") return "Another person now uses that address, so your email stays the same.";
    return "Something went wrong. Try the link again later.";
  }
  if (state.status === "applied") return `Your email address is now ${state.email}.`;
  if (state.status === "confirmed") {
    return `Your new address is confirmed. As an Owner, your email changes on ${dateTimeText(state.appliesAt)}.`;
  }
  return "This link has expired or was already used.";
}

/** The page behind the link to a new email address. It works signed out, and posts the token once (ADR-0182). */
export function ConfirmEmailPage({ token, confirm }: ConfirmEmailPageProps) {
  const [state, setState] = useState<State>(token ? { kind: "working" } : { status: "gone" });
  // A used token answers 404, so a second post would turn a confirmation into "already used".
  // The ref keeps one request when React runs the effect twice.
  const request = useRef<Promise<ConfirmOutcome> | null>(null);

  useEffect(() => {
    if (!token) return;
    let live = true;
    request.current ??= confirm(token);
    request.current.then(
      (outcome) => {
        if (live) setState(outcome);
      },
      (error: unknown) => {
        if (!live) return;
        setState(error instanceof TeamApiError && error.code === "person-exists" ? { kind: "taken" } : { kind: "failed" });
      },
    );
    return () => {
      live = false;
    };
  }, [token, confirm]);

  const working = "kind" in state && state.kind === "working";
  // The page works signed out, so its header carries no account controls (ADR-0179).
  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main">
        <div className="block-card">
          <h1>Confirm your email</h1>
          <p role={working ? "status" : "alert"}>{message(state)}</p>
          {!working && <a href="/account">Go to your account</a>}
        </div>
      </main>
    </div>
  );
}
