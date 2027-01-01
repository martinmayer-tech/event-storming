import { useEffect, useRef, useState, type FormEvent } from "react";
import { TeamApiError, type SetupApi, type SetupForm } from "./teamApi";
import "./setup-page.css";

/** The username policy of the realm (ADR-0234). The server and Keycloak check it too. */
const USERNAME_RULE = /^(?!service-account-)[a-z0-9][a-z0-9._-]{2,63}$/;
const RULE_TEXT = "Use 3 to 64 lower-case letters, digits, dots, underscores, or hyphens. Start with a letter or a digit.";
const TAKEN_TEXT = "Taken. Choose another name.";
/** How long the page waits after the last key before it asks the server. */
const CHECK_DELAY_MS = 300;

type NameStatus = "checking" | "available" | "taken" | "format" | "error";

const STATUS_TEXT: Record<NameStatus, string> = {
  checking: "Checking",
  available: "Available",
  taken: TAKEN_TEXT,
  format: RULE_TEXT,
  error: "The check did not answer. Keep typing to try again.",
};

export interface SetupPageProps {
  api: SetupApi;
  /** Opens the page that the invite link asked for. */
  onDone: () => void;
  /** Leads to Keycloak's sign-in, which sends the link to a changed address again (ADR-0235). */
  signInAgain: () => void;
}

/** The set-up page of an invited account, after the Keycloak password page (ADR-0233). */
export function SetupPage({ api, onDone, signInAgain }: SetupPageProps) {
  const [form, setForm] = useState<SetupForm | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [status, setStatus] = useState<NameStatus>("checking");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const asked = useRef(0);

  useEffect(() => {
    let live = true;
    api.getSetup().then(
      (loaded) => live && setForm(loaded),
      () => live && setLoadFailed(true),
    );
    return () => {
      live = false;
    };
  }, [api]);

  const username = form?.username;
  useEffect(() => {
    if (username === undefined) return;
    if (!USERNAME_RULE.test(username)) {
      setStatus("format");
      return;
    }
    setStatus("checking");
    const ask = ++asked.current;
    const timer = setTimeout(() => {
      api.checkUsername(username).then(
        (answer) => {
          if (ask !== asked.current) return;
          setStatus(answer.available ? "available" : answer.reason === "taken" ? "taken" : "format");
        },
        () => ask === asked.current && setStatus("error"),
      );
    }, CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [api, username]);

  if (loadFailed) {
    return (
      <main className="app-main setup-main">
        <h1>Finish setting up your account</h1>
        <p role="alert">The set-up form did not load. Reload the page to try again.</p>
      </main>
    );
  }

  if (sentTo !== null) {
    return (
      <main className="app-main setup-main">
        <h1>Check your inbox</h1>
        <p>We sent a link to {sentTo}. Follow it to confirm the address.</p>
        <p>You can&apos;t sign in until you follow the link.</p>
        <button type="button" className="es-button" onClick={signInAgain}>
          Sign in to get a new link
        </button>
      </main>
    );
  }

  if (!form) {
    return (
      <main className="app-main setup-main">
        <p role="status">Loading your account</p>
      </main>
    );
  }

  const set = (key: keyof SetupForm) => (value: string) => setForm((current) => (current ? { ...current, [key]: value } : current));
  const filled = form.email.trim() !== "" && form.firstName.trim() !== "" && form.lastName.trim() !== "";
  const ready = status === "available" && filled && !saving;
  const good = status === "available";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!form || !ready) return;
    setSaving(true);
    setFailure(null);
    setEmailError(null);
    const sent = { ...form, email: form.email.trim().toLowerCase(), firstName: form.firstName.trim(), lastName: form.lastName.trim() };
    try {
      const result = await api.finishSetup(sent);
      if (result.emailChanged) setSentTo(sent.email);
      else onDone();
    } catch (error) {
      const code = error instanceof TeamApiError ? error.code : undefined;
      if (code === "username-taken") setStatus("taken");
      else if (code === "invalid-username") setStatus("format");
      else if (code === "email-unavailable") setEmailError("This address is not available.");
      else if (code === "invalid-email") setEmailError("Enter an email address.");
      else if (code === "invalid-name") setFailure("Enter a first and a last name of at most 64 characters.");
      else setFailure("The set-up did not save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="app-main setup-main">
      <h1>Finish setting up your account</h1>
      <p className="es-help">You sign in with your email. Your username shows on the Team page.</p>
      <form className="setup-form" noValidate onSubmit={(event) => void submit(event)}>
        <div className="es-field">
          <label htmlFor="setup-email">Email</label>
          <input
            id="setup-email"
            className="es-input"
            type="email"
            autoComplete="email"
            value={form.email}
            aria-invalid={emailError ? true : undefined}
            aria-describedby="setup-email-help"
            onChange={(event) => set("email")(event.target.value)}
          />
          <p id="setup-email-help" className={emailError ? "es-error" : "es-help"}>
            {emailError ?? "If you change it, we send a link to the new address before you can sign in."}
          </p>
        </div>
        <div className="es-field">
          <label htmlFor="setup-username">Username</label>
          <div className="setup-username">
            <input
              id="setup-username"
              className="es-input"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={form.username}
              aria-invalid={good || status === "checking" ? undefined : true}
              aria-describedby="setup-username-status"
              onChange={(event) => set("username")(event.target.value)}
            />
            <span
              data-testid="username-mark"
              className={`setup-mark ${good ? "setup-mark-good" : status === "checking" ? "setup-mark-wait" : "setup-mark-bad"}`}
              aria-hidden="true"
            >
              {good ? "✓" : status === "checking" ? "…" : "✗"}
            </span>
          </div>
          <p id="setup-username-status" className={good ? "es-help" : "setup-status"} aria-live="polite">
            {STATUS_TEXT[status]}
          </p>
        </div>
        <div className="setup-names">
          <div className="es-field">
            <label htmlFor="setup-firstName">First name</label>
            <input
              id="setup-firstName"
              className="es-input"
              autoComplete="given-name"
              value={form.firstName}
              onChange={(event) => set("firstName")(event.target.value)}
            />
          </div>
          <div className="es-field">
            <label htmlFor="setup-lastName">Last name</label>
            <input
              id="setup-lastName"
              className="es-input"
              autoComplete="family-name"
              value={form.lastName}
              onChange={(event) => set("lastName")(event.target.value)}
            />
          </div>
        </div>
        {failure && <p role="alert">{failure}</p>}
        <button type="submit" className="es-button es-button-primary" disabled={!ready}>
          Finish set-up
        </button>
      </form>
    </main>
  );
}
