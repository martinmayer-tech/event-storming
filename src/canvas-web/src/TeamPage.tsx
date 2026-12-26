import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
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
}

const ROLE_LABELS: Record<TeamRole, string> = { owner: "Owner", admin: "Admin", member: "Member" };
const ROLES: TeamRole[] = ["owner", "admin", "member"];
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

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** A dialog in the page. Escape closes it, and its first field takes focus. */
function Dialog({ title, onClose, children }: DialogProps) {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    body.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
  }, []);
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") onClose();
  }
  const id = `team-dialog-${title.replace(/\W+/g, "-")}`;
  return (
    <div ref={body} className="team-dialog" role="dialog" aria-modal="true" aria-labelledby={id} onKeyDown={handleKeyDown}>
      <h2 id={id}>{title}</h2>
      {children}
    </div>
  );
}

function RoleSelect(props: { id: string; actor: TeamRole; value: TeamRole; onChange: (role: TeamRole) => void }) {
  return (
    <select id={props.id} value={props.value} onChange={(event) => props.onChange(event.target.value as TeamRole)}>
      {ROLES.filter((role) => mayGrant(props.actor, role)).map((role) => (
        <option key={role} value={role}>
          {ROLE_LABELS[role]}
        </option>
      ))}
    </select>
  );
}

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
  const roleChoice = mayManage(actor.role, target.role) && mayGrant(actor.role, "owner") && target.id !== actor.id;
  return (
    <Dialog title={`Edit ${target.username}`} onClose={props.onClose}>
      <form className="team-form" onSubmit={handleSubmit}>
        <label htmlFor="team-edit-first">First name</label>
        <input id="team-edit-first" required value={firstName} onChange={(event) => setFirstName(event.target.value)} />
        <label htmlFor="team-edit-last">Last name</label>
        <input id="team-edit-last" required value={lastName} onChange={(event) => setLastName(event.target.value)} />
        <label htmlFor="team-edit-email">Email</label>
        <input id="team-edit-email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
        {roleChoice && (
          <>
            <label htmlFor="team-edit-role">Team role</label>
            <RoleSelect id="team-edit-role" actor={actor.role} value={role} onChange={setRole} />
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button type="submit">Save</button>{" "}
        <button type="button" onClick={props.onClose}>
          Cancel
        </button>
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

  return (
    <Dialog title={`Remove ${target.username}`} onClose={props.onClose}>
      <form className="team-form" onSubmit={handleSubmit}>
        <p>
          {target.username} loses access at once, and their account is deleted. To bring them back, invite them again.
        </p>
        {!needsHeir && <p>{target.username} owns no boards.</p>}
        {needsHeir && props.heirs.length > 0 && (
          <>
            <p>
              Choose who takes over their {boards} {boards === 1 ? "board" : "boards"}. Only a confirmed Owner or Admin can.
            </p>
            <label htmlFor="team-remove-heir">Inheritor</label>
            <select id="team-remove-heir" value={heirId} onChange={(event) => setHeirId(event.target.value)}>
              {props.heirs.map((heir) => (
                <option key={heir.id} value={heir.id}>
                  {fullName(heir)}
                </option>
              ))}
            </select>
          </>
        )}
        {needsHeir && props.heirs.length === 0 && (
          <p role="alert">
            Only a confirmed Owner or Admin can take over their boards, and the team has none to choose. Add or confirm one
            first.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {(!needsHeir || props.heirs.length > 0) && <button type="submit">Remove</button>}{" "}
        <button type="button" onClick={props.onClose}>
          Cancel
        </button>
      </form>
    </Dialog>
  );
}

const SUPPORT_TITLES: Record<SupportRequestKind, string> = {
  "remove-owner": "Ask support to remove",
  "change-owner-role": "Ask support to change the role of",
};

/** Asks customer support to remove another Owner or change their role (0000160). */
function SupportDialog(props: {
  kind: SupportRequestKind;
  target: Person;
  heirs: Person[];
  onSend: (input: SupportRequestInput) => Promise<void>;
  onClose: () => void;
}) {
  const { kind, target } = props;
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
    <Dialog title={`${SUPPORT_TITLES[kind]} ${target.username}`} onClose={props.onClose}>
      <form className="team-form" onSubmit={handleSubmit}>
        <p>
          {target.username} is an Owner, so only customer support can{" "}
          {kind === "remove-owner" ? "remove them" : "change their role"}. Support reads your reasons and replies by email.
        </p>
        {kind === "change-owner-role" && (
          <>
            <label htmlFor="team-support-role">New team role</label>
            <select
              id="team-support-role"
              value={role}
              onChange={(event) => setRole(event.target.value as "admin" | "member")}
            >
              <option value="admin">{ROLE_LABELS.admin}</option>
              <option value="member">{ROLE_LABELS.member}</option>
            </select>
          </>
        )}
        {needsHeir && props.heirs.length > 0 && (
          <>
            <p>
              Choose who takes over their {boards} {boards === 1 ? "board" : "boards"}. Only a confirmed Owner or Admin can.
            </p>
            <label htmlFor="team-support-heir">Inheritor</label>
            <select id="team-support-heir" value={heirId} onChange={(event) => setHeirId(event.target.value)}>
              {props.heirs.map((heir) => (
                <option key={heir.id} value={heir.id}>
                  {fullName(heir)}
                </option>
              ))}
            </select>
          </>
        )}
        {blocked && (
          <p role="alert">
            Only a confirmed Owner or Admin can take over their boards, and the team has none to choose. Add or confirm one
            first.
          </p>
        )}
        <label htmlFor="team-support-reasons">Reasons</label>
        <textarea
          id="team-support-reasons"
          aria-describedby="team-support-reasons-hint"
          rows={5}
          value={reasons}
          onChange={(event) => setReasons(event.target.value)}
        />
        <p id="team-support-reasons-hint">
          Write {REASONS_MIN} to {REASONS_MAX} characters. You have written {length}.
        </p>
        {error && <p role="alert">{error}</p>}
        {!blocked && <button type="submit">Send to support</button>}{" "}
        <button type="button" onClick={props.onClose}>
          Cancel
        </button>
      </form>
    </Dialog>
  );
}

function AddForm(props: { actor: TeamRole; onAdd: (input: Parameters<TeamApi["create"]>[0]) => Promise<void> }) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [role, setRole] = useState<TeamRole>("member");

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const input = {
      username: username.trim().toLowerCase(),
      email: email.trim().toLowerCase(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      role,
    };
    void props.onAdd(input).then(() => {
      setUsername("");
      setEmail("");
      setFirstName("");
      setLastName("");
      setRole("member");
    }, () => undefined);
  }

  return (
    <form className="team-form" aria-label="Add a person" onSubmit={handleSubmit}>
      <h2>Add a person</h2>
      <label htmlFor="team-add-username">User name</label>
      <input id="team-add-username" required maxLength={64} value={username} onChange={(event) => setUsername(event.target.value)} />
      <label htmlFor="team-add-email">Email</label>
      <input id="team-add-email" type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
      <label htmlFor="team-add-first">First name</label>
      <input id="team-add-first" required value={firstName} onChange={(event) => setFirstName(event.target.value)} />
      <label htmlFor="team-add-last">Last name</label>
      <input id="team-add-last" required value={lastName} onChange={(event) => setLastName(event.target.value)} />
      <label htmlFor="team-add-role">Team role</label>
      <RoleSelect id="team-add-role" actor={props.actor} value={role} onChange={setRole} />
      <button type="submit">Add person</button>
    </form>
  );
}

type Open =
  | { kind: "edit"; person: Person }
  | { kind: "remove"; person: Person }
  | { kind: "support"; request: SupportRequestKind; person: Person }
  | null;

/** The admin centre: Owners and Admins manage the people of the team (ADR-0171). */
export function TeamPage({ api }: TeamPageProps) {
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
        if (caller.role === "member") return;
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

  /** A change from a row or the add form shows its refusal at the top of the page. */
  function changeFromPage(action: () => Promise<string>): Promise<void> {
    return change(action).catch((caught: unknown) => {
      setError(errorText(caught));
      throw caught;
    });
  }

  if (me && me.role === "member") {
    return (
      <main className="team-page">
        <h1>Team</h1>
        <p>Only Owners and Admins manage the team.</p>
      </main>
    );
  }

  const heirsFor = (target: Person) => (people ?? []).filter((p) => mayInherit(p, target));

  return (
    <main className="team-page">
      <h1>Team</h1>
      <p>
        <a href="/">Open a new canvas</a>
      </p>
      {error && <p role="alert">{error}</p>}
      <p className="team-notice" aria-live="polite">
        {notice}
      </p>
      {!people && !error && <p role="status">Loading people</p>}
      {me && people && (
        <>
          <table aria-label="People" className="team-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">User name</th>
                <th scope="col">Email</th>
                <th scope="col">Team role</th>
                <th scope="col">State</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {people.map((p) => {
                const manage = mayManage(me.role, p.role);
                const edit = mayEdit(me.role, p.role);
                const self = p.id === me.id;
                const state = personState(p);
                const pending = p.pendingRequest ?? null;
                // An Owner can't change another Owner, so they ask support instead (0000160).
                const ask = me.role === "owner" && p.role === "owner" && !self && p.enabled && !pending;
                return (
                  <tr key={p.id}>
                    <td>
                      {p.firstName} {p.lastName}
                    </td>
                    <td>{p.username}</td>
                    <td>
                      {p.email}
                      {p.pendingEmail && (
                        <p className="team-pending">
                          Email changes to {p.pendingEmail.newEmail} on {dateText(p.pendingEmail.appliesAt)} unless blocked
                        </p>
                      )}
                    </td>
                    <td>{ROLE_LABELS[p.role]}</td>
                    <td>
                      {STATE_LABELS[state]}
                      {pending && (
                        <>
                          <br />
                          <span>Waiting for support</span>
                        </>
                      )}
                    </td>
                    <td>
                      {(edit || self) && p.enabled && (
                        <button type="button" aria-label={`Edit ${p.username}`} onClick={() => setOpen({ kind: "edit", person: p })}>
                          Edit
                        </button>
                      )}{" "}
                      {manage && p.enabled && !self && (
                        <button type="button" aria-label={`Remove ${p.username}`} onClick={() => setOpen({ kind: "remove", person: p })}>
                          Remove
                        </button>
                      )}
{" "}
                      {manage && state === "waiting" && (
                        <button
                          type="button"
                          aria-label={`Resend invitation to ${p.username}`}
                          onClick={() =>
                            void changeFromPage(async () =>
                              (await api.sendSetupEmail(p.id))
                                ? `Sent the invitation to ${p.username} again.`
                                : "The invitation did not send. Check the mail settings.",
                            ).catch(() => undefined)
                          }
                        >
                          Resend invitation
                        </button>
                      )}
                      {ask && (
                        <>
                          <button
                            type="button"
                            aria-label={`Ask support to remove ${p.username}`}
                            onClick={() => setOpen({ kind: "support", request: "remove-owner", person: p })}
                          >
                            Ask support to remove
                          </button>{" "}
                          <button
                            type="button"
                            aria-label={`Ask support to change the role of ${p.username}`}
                            onClick={() => setOpen({ kind: "support", request: "change-owner-role", person: p })}
                          >
                            Ask support to change role
                          </button>
                        </>
                      )}
                      {/* The server lets only the Owner who asked withdraw, and nobody asks about themselves. */}
                      {me.role === "owner" && pending && !self && (
                        <button
                          type="button"
                          aria-label={`Withdraw the request about ${p.username}`}
                          onClick={() =>
                            void change(async () => {
                              await api.withdrawRequest(pending.id);
                              return `Withdrew the request about ${p.username}.`;
                            }).catch((caught: unknown) => setError(errorText(caught, WITHDRAW_ERRORS)))
                          }
                        >
                          Withdraw request
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <AddForm
            actor={me.role}
            onAdd={(input) =>
              changeFromPage(async () => {
                const { mailSent } = await api.create(input);
                return mailSent
                  ? `Added ${input.username}. They'll get an email inviting them to set a password.`
                  : `Added ${input.username}, but the invitation did not send. Check the mail settings, then resend it.`;
              })
            }
          />
        </>
      )}
      {me && open?.kind === "edit" && (
        <EditDialog
          actor={me}
          target={open.person}
          onClose={() => setOpen(null)}
          onSave={(patch) =>
            change(async () => {
              const { mailSent, pendingEmail } = await api.update(open.person.id, patch);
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
          onClose={() => setOpen(null)}
          onRemove={(heir) =>
            change(async () => {
              const { boards } = await api.remove(open.person.id, heir?.id ?? null);
              if (!heir || boards === 0) return `Removed ${open.person.username}.`;
              return `Removed ${open.person.username}. ${fullName(heir)} now owns their ${boards} ${boards === 1 ? "board" : "boards"}.`;
            })
          }
        />
      )}
      {open?.kind === "support" && (
        <SupportDialog
          kind={open.request}
          target={open.person}
          heirs={heirsFor(open.person)}
          onClose={() => setOpen(null)}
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
    </main>
  );
}
