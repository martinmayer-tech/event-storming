import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AppHeader } from "./AppHeader";
import type { ActionStatus, Profile } from "./auth";
import { TeamApiError, type PendingEmail, type Person, type SelfPatch, type TeamApi, type TeamRole } from "./teamApi";

export interface AccountPageProps {
  api: TeamApi;
  /** The user name from the sign-in. */
  username: string;
  /** The name and email from the ID token, shown when the team API doesn't know the person. */
  profile: Profile;
  /** Sends the browser to the sign-in service's new-password page, which returns here (ADR-0182). */
  changePassword: () => Promise<void>;
  /** The outcome of a password change that just returned, or null. */
  passwordStatus?: ActionStatus | null;
  /** The account controls for the header, such as the user menu. */
  account?: ReactNode;
}

const ROLE_LABELS: Record<TeamRole, string> = { owner: "Owner", admin: "Admin", member: "Member", guest: "Board guest" };

const SAVE_ERRORS: Record<string, string> = {
  "invalid-name": "Enter a name of 1 to 64 characters, without control characters.",
  "invalid-email": "Enter an email address such as name@example.com.",
  "person-exists": "Another person already uses that email address.",
  "rate-limited": "Too many changes at once. Wait a moment, then try again.",
  "team-unavailable": "Account changes are not available on this server.",
  "not-in-team": "Your account is no longer in the team.",
};

const PASSWORD_TEXT: Record<ActionStatus, string> = {
  success: "Your password changed.",
  cancelled: "You kept your current password.",
  error: "Your password did not change. Try again.",
};

const MAX_NAME_LENGTH = 64;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

type Load = { kind: "loading" } | { kind: "ready"; person: Person; pending: PendingEmail | null } | { kind: "no-team"; reason: string };

interface FieldErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
}

function nameError(value: string): string | undefined {
  const name = value.trim();
  if (name.length === 0) return "Enter a name.";
  if (Array.from(name).length > MAX_NAME_LENGTH) return `Use at most ${MAX_NAME_LENGTH} characters.`;
  return undefined;
}

function emailError(value: string): string | undefined {
  return EMAIL_PATTERN.test(value.trim()) ? undefined : "Enter an email address such as name@example.com.";
}

/** The waiting email change, worded for its state (ADR-0176, ADR-0182). */
function PendingNotice({ pending }: { pending: PendingEmail }) {
  const later = new Date(pending.appliesAt).getTime() > Date.now();
  return (
    <div className="account-pending" role="status">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 7l9 6 9-6" />
      </svg>
      <p>
        {pending.needsConfirm ? (
          <>
            You asked to change your email to <b>{pending.newEmail}</b>. Open the link we sent there to confirm it.
            {later && <> As an Owner, the change applies on {dateTimeText(pending.appliesAt)} at the earliest.</>}
          </>
        ) : (
          <>
            Your email changes to <b>{pending.newEmail}</b> on {dateTimeText(pending.appliesAt)}.
          </>
        )}{" "}
        Until then, you sign in with your current email.
      </p>
    </div>
  );
}

/** Your account: a person's name, user name, email, and team role, with a link to change the password (ADR-0182). */
export function AccountPage({ api, username, profile, changePassword, passwordStatus = null, account }: AccountPageProps) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState("");
  const [leaving, setLeaving] = useState(false);
  const [passwordFailure, setPasswordFailure] = useState(false);

  function show(person: Person) {
    setFirstName(person.firstName);
    setLastName(person.lastName);
    setEmail(person.email ?? "");
  }

  useEffect(() => {
    let live = true;
    api.me().then(
      (person) => {
        if (!live) return;
        show(person);
        setLoad({ kind: "ready", person, pending: person.pendingEmail ?? null });
      },
      (error: unknown) => {
        if (!live) return;
        // A person the team doesn't know still sees what the sign-in says about them.
        const known = error instanceof TeamApiError && (error.code === "not-in-team" || error.code === "team-unavailable");
        setLoad({
          kind: "no-team",
          reason: known
            ? "You aren't in a team, so these details come from your sign-in and you can't change them here."
            : "Your account details could not load. These come from your sign-in. Try again later to change them.",
        });
      },
    );
    return () => {
      live = false;
    };
  }, [api]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (load.kind !== "ready" || saving) return;
    setNotice("");
    setFailure("");
    const found: FieldErrors = {
      firstName: nameError(firstName),
      lastName: nameError(lastName),
      email: emailError(email),
    };
    const invalid = Object.fromEntries(Object.entries(found).filter(([, message]) => message)) as FieldErrors;
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) {
      const first = (["firstName", "lastName", "email"] as const).find((key) => invalid[key]);
      if (first) document.getElementById(`account-${first}`)?.focus();
      return;
    }
    const { person } = load;
    const patch: SelfPatch = {};
    if (firstName.trim() !== person.firstName) patch.firstName = firstName.trim();
    if (lastName.trim() !== person.lastName) patch.lastName = lastName.trim();
    if (email.trim().toLowerCase() !== (person.email ?? "")) patch.email = email.trim();
    if (Object.keys(patch).length === 0) {
      setNotice("Nothing changed.");
      return;
    }
    setSaving(true);
    try {
      const result = await api.updateMe(patch);
      show(result.person);
      setLoad({ kind: "ready", person: result.person, pending: result.pendingEmail });
      if (patch.email !== undefined && result.pendingEmail) {
        if (result.mailSent) {
          setNotice(`Saved. We sent a link to ${result.pendingEmail.newEmail}.`);
        } else {
          setNotice("Saved.");
          setFailure(`The email to ${result.pendingEmail.newEmail} did not go out. Save the address again later.`);
        }
      } else {
        setNotice("Saved.");
      }
    } catch (error) {
      const code = error instanceof TeamApiError ? error.code : undefined;
      if (code === "invalid-name") setErrors({ firstName: SAVE_ERRORS[code] });
      else if (code === "invalid-email" || code === "person-exists") setErrors({ email: SAVE_ERRORS[code] });
      else setFailure((code && SAVE_ERRORS[code]) ?? "The change did not save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  async function startPasswordChange() {
    setLeaving(true);
    setPasswordFailure(false);
    try {
      await changePassword();
    } catch {
      setPasswordFailure(true);
      setLeaving(false);
    }
  }

  const describedBy = (key: keyof FieldErrors) => (errors[key] ? `account-${key}-error` : undefined);

  return (
    <div className="app-shell">
      <AppHeader>{account}</AppHeader>
      <main className="app-main account-main">
        <h1>Your account</h1>

        <section className="account-card" aria-labelledby="account-profile">
          <h2 id="account-profile">Profile</h2>
          {load.kind === "loading" && <p role="status">Loading your account</p>}

          {load.kind === "no-team" && (
            <>
              <p className="es-help">{load.reason}</p>
              <dl className="account-facts">
                <div>
                  <dt>Name</dt>
                  <dd>{profile.name ?? "Not set"}</dd>
                </div>
                <div>
                  <dt>Username</dt>
                  <dd>{username}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{profile.email ?? "Not set"}</dd>
                </div>
              </dl>
            </>
          )}

          {load.kind === "ready" && (
            <form className="account-form" aria-labelledby="account-profile" noValidate onSubmit={(event) => void save(event)}>
              <div className="account-names">
                <div className="es-field">
                  <label htmlFor="account-firstName">First name</label>
                  <input
                    id="account-firstName"
                    className="es-input"
                    autoComplete="given-name"
                    value={firstName}
                    aria-invalid={errors.firstName ? true : undefined}
                    aria-describedby={describedBy("firstName")}
                    onChange={(event) => setFirstName(event.target.value)}
                  />
                  {errors.firstName && (
                    <p id="account-firstName-error" className="es-error">
                      {errors.firstName}
                    </p>
                  )}
                </div>
                <div className="es-field">
                  <label htmlFor="account-lastName">Last name</label>
                  <input
                    id="account-lastName"
                    className="es-input"
                    autoComplete="family-name"
                    value={lastName}
                    aria-invalid={errors.lastName ? true : undefined}
                    aria-describedby={describedBy("lastName")}
                    onChange={(event) => setLastName(event.target.value)}
                  />
                  {errors.lastName && (
                    <p id="account-lastName-error" className="es-error">
                      {errors.lastName}
                    </p>
                  )}
                </div>
              </div>
              <div className="es-field">
                <label htmlFor="account-email">Email</label>
                <input
                  id="account-email"
                  className="es-input"
                  type="email"
                  autoComplete="email"
                  value={email}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={describedBy("email") ?? "account-email-help"}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {errors.email ? (
                  <p id="account-email-error" className="es-error">
                    {errors.email}
                  </p>
                ) : (
                  <p id="account-email-help" className="es-help">
                    A new email changes only after you open the link we send to it.
                  </p>
                )}
              </div>
              {load.pending && <PendingNotice pending={load.pending} />}
              <dl className="account-facts">
                <div>
                  <dt>Username</dt>
                  <dd>{load.person.username}</dd>
                </div>
                <div>
                  <dt>Team role</dt>
                  <dd>{ROLE_LABELS[load.person.role]}</dd>
                </div>
              </dl>
              <div className="account-actions">
                <button type="submit" className="es-button es-button-primary" disabled={saving}>
                  {saving ? "Saving" : "Save changes"}
                </button>
                <p className="account-notice" aria-live="polite">
                  {notice}
                </p>
              </div>
              {failure && (
                <p className="account-failure" role="alert">
                  {failure}
                </p>
              )}
            </form>
          )}
        </section>

        <section className="account-card account-password" aria-labelledby="account-password">
          <div>
            <h2 id="account-password">Password</h2>
            <p className="es-help">You choose a new password on the sign-in page, then come back here.</p>
          </div>
          <button
            type="button"
            className="es-button es-button-secondary"
            disabled={leaving}
            onClick={() => void startPasswordChange()}
          >
            {leaving ? "Opening the sign-in page" : "Change password"}
          </button>
          {passwordStatus && (
            <p className="account-password-status" role="status">
              {PASSWORD_TEXT[passwordStatus]}
            </p>
          )}
          {passwordFailure && (
            <p className="account-failure" role="alert">
              The sign-in page could not open. Try again.
            </p>
          )}
        </section>

        <a className="account-back" href="/">
          Back to your canvases
        </a>
      </main>
    </div>
  );
}
