import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AppHeader } from "./AppHeader";
import { IconButton } from "./IconButton";
import {
  mayGrant,
  mayEdit,
  mayInherit,
  mayManage,
  personState,
  REASONS_MAX,
  REASONS_MIN,
  TeamApiError,
  type Person,
  type PersonPatch,
  type SupportRequestInput,
  type SupportRequestKind,
  type TeamApi,
  type TeamRole,
} from "./teamApi";

export interface TeamPageProps {
  api: TeamApi;
  /** The account controls for the app header, such as the user menu. */
  account?: ReactNode;
}

const ROLE_LABELS: Record<TeamRole, string> = { owner: "Owner", admin: "Admin", member: "Member", guest: "Board guest" };
const ROLES: TeamRole[] = ["owner", "admin", "member", "guest"];
const STATE_LABELS = { active: "Active", waiting: "Waiting for set-up", removed: "Removed" } as const;

/** Plain text for the refusals of the team API (ADR-0169). Other refusals keep the generic text. */
const TEAM_ERRORS: Record<string, string> = {
  "person-exists": "That user name or email is in use.",
  self: "You can't remove yourself.",
  "not-allowed": "Your team role doesn't allow that change.",
  "not-in-team": "Only Owners and Admins manage the team.",
  "invalid-username": "Use lower-case letters, digits, dots, hyphens, or underscores for the user name.",
  "invalid-email": "Enter a valid email.",
  "invalid-name": "Enter a name of 1 to 64 characters.",
  "invalid-inheritor": "Choose a confirmed Owner or Admin other than the person you remove.",
  "inheritor-needed": "That person owns boards, so choose who takes them over.",
  "already-removed": "That person is removed already.",
  "team-unavailable": "The team features are off on this server.",
  "directory-error": "The account service gave an answer the server can't use. Try again.",
  "not-an-owner": "That person is no longer an Owner. Reload the page to see their role.",
  "request-pending": "A request about that person already waits for support.",
  "invalid-reasons": `Give reasons of ${REASONS_MIN} to ${REASONS_MAX} characters.`,
  "invalid-role": "Choose Admin or Member as the new role.",
  "invalid-body": "The server could not read the request. Try again.",
  "request-not-found": "That request no longer exists.",
  "request-decided": "Support has answered that request already.",
};

/** Plain text for the refusals of a support request, where the shared text would mislead (0000160). */
const SUPPORT_ERRORS: Record<string, string> = {
  self: "You can't ask support about yourself.",
  "not-allowed": "Only an Owner can ask support about another Owner.",
};

/** Plain text for the refusals of a withdrawal. Only the Owner who asked may withdraw (0000160). */
const WITHDRAW_ERRORS: Record<string, string> = {
  "not-allowed": "Only the Owner who asked can withdraw the request.",
};

function errorText(error: unknown, overrides: Record<string, string> = {}): string {
  if (!(error instanceof TeamApiError)) return "The server could not be reached.";
  return (error.code && (overrides[error.code] ?? TEAM_ERRORS[error.code])) ?? error.message;
}

/** A date in British style, such as "29 December 2026" (0000161). */
function dateText(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function fullName(person: Person): string {
  return `${person.firstName} ${person.lastName} (${person.username})`;
}


function boardsText(count: number): string {
  return `${count} ${count === 1 ? "board" : "boards"}`;
}

/** The elements that Tab reaches in a dialog. An unchecked radio is left out, as the browser skips it. */
const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="radio"]), input[type="radio"]:checked:not([disabled]), select:not([disabled]), textarea:not([disabled])';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * A modal dialog over a scrim (ADR-0179). Its first field takes focus, Tab stays inside it, and
 * Escape closes it. Focus goes back to the button that opened it, or to the page title.
 */
function Dialog({ title, onClose, children }: DialogProps) {
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    box.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
    return () => {
      if (opener?.isConnected && opener !== document.body) opener.focus();
      else document.getElementById("team-title")?.focus();
    };
  }, []);
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== "Tab" || !box.current) return;
    const items = Array.from(box.current.querySelectorAll<HTMLElement>(TABBABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
  return (
    <>
      <div className="es-scrim" aria-hidden="true" />
      <div
        ref={box}
        className="es-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        onKeyDown={handleKeyDown}
      >
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </>
  );
}

function DialogActions(props: { submit: ReactNode; onClose: () => void }) {
  return (
    <div className="es-dialog-actions">
      <button type="button" className="es-button es-button-secondary" onClick={props.onClose}>
        Cancel
      </button>
      {props.submit}
    </div>
  );
}

function Field(props: { id: string; label: string; children: ReactNode; help?: ReactNode }) {
  return (
    <div className="es-field">
      <label htmlFor={props.id}>{props.label}</label>
      {props.children}
      {props.help}
    </div>
  );
}

function RoleSelect(props: { id: string; actor: TeamRole; value: TeamRole; onChange: (role: TeamRole) => void }) {
  return (
    <select
      id={props.id}
      className="es-select"
      value={props.value}
      onChange={(event) => props.onChange(event.target.value as TeamRole)}
    >
      {ROLES.filter((role) => mayGrant(props.actor, role)).map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </select>
  );
}

/** The inheritor choice of a removal, as one radio card per confirmed Owner or Admin (0000159). */
function HeirChoice(props: {
  name: string;
  target: Person;
  heirs: Person[];
  value: string;
  onChange: (id: string) => void;
}) {
  const boards = props.target.boards ?? 0;
  return (
    <fieldset className="es-choices">
      <legend>
        Who takes over {props.target.username}’s {boardsText(boards)}?
      </legend>
      {props.heirs.map((heir) => (
        <label key={heir.id} className="es-choice">
          <input
            type="radio"
            name={props.name}
            value={heir.id}
            checked={props.value === heir.id}
            onChange={() => props.onChange(heir.id)}
          />
          <span>
            <b>{fullName(heir)}</b> · {ROLE_LABELS[heir.role]}
          </span>
        </label>
      ))}
      <p className="es-help">Only a confirmed Owner or Admin can take over boards.</p>
    </fieldset>
  );
}

const NO_HEIR =
  "Only a confirmed Owner or Admin can take over their boards, and the team has none to choose. Add or confirm one first.";

function EditDialog(props: {
  actor: Person;
  target: Person;
  onSave: (patch: PersonPatch) => Promise<void>;
  onClose: () => void;
}) {
  const { actor, target } = props;
  const [firstName, setFirstName] = useState(target.firstName);
  const [lastName, setLastName] = useState(target.lastName);
  const [email, setEmail] = useState(target.email ?? "");
  const [role, setRole] = useState<TeamRole>(target.role);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    // Only changed fields go out, so an email stays verified unless it changed.
    const patch: PersonPatch = {};
    if (firstName.trim() !== target.firstName) patch.firstName = firstName.trim();
    if (lastName.trim() !== target.lastName) patch.lastName = lastName.trim();
    if (email.trim().toLowerCase() !== (target.email ?? "")) patch.email = email.trim().toLowerCase();
    if (role !== target.role) patch.role = role;
    if (Object.keys(patch).length === 0) {
      props.onClose();
      return;
    }
    props.onSave(patch).catch((caught: unknown) => setError(errorText(caught)));
  }

  // An Owner may give any role to someone else. Nobody changes their own role (0000159).
  // An Owner edits another Owner's name and email, but never their role (0000161).
  // An Admin changes the role of a board guest too (ADR-0231).
  const roleChoice =
    mayManage(actor.role, target.role) && (mayGrant(actor.role, "owner") || target.role === "guest") && target.id !== actor.id;
  return (
    <Dialog title={`Edit ${target.username}`} onClose={props.onClose}>
      <form className="team-form" onSubmit={handleSubmit}>
        <div className="team-grid-2">
          <Field id="team-edit-first" label="First name">
            <input id="team-edit-first" className="es-input" required value={firstName} onChange={(event) => setFirstName(event.target.value)} />
          </Field>
          <Field id="team-edit-last" label="Last name">
            <input id="team-edit-last" className="es-input" required value={lastName} onChange={(event) => setLastName(event.target.value)} />
          </Field>
        </div>
        <Field id="team-edit-email" label="Email">
          <input
            id="team-edit-email"
            className="es-input"
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        {roleChoice && (
          <Field id="team-edit-role" label="Team role">
            <RoleSelect id="team-edit-role" actor={actor.role} value={role} onChange={setRole} />
          </Field>
        )}
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        <DialogActions
          onClose={props.onClose}
          submit={
            <button type="submit" className="es-button es-button-primary">
              Save
            </button>
          }
        />
      </form>
    </Dialog>
  );
}

function RemoveDialog(props: {
  target: Person;
  heirs: Person[];
  onRemove: (inheritor: Person | null) => Promise<void>;
  onClose: () => void;
}) {
  const [heirId, setHeirId] = useState(props.heirs[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const { target } = props;
  const boards = target.boards ?? 0;
  // Only a person who owns boards needs an inheritor (0000159).
  const needsHeir = boards > 0;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const heir = props.heirs.find((candidate) => candidate.id === heirId) ?? null;
    if (needsHeir && !heir) return;
    props.onRemove(needsHeir ? heir : null).catch((caught: unknown) => setError(errorText(caught)));
  }

  const blocked = needsHeir && props.heirs.length === 0;
  return (
    <Dialog title={`Remove ${target.username}`} onClose={props.onClose}>
      <form className="team-form" onSubmit={handleSubmit}>
        <p>
          {target.username} loses access at once. Removal deletes their account, and you can’t undo it. To bring them
          back, invite them again.
        </p>
        {!needsHeir && <p>{target.username} owns no boards.</p>}
        {needsHeir && props.heirs.length > 0 && (
          <HeirChoice name="team-remove-heir" target={target} heirs={props.heirs} value={heirId} onChange={setHeirId} />
        )}
        {blocked && (
          <p role="alert" className="es-error">
            {NO_HEIR}
          </p>
        )}
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        <DialogActions
          onClose={props.onClose}
          submit={
            !blocked && (
              <button type="submit" className="es-button es-button-danger">
                Remove {target.username}
              </button>
            )
          }
        />
      </form>
    </Dialog>
  );
}

/** Asks customer support to remove another Owner or change their role (0000160). */
function SupportDialog(props: {
  target: Person;
  heirs: Person[];
  onSend: (input: SupportRequestInput) => Promise<void>;
  onClose: () => void;
}) {
  const { target } = props;
  const [kind, setKind] = useState<SupportRequestKind>("remove-owner");
  const [reasons, setReasons] = useState("");
  const [role, setRole] = useState<"admin" | "member">("admin");
  const [heirId, setHeirId] = useState(props.heirs[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const boards = target.boards ?? 0;
  // As with a removal, only an Owner who owns boards needs an inheritor (0000159).
  const needsHeir = kind === "remove-owner" && boards > 0;
  const length = reasons.trim().length;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (length < REASONS_MIN || length > REASONS_MAX) {
      setError(TEAM_ERRORS["invalid-reasons"] ?? null);
      return;
    }
    const input: SupportRequestInput = { kind, reasons: reasons.trim() };
    if (kind === "change-owner-role") input.role = role;
    if (needsHeir) {
      const heir = props.heirs.find((candidate) => candidate.id === heirId);
      if (!heir) return;
      input.inheritor = heir.id;
    }
    props.onSend(input).catch((caught: unknown) => setError(errorText(caught, SUPPORT_ERRORS)));
  }

  const blocked = needsHeir && props.heirs.length === 0;
  return (
    <Dialog title={`Ask support about ${target.username}`} onClose={props.onClose}>
      <form className="team-form" onSubmit={handleSubmit}>
        <p>
          {target.username} is an Owner, so only customer support can remove them or change their role. Support reads
          your reasons and replies by email.
        </p>
        <fieldset className="es-choices">
          <legend>Request</legend>
          <label className="es-choice">
            <input
              type="radio"
              name="team-support-kind"
              value="remove-owner"
              checked={kind === "remove-owner"}
              onChange={() => setKind("remove-owner")}
            />
            Remove {target.username} from the team
          </label>
          <label className="es-choice">
            <input
              type="radio"
              name="team-support-kind"
              value="change-owner-role"
              checked={kind === "change-owner-role"}
              onChange={() => setKind("change-owner-role")}
            />
            Make {target.username} an Admin or a Member
          </label>
        </fieldset>
        {kind === "change-owner-role" && (
          <Field id="team-support-role" label="New team role">
            <select
              id="team-support-role"
              className="es-select"
              value={role}
              onChange={(event) => setRole(event.target.value as "admin" | "member")}
            >
              <option value="admin">{ROLE_LABELS.admin}</option>
              <option value="member">{ROLE_LABELS.member}</option>
            </select>
          </Field>
        )}
        {needsHeir && props.heirs.length > 0 && (
          <HeirChoice name="team-support-heir" target={target} heirs={props.heirs} value={heirId} onChange={setHeirId} />
        )}
        {blocked && (
          <p role="alert" className="es-error">
            {NO_HEIR}
          </p>
        )}
        <Field
          id="team-support-reasons"
          label="Reasons"
          help={
            <p id="team-support-reasons-hint" className="es-help">
              Write {REASONS_MIN} to {REASONS_MAX} characters. You have written {length}.
            </p>
          }
        >
          <textarea
            id="team-support-reasons"
            className="es-textarea"
            aria-describedby="team-support-reasons-hint"
            rows={4}
            value={reasons}
            onChange={(event) => setReasons(event.target.value)}
          />
        </Field>
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        <DialogActions
          onClose={props.onClose}
          submit={
            !blocked && (
              <button type="submit" className="es-button es-button-primary">
                Send to support
              </button>
            )
          }
        />
      </form>
    </Dialog>
  );
}

const ROLE_HELP: Record<TeamRole, string> = {
  owner: "Admins manage Members. Owners manage everyone but other Owners.",
  admin: "Only an Owner can add an Admin or an Owner.",
  member: "",
  guest: "",
};

function AddDialog(props: {
  actor: TeamRole;
  onAdd: (input: Parameters<TeamApi["create"]>[0]) => Promise<void>;
  onClose: () => void;
}) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [role, setRole] = useState<TeamRole>("member");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const input = {
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      role,
    };
    // On success the dialog closes. A refusal shows here and keeps what the person typed.
    props.onAdd(input).catch((caught: unknown) => setError(errorText(caught)));
  }

  return (
    <Dialog title="Add a person" onClose={props.onClose}>
      <form className="team-form" aria-label="Add a person" onSubmit={handleSubmit}>
        <div className="team-grid-2">
          <Field id="team-add-first" label="First name">
            <input id="team-add-first" className="es-input" required value={firstName} onChange={(event) => setFirstName(event.target.value)} />
          </Field>
          <Field id="team-add-last" label="Last name">
            <input id="team-add-last" className="es-input" required value={lastName} onChange={(event) => setLastName(event.target.value)} />
          </Field>
        </div>
        <Field id="team-add-username" label="User name">
          <input
            id="team-add-username"
            className="es-input"
            required
            maxLength={64}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </Field>
        <Field id="team-add-email" label="Email">
          <input
            id="team-add-email"
            className="es-input"
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field
          id="team-add-role"
          label="Team role"
          help={
            <p id="team-add-role-help" className="es-help">
              {ROLE_HELP[props.actor]}
            </p>
          }
        >
          <RoleSelect id="team-add-role" actor={props.actor} value={role} onChange={setRole} />
        </Field>
        <p className="es-help">We email them an invitation to set a password.</p>
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        <DialogActions
          onClose={props.onClose}
          submit={
            <button type="submit" className="es-button es-button-primary">
              Add and send the email
            </button>
          }
        />
      </form>
    </Dialog>
  );
}

const ROLE_BADGES: Record<TeamRole, string> = {
  owner: "es-badge es-badge-strong",
  admin: "es-badge es-badge-accent",
  member: "es-badge es-badge-outline",
  guest: "es-badge es-badge-outline",
};

const INTRO: Record<TeamRole, string> = {
  owner: "You’re an Owner. You manage Admins and Members, and add Owners.",
  admin: "You’re an Admin. You add, edit, and remove Members.",
  member: "Only Owners and Admins manage the team.",
  guest: "You’re a board guest. You open the boards that people share with you.",
};

/** The reason a row offers no action, so a person sees why rather than an empty cell (ADR-0179). */
function reasonText(actor: TeamRole, target: Person): string | null {
  if (!target.enabled || mayEdit(actor, target.role)) return null;
  return `Only an Owner can change ${target.role === "owner" ? "an Owner" : "an Admin"}.`;
}

const SMALL = "es-button es-button-small";

type Open =
  | { kind: "add" }
  | { kind: "edit"; person: Person }
  | { kind: "remove"; person: Person }
  | { kind: "support"; person: Person }
  | null;

/** The admin centre: Owners and Admins manage the people of the team (ADR-0171). */
export function TeamPage({ api, account }: TeamPageProps) {
  const [me, setMe] = useState<Person | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [open, setOpen] = useState<Open>(null);
  // One change runs at a time, so a double click sends one request (ADR-0071).
  const running = useRef(false);

  async function refresh(): Promise<void> {
    setPeople(await api.list());
  }

  useEffect(() => {
    let live = true;
    api
      .me()
      .then(async (caller) => {
        if (!live) return;
        setMe(caller);
        if (caller.role === "member" || caller.role === "guest") return;
        const list = await api.list();
        if (live) setPeople(list);
      })
      .catch((caught: unknown) => {
        if (live) setError(errorText(caught));
      });
    return () => {
      live = false;
    };
  }, [api]);

  /** Runs one change. A refusal reaches the caller, so a dialog can show it and stay open. */
  async function change(action: () => Promise<string>): Promise<void> {
    if (running.current) return;
    running.current = true;
    setError(null);
    setNotice("");
    try {
      setNotice(await action());
      setOpen(null);
      await refresh();
    } catch (caught) {
      // A refusal can come from a stale list, so the list reloads before the refusal shows (ADR-0089).
      await refresh().catch(() => undefined);
      throw caught;
    } finally {
      running.current = false;
    }
  }

  /** A change from a row shows its refusal at the top of the page. */
  function changeFromPage(action: () => Promise<string>): Promise<void> {
    return change(action).catch((caught: unknown) => {
      setError(errorText(caught));
      throw caught;
    });
  }

  const close = () => setOpen(null);
  const heirsFor = (target: Person) => (people ?? []).filter((p) => mayInherit(p, target));
  const manager = me !== null && (me.role === "owner" || me.role === "admin");

  return (
    <div className="app-shell">
      {/* While a dialog is open, the page behind it takes no focus and no clicks. */}
      <div inert={open !== null}>
        <AppHeader>{account}</AppHeader>
        <main className="app-main team-page">
          <div className="team-top">
            <div>
              <h1 id="team-title" tabIndex={-1}>
                Team
              </h1>
              {me && <p className="app-intro">{INTRO[me.role]}</p>}
              {manager && (
                <p className="app-intro">
                  <a href="/new">Open a new canvas</a>
                </p>
              )}
              {/* Owners and Admins manage the agent tokens of the team (ADR-0194). */}
              {manager && (
                <p className="app-intro">
                  <a href="/team/agent-tokens">Agent tokens</a>
                </p>
              )}
            </div>
            {manager && people && (
              <button type="button" className="es-button es-button-primary" onClick={() => setOpen({ kind: "add" })}>
                Add a person
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="team-message">
              {error}
            </p>
          )}
          <p className="team-notice" aria-live="polite">
            {notice}
          </p>
          {!me && !error && <p role="status">Loading people</p>}
          {manager && !people && !error && <p role="status">Loading people</p>}
          {manager && people && (
            <>
              <div className="team-table-frame">
                <table aria-label="People" className="team-table">
                  <thead>
                    <tr>
                      <th scope="col">Person</th>
                      <th scope="col">Team role</th>
                      <th scope="col">State</th>
                      <th scope="col">Boards</th>
                      <th scope="col" className="team-actions-head">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>{people.map((p) => personRow(me, p))}</tbody>
                </table>
              </div>
              <p className="team-footnote">
                A team role gives no access to other people’s boards. Board access comes only from <b>Share</b>.
              </p>
            </>
          )}
        </main>
      </div>
      {me && open?.kind === "add" && (
        <AddDialog
          actor={me.role}
          onClose={close}
          onAdd={(input) =>
            change(async () => {
              const { mailSent } = await api.create(input);
              return mailSent
                ? `Added ${input.username}. They'll get an email inviting them to set a password.`
                : `Added ${input.username}, but the invitation did not send. Check the mail settings, then resend it.`;
            })
          }
        />
      )}
      {me && open?.kind === "edit" && (
        <EditDialog
          actor={me}
          target={open.person}
          onClose={close}
          onSave={(patch) =>
            change(async () => {
              const { mailSent, pendingEmail } = await api.update(open.person.id, patch);
              if (pendingEmail?.needsConfirm) {
                // A person's own new address waits until they open the link sent to it (ADR-0182).
                return mailSent
                  ? `We sent a link to ${pendingEmail.newEmail}. Your email changes once you open it.`
                  : `The email to ${pendingEmail.newEmail} did not go out. Your email stays the same. Try again later.`;
              }
              if (pendingEmail) {
                // A 202: the old address gets a block link, and the change waits (0000161).
                const waits = `The email changes to ${pendingEmail.newEmail} on ${dateText(pendingEmail.appliesAt)} unless someone blocks it.`;
                const oldEmail = open.person.email ?? open.person.username;
                return mailSent
                  ? `We sent a message to ${oldEmail}. ${waits}`
                  : `The message to ${oldEmail} did not go out. ${waits}`;
              }
              return mailSent
                ? `Saved ${open.person.username}. They'll get an email to confirm the new address.`
                : `Saved ${open.person.username}.`;
            })
          }
        />
      )}
      {open?.kind === "remove" && (
        <RemoveDialog
          target={open.person}
          heirs={heirsFor(open.person)}
          onClose={close}
          onRemove={(heir) =>
            change(async () => {
              const { boards } = await api.remove(open.person.id, heir?.id ?? null);
              if (!heir || boards === 0) return `Removed ${open.person.username}.`;
              return `Removed ${open.person.username}. ${fullName(heir)} now owns their ${boardsText(boards)}.`;
            })
          }
        />
      )}
      {open?.kind === "support" && (
        <SupportDialog
          target={open.person}
          heirs={heirsFor(open.person)}
          onClose={close}
          onSend={(input) =>
            change(async () => {
              const { mailSent } = await api.requestSupport(open.person.id, input);
              return mailSent
                ? `Sent your request about ${open.person.username} to support. Support will reply by email.`
                : `Saved your request about ${open.person.username}, but the email to support did not send. Withdraw it and ask again later.`;
            })
          }
        />
      )}
    </div>
  );

  function personRow(caller: Person, p: Person) {
    const manage = mayManage(caller.role, p.role);
    const edit = mayEdit(caller.role, p.role);
    const self = p.id === caller.id;
    const state = personState(p);
    const pending = p.pendingRequest ?? null;
    // An Owner can't change another Owner, so they ask support instead (0000160).
    const ask = caller.role === "owner" && p.role === "owner" && !self && p.enabled && !pending;
    // The server lets only the Owner who asked withdraw, and nobody asks about themselves.
    const withdraw = caller.role === "owner" && pending !== null && !self;
    const reason = self ? null : reasonText(caller.role, p);
    return (
      <tr key={p.id}>
        <td>
          <div className="team-person-name">
            {p.firstName} {p.lastName}
            {self && <span> (you)</span>}
          </div>
          <div className="team-person-detail">
            <span>{p.username}</span>
            {p.email && (
              <>
                {" · "}
                <span>{p.email}</span>
              </>
            )}
          </div>
          {p.pendingEmail && (
            <p className="team-pending">
              {p.pendingEmail.needsConfirm
                ? `Email changes to ${p.pendingEmail.newEmail} once confirmed from that address`
                : `Email changes to ${p.pendingEmail.newEmail} on ${dateText(p.pendingEmail.appliesAt)} unless blocked`}
            </p>
          )}
        </td>
        <td>
          <span className={ROLE_BADGES[p.role]}>{ROLE_LABELS[p.role]}</span>
        </td>
        <td>
          <span className="es-state">
            <span className={`es-mark es-mark-${state}`} aria-hidden="true" />
            <span>{STATE_LABELS[state]}</span>
          </span>
          {pending && (
            <div className="team-state-extra">
              <span className="es-badge es-badge-warning">Waiting for support</span>
            </div>
          )}
        </td>
        <td>{p.boards === undefined ? "Not known" : p.boards === 0 ? "None" : p.boards}</td>
        <td className="team-actions">
          <div className="team-action-list">
            {(edit || self) && p.enabled && (
              <IconButton icon="pencil" label={`Edit ${p.username}`} onClick={() => setOpen({ kind: "edit", person: p })} />
            )}
            {manage && p.role === "guest" && p.enabled && (
              <button
                type="button"
                className={SMALL}
                aria-label={`Make ${p.username} a team member`}
                onClick={() =>
                  void changeFromPage(async () =>
                    (await api.update(p.id, { role: "member" })).mailSent
                      ? `${p.username} is now a team member. We emailed them to say so.`
                      : `${p.username} is now a team member. No email went out, so tell them yourself.`,
                  ).catch(() => undefined)
                }
              >
                Make team member
              </button>
            )}
            {manage && state === "waiting" && (
              <IconButton
                icon="mail"
                label={`Resend invitation to ${p.username}`}
                onClick={() =>
                  void changeFromPage(async () =>
                    (await api.sendSetupEmail(p.id))
                      ? `Sent the invitation to ${p.username} again.`
                      : "The invitation did not send. Check the mail settings.",
                  ).catch(() => undefined)
                }
              />
            )}
            {manage && p.enabled && !self && (
              <IconButton
                icon="bin"
                tone="danger"
                label={`Remove ${p.username}`}
                onClick={() => setOpen({ kind: "remove", person: p })}
              />
            )}
            {ask && (
              <button
                type="button"
                className={`${SMALL} es-button-danger-quiet`}
                aria-label={`Ask support about ${p.username}`}
                onClick={() => setOpen({ kind: "support", person: p })}
              >
                Ask support
              </button>
            )}
            {withdraw && pending && (
              <IconButton
                icon="close"
                label={`Withdraw the request about ${p.username}`}
                onClick={() =>
                  void change(async () => {
                    await api.withdrawRequest(pending.id);
                    return `Withdrew the request about ${p.username}.`;
                  }).catch((caught: unknown) => setError(errorText(caught, WITHDRAW_ERRORS)))
                }
              />
            )}
            {reason && <span className="team-reason">{reason}</span>}
          </div>
        </td>
      </tr>
    );
  }
}
