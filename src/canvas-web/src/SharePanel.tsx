import { GroupsSection } from "./GroupsSection";
import type { ConversationApi } from "./conversationApi";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  ShareApiError,
  type AgentToken,
  type BoardTeamToken,
  type AccountChoice,
  type CanvasAccessList,
  type InviteDelivery,
  type InviteRole,
  type IssuedAgentToken,
  type ShareApi,
} from "./shareApi";
import { ExpiryField } from "./ExpiryField";
import { IconButton } from "./IconButton";
import { DEFAULT_EXPIRY, timeLeftText, type ExpiryChoiceId } from "./tokenExpiry";
import { RenameForm, RenewalForm, TokenStatusBadge, tokenStatus, type RenewalMode, type TokenStatus } from "./TokenRenewal";
import { usePanelFocus } from "./usePanelFocus";
import { codePointLength } from "./historyApi";
import type { TeamApi, TeamRole } from "./teamApi";

export interface SharePanelProps {
  api: ShareApi;
  /** The canvas name, which the dialog title and the access note show. */
  canvasName?: string;
  /** The board id, which the dialog shows with a copy button (ADR-0197). */
  canvasId?: string;
  /** Hears each invite the server accepts. It receives no email (ADR-0040). */
  onInvite?: () => void;
  /** Tells whether the person is a team Owner or Admin, who get a link to the Agent tokens page (ADR-0195). */
  teamApi?: Pick<TeamApi, "me">;
  /** The group routes, for the owner's Groups section (ADR-0216). */
  groupsApi?: GroupsApi;
  /** This person, so the owner can join their own groups. */
  me?: { id: string; name: string } | null;
}

type GroupsApi = Pick<ConversationApi, "groups" | "people" | "createGroup" | "updateGroup" | "deleteGroup">;

/** Plain text for the sharing refusals a person can act on (ADR-0170). */
const SHARE_ERRORS: Record<string, string> = {
  "already-shared": "That person already has access or an invite. Ask the owner to change their role.",
  "member-needs-team-admin": "Only a team Owner or Admin can add a team member. Choose Board guest, or ask one of them.",
  "invite-not-found": "That invite no longer waits. It was withdrawn or accepted.",
};

/**
 * What the panel says about an invite after the server stored it (ADR-0232). It names what went
 * wrong and who can help, so the row stays usable when mail is off or fails.
 */
export function deliveryText(email: string, delivery: InviteDelivery): string {
  const saved = "The invite is saved, but";
  const joins = delivery.team === "member" ? "a team member" : "a board guest";
  if (delivery.account === "none") {
    if (delivery.reason === "create-failed") {
      return `${saved} the server could not create an account for ${email}. Ask a team Owner or Admin to add them on the Team page.`;
    }
    return `${saved} ${email} has no account yet, and only team members can create accounts. Ask the board owner, or a team Owner or Admin, to invite them.`;
  }
  if (delivery.reason === "team-unavailable") {
    return `${saved} the server could not reach the account service, so no email went out. Use Send email again later.`;
  }
  if (delivery.mail === "off") return `${saved} this server sends no email. Send ${email} the board link yourself.`;
  if (delivery.mail === "failed") {
    const created = delivery.account === "created" ? ` The account for ${email} exists as ${joins}.` : "";
    return `${saved} the email to ${email} did not go out. Use Send email again later.${created}`;
  }
  if (delivery.mail === "none") return `The invite is saved. ${email} belongs to a removed account, so no email went out.`;
  if (delivery.account === "created") {
    return `Invitation sent to ${email}. They choose a password from the email, then the board opens. They join as ${joins}.`;
  }
  if (delivery.account === "unknown") {
    return `Email sent to ${email} with a link to the board. If they have no account, the person who runs the server adds one.`;
  }
  return `Email sent to ${email} with a link to the board.`;
}

function errorText(error: unknown): string {
  if (!(error instanceof ShareApiError)) return "The server could not be reached.";
  return (error.code && SHARE_ERRORS[error.code]) ?? error.message;
}

/** Plain text for the agent token refusals the spec names. Other refusals keep the generic text. */
const AGENT_ERRORS: Record<string, string> = {
  "token-limit": "This canvas already holds 20 agent tokens. Revoke one before you add another.",
  "invalid-body": "The server refused the agent token name or permission.",
  "token-not-found": "That agent token no longer exists.",
};

function agentErrorText(error: unknown): string {
  const code = error instanceof ShareApiError ? error.code : undefined;
  return (code && AGENT_ERRORS[code]) ?? errorText(error);
}

/** The most code points the server accepts in an agent name (REQ-001, ADR-0079). */
const MAX_AGENT_NAME_LENGTH = 64;

/** The detail line of a token: its permission, the time left or "expired", and the expiry date (ADR-0211). */
function tokenDetail(token: { role: string; expiresAt: string }, status: TokenStatus): string {
  const left = status === "expired" ? "token expired" : `token ${timeLeftText(token.expiresAt)}`;
  return `${ROLE_NAMES[token.role]} · ${left} · ${token.expiresAt.slice(0, 10)}`;
}

/**
 * Lets the owner issue, list, revoke, rotate, and regenerate agent tokens (ADR-0019, ADR-0211).
 * The list holds expired tokens too. The panel unmounts this section when it closes, so the secret
 * leaves the page with it.
 */
function AgentsSection({ api }: { api: ShareApi }) {
  const [tokens, setTokens] = useState<AgentToken[] | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<InviteRole>("editor");
  const [expiresIn, setExpiresIn] = useState<ExpiryChoiceId>(DEFAULT_EXPIRY);
  const [issued, setIssued] = useState<IssuedAgentToken | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [renewing, setRenewing] = useState<{ token: AgentToken; mode: RenewalMode } | null>(null);
  const [renaming, setRenaming] = useState<AgentToken | null>(null);
  // One add or revoke runs at a time, so a double click issues one token (ADR-0071).
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  async function refresh(): Promise<void> {
    try {
      setTokens(await api.listAgentTokens());
    } catch (caught) {
      setError(agentErrorText(caught));
    }
  }

  // The section loads the list each time the panel opens.
  useEffect(() => {
    let live = true;
    api.listAgentTokens().then(
      (list) => {
        if (live) setTokens(list);
      },
      (caught: unknown) => {
        if (live) setError(agentErrorText(caught));
      },
    );
    return () => {
      live = false;
    };
  }, [api]);

  async function change(action: () => Promise<void>): Promise<void> {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    setNotice("");
    try {
      await action();
      await refresh();
    } catch (caught) {
      // A refusal can come from a stale list, so the list reloads before the refusal shows (ADR-0089).
      await refresh();
      setError(agentErrorText(caught));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  function handleAdd(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const agentName = name.trim();
    // HTML maxLength counts UTF-16 units, so the page counts code points as the server does.
    if (codePointLength(agentName) > MAX_AGENT_NAME_LENGTH) {
      setError(`Use at most ${MAX_AGENT_NAME_LENGTH} characters for the agent token name.`);
      return;
    }
    void change(async () => {
      setIssued(await api.issueAgentToken({ name: agentName, role, expiresIn }));
      setName("");
    });
  }

  function handleRevoke(token: AgentToken, expired: boolean): void {
    void change(async () => {
      await api.revokeAgentToken(token.id);
      setNotice(expired ? `Removed ${token.name}.` : `Revoked ${token.name}.`);
    });
  }

  function handleRenew(token: AgentToken, mode: RenewalMode, expiresIn: ExpiryChoiceId): void {
    void change(async () => {
      setIssued(await api.rotateAgentToken(token.id, expiresIn));
      setRenewing(null);
      setNotice(mode === "rotate" ? `Rotated ${token.name}.` : `Regenerated ${token.name}.`);
    });
  }

  function handleRename(token: AgentToken, newName: string): void {
    void change(async () => {
      await api.renameAgentToken(token.id, newName);
      setRenaming(null);
      setNotice(`Renamed ${token.name} to ${newName}.`);
    });
  }

  async function handleCopy(secret: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(secret);
      setNotice("Copied.");
    } catch {
      setNotice("Copy failed. Select the token and copy it by hand.");
    }
  }

  function handleDone(): void {
    setIssued(null);
    setNotice("");
  }

  return (
    <section className="share-agents" aria-labelledby="share-agents-heading" aria-busy={busy}>
      <h3 id="share-agents-heading" className="share-heading">
        AI agents
      </h3>
      {error && <p role="alert">{error}</p>}
      <p className="share-notice" aria-live="polite">
        {notice}
      </p>
      {tokens &&
        (tokens.length === 0 ? (
          <p className="share-empty">No agent has a token for this canvas.</p>
        ) : (
          <ul aria-label="Agent tokens" className="share-list">
            {tokens.map((token) => {
              const status = tokenStatus(token);
              const expired = status === "expired";
              return (
                <li key={token.id} className={expired ? "share-row share-row-expired" : "share-row"}>
                  <span className="share-avatar share-avatar-agent" aria-hidden="true">
                    <AgentIcon />
                  </span>
                  <span className="share-who">
                    <span className="share-name token-status-line">
                      {token.name}
                      <TokenStatusBadge status={status} />
                    </span>
                    <span className="share-detail">{tokenDetail(token, status)}</span>
                  </span>
                  <IconButton
                    icon="pencil"
                    label={`Rename ${token.name}`}
                    onClick={() => {
                      setRenewing(null);
                      setRenaming(token);
                    }}
                  />
                  <IconButton
                    icon="rotate"
                    label={`${expired ? "Regenerate" : "Rotate"} ${token.name}`}
                    onClick={() => {
                      setRenaming(null);
                      setRenewing({ token, mode: expired ? "regenerate" : "rotate" });
                    }}
                  />
                  <IconButton
                    icon={expired ? "bin" : "close"}
                    tone="danger"
                    label={`${expired ? "Remove" : "Revoke"} ${token.name}`}
                    onClick={() => handleRevoke(token, expired)}
                  />
                </li>
              );
            })}
          </ul>
        ))}
      {renaming && (
        <RenameForm
          key={renaming.id}
          id="share-agent-rename"
          name={renaming.name}
          busy={busy}
          onCancel={() => setRenaming(null)}
          onConfirm={(newName) => handleRename(renaming, newName)}
        />
      )}
      {renewing && (
        <RenewalForm
          key={renewing.token.id}
          id="share-agent-renew"
          name={renewing.token.name}
          mode={renewing.mode}
          busy={busy}
          onCancel={() => setRenewing(null)}
          onConfirm={(expiresIn) => handleRenew(renewing.token, renewing.mode, expiresIn)}
        />
      )}
      {issued && (
        <div className="share-secret">
          <label htmlFor="share-agent-secret">New agent token</label>
          <input
            id="share-agent-secret"
            className="es-input"
            type="text"
            readOnly
            value={issued.token}
            onFocus={(event) => event.target.select()}
          />
          <p>Copy it now. The token will not show again.</p>
          <div className="share-actions">
            <IconButton icon="copy" label="Copy" onClick={() => void handleCopy(issued.token)} />
            <button type="button" className="es-button es-button-primary es-button-small" onClick={handleDone}>
              Done
            </button>
          </div>
        </div>
      )}
      {adding ? (
        <form className="share-agent-form" onSubmit={handleAdd}>
          <div className="es-field">
            <label htmlFor="share-agent-name">Agent token name</label>
            <input
              id="share-agent-name"
              className="es-input"
              type="text"
              required
              aria-describedby="share-agent-name-help"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <p id="share-agent-name-help" className="es-help">
              The agent appears under this name on the board.
            </p>
          </div>
          <div className="es-field">
            <label htmlFor="share-agent-role">Token permission</label>
            <select
              id="share-agent-role"
              className="es-select"
              value={role}
              onChange={(event) => setRole(event.target.value as InviteRole)}
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <ExpiryField id="share-agent-expiry" value={expiresIn} onChange={setExpiresIn} />
          <button type="submit" className="es-button es-button-primary">
            Add agent
          </button>
        </form>
      ) : (
        <button type="button" className="es-button es-button-secondary" onClick={() => setAdding(true)}>
          Add an AI agent
        </button>
      )}
    </section>
  );
}

/**
 * Lists the team tokens that work on the board, read-only (ADR-0195). Only the team page changes them,
 * so team Owners and Admins get a link there. A board with no team token shows nothing.
 */
function TeamTokensSection({ api, teamApi }: { api: ShareApi; teamApi?: Pick<TeamApi, "me"> }) {
  const [tokens, setTokens] = useState<BoardTeamToken[]>([]);
  const [manager, setManager] = useState(false);

  useEffect(() => {
    let live = true;
    // A refusal or an older server shows no list, as the board then has nothing to report.
    api.listTeamTokens?.().then(
      (list) => {
        if (live) setTokens(list);
      },
      () => undefined,
    );
    teamApi?.me().then(
      (me) => {
        if (live) setManager(me.role === "owner" || me.role === "admin");
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [api, teamApi]);

  if (tokens.length === 0) return null;
  return (
    <section className="share-agents" aria-labelledby="share-team-tokens-heading">
      <h3 id="share-team-tokens-heading" className="share-heading">
        Team agent tokens
      </h3>
      <ul aria-label="Team agent tokens on this board" className="share-list">
        {tokens.map((token) => {
          const status = tokenStatus(token);
          return (
            <li key={token.id} className={status === "expired" ? "share-row share-row-expired" : "share-row"}>
              <span className="share-avatar share-avatar-agent" aria-hidden="true">
                <AgentIcon />
              </span>
              <span className="share-who">
                <span className="share-name token-status-line">
                  {token.name}
                  <TokenStatusBadge status={status} />
                </span>
                <span className="share-detail">{tokenDetail(token, status)}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {manager && (
        <p className="es-help">
          <a href="/team/agent-tokens">Manage team tokens on the Agent tokens page</a>
        </p>
      )}
    </section>
  );
}

/** The robot mark of an AI agent, as the presence chip draws it. */
function AgentIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" focusable="false">
      <rect x="4" y="7" width="16" height="12" rx="2" />
      <path d="M12 3v4M9 13h.01M15 13h.01" />
    </svg>
  );
}

/** The role names the dialog shows. */
const ROLE_NAMES: Record<string, string> = { owner: "Board owner", editor: "Editor", viewer: "Viewer" };

/** The names of the account choices, as the Team page names the roles. */
const ACCOUNT_NAMES: Record<AccountChoice, string> = { guest: "Board guest", member: "Team member" };

/** What each account choice gives a new person (ADR-0231). */
const ACCOUNT_HELP: Record<AccountChoice, string> = {
  guest: "A board guest opens only the boards shared with them. You can make them a team member later.",
  member: "A team member also creates boards of their own.",
};

/** What each invite role may do, under the role choice. */
const ROLE_HELP: Record<InviteRole, string> = {
  editor: "Editors add, move, and change stickies, and can share the board.",
  viewer: "Viewers see the board and its panels, but can’t change anything.",
};

/** Up to two initials of an email or a subject, for the round avatar. */
function initials(text: string): string {
  const local = text.split("@")[0] ?? text;
  const parts = local.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0]![0]}${parts[1]![0]}` : local.slice(0, 2);
  return letters.toUpperCase();
}

/** The elements that Tab reaches in the dialog. An unchecked radio is left out, as the browser skips it. */
const TABBABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="radio"]), input[type="radio"]:checked:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

/** Lists who can open the canvas. The owner and editors invite. Only the owner withdraws and removes. */
export function SharePanel({ api, canvasName, canvasId, onInvite, teamApi, groupsApi, me }: SharePanelProps) {
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const [access, setAccess] = useState<CanvasAccessList | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [copyNotice, setCopyNotice] = useState("");
  // What the last invite or resend did (ADR-0232).
  const [deliveryNotice, setDeliveryNotice] = useState("");
  // The caller's team role decides whether the panel asks guest or member (ADR-0231).
  const [teamRole, setTeamRole] = useState<TeamRole | null>(null);
  const [account, setAccount] = useState<AccountChoice>("guest");
  const accountHelpId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const roleHelpId = useId();

  // Each access request takes the next number. A close or a newer request makes an older answer stale (ADR-0061).
  const request = useRef(0);
  // One invite, remove, or withdraw runs at a time (ADR-0071).
  const running = useRef(false);

  async function refresh(): Promise<void> {
    const current = ++request.current;
    try {
      const list = await api.listAccess();
      if (request.current === current) setAccess(list);
    } catch (caught) {
      if (request.current === current) setError(errorText(caught));
    }
  }

  useEffect(() => {
    if (!open || !teamApi) return;
    let live = true;
    // A refusal or a server without team features asks nothing, and the server decides.
    teamApi.me().then(
      (person) => {
        if (live) setTeamRole(person.role);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [open, teamApi]);

  async function change(action: () => Promise<void>): Promise<void> {
    if (running.current) return;
    running.current = true;
    setError(null);
    setDeliveryNotice("");
    try {
      await action();
      await refresh();
    } catch (caught) {
      // A refusal can come from a stale list, so the list reloads before the refusal shows (ADR-0089).
      await refresh();
      setError(errorText(caught));
    } finally {
      running.current = false;
    }
  }

  function toggle(): void {
    const next = !open;
    setOpen(next);
    request.current += 1;
    if (next) {
      // The dialog never shows the list of an earlier open.
      setAccess(null);
      setError(null);
      setCopyNotice("");
      setDeliveryNotice("");
      void refresh();
    }
  }

  /** Copies the board id or name, and announces which one it copied. */
  async function copy(text: string, done: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopyNotice(done);
    } catch {
      setCopyNotice("Copy failed. Select the text and copy it by hand.");
    }
  }

  function handleInvite(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    void change(async () => {
      const answer = manager ? await api.putInvite(address, role, account) : await api.putInvite(address, role);
      setEmail("");
      onInvite?.();
      if (answer && answer.kind === "invite" && answer.delivery) setDeliveryNotice(deliveryText(address, answer.delivery));
    });
  }

  function handleResend(address: string): void {
    const resend = api.resendInvite;
    if (!resend) return;
    void change(async () => {
      const delivery = manager ? await resend(address, account) : await resend(address);
      setDeliveryNotice(deliveryText(address, delivery));
    });
  }

  // Escape closes the dialog. Tab and Shift+Tab stay inside it while it is open (ADR-0183).
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      focus.handleKeyDown(event);
      return;
    }
    if (event.key !== "Tab" || !dialog.current) return;
    const items = Array.from(dialog.current.querySelectorAll<HTMLElement>(TABBABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === focus.heading.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const isOwner = access?.role === "owner";
  // Owners and Admins of the team choose guest or member for a new address (ADR-0231).
  const manager = teamRole === "owner" || teamRole === "admin";
  // Editors invite new people, and the server refuses them any other change (ADR-0170).
  const canInvite = isOwner || access?.role === "editor";
  const name = canvasName ?? "this canvas";

  return (
    <section className="share-panel" aria-label="Sharing">
      <button
        ref={focus.toggle}
        type="button"
        className="es-button es-button-primary share-toggle"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggle}
      >
        Share
      </button>
      {open && (
        <>
          <div className="es-scrim" aria-hidden="true" onClick={focus.dismiss} />
          <div
            ref={dialog}
            className="share-body share-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onKeyDown={handleKeyDown}
          >
            <div className="share-title">
              <h2 id={titleId} ref={focus.heading} tabIndex={-1}>
                Share “{name}”
              </h2>
              {canvasName && (
                <IconButton
                  icon="copy"
                  label="Copy board name"
                  className="share-copy-name"
                  onClick={() => void copy(canvasName, "Board name copied")}
                />
              )}
              <IconButton icon="close" label="Close" className="share-close" onClick={focus.dismiss} />
            </div>
            {canvasId && (
              <p className="share-board-id">
                <code>{canvasId}</code>
                <IconButton icon="copy" label="Copy board id" onClick={() => void copy(canvasId, "Board id copied")} />
              </p>
            )}
            <p className="share-notice" aria-live="polite">
              {copyNotice}
            </p>
            {canInvite && (
              <form className="share-invite" onSubmit={handleInvite}>
                <label htmlFor="share-email" className="share-invite-label">
                  Invite by email
                </label>
                <input
                  id="share-email"
                  className="es-input"
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                <fieldset className="es-segmented share-role" aria-describedby={roleHelpId}>
                  <legend className="visually-hidden">Role</legend>
                  {(["editor", "viewer"] as const).map((option) => (
                    <label key={option} className="segment" htmlFor={`share-role-${option}`}>
                      <input
                        id={`share-role-${option}`}
                        type="radio"
                        name="share-role"
                        value={option}
                        checked={role === option}
                        onChange={() => setRole(option)}
                      />
                      <span>{ROLE_NAMES[option]}</span>
                    </label>
                  ))}
                </fieldset>
                <button type="submit" className="es-button es-button-primary">
                  Invite
                </button>
                <p id={roleHelpId} className="es-help share-role-help">
                  {ROLE_HELP[role]}
                </p>
                {manager ? (
                  <fieldset className="es-segmented share-account" aria-describedby={accountHelpId}>
                    <legend className="share-invite-label">If they have no account yet</legend>
                    {(["guest", "member"] as const).map((option) => (
                      <label key={option} className="segment" htmlFor={`share-account-${option}`}>
                        <input
                          id={`share-account-${option}`}
                          type="radio"
                          name="share-account"
                          value={option}
                          checked={account === option}
                          onChange={() => setAccount(option)}
                        />
                        <span>{ACCOUNT_NAMES[option]}</span>
                      </label>
                    ))}
                  </fieldset>
                ) : null}
                {teamRole !== null && (
                  <p id={accountHelpId} className="es-help share-account-help">
                    {manager
                      ? ACCOUNT_HELP[account]
                      : teamRole === "guest"
                        ? "As a board guest, you can invite only people who already have an account."
                        : "If they have no account yet, they join as a board guest."}
                  </p>
                )}
              </form>
            )}
            <p className="share-notice share-delivery" aria-live="polite">
              {deliveryNotice}
            </p>
            {error && <p role="alert">{error}</p>}
            {!access && !error && <p role="status">Loading members</p>}
            {access && (
              <>
                <h3 className="share-heading">Who has access</h3>
                <ul aria-label="Members" className="share-list">
                  {access.members.map((member) => {
                    const label = member.email ?? member.subject;
                    return (
                      <li key={member.subject} className="share-row">
                        <span className="share-avatar" aria-hidden="true">
                          {initials(label)}
                        </span>
                        <span className="share-who">
                          <span className="share-name">{label}</span>
                          {member.team === "guest" && <span className="share-detail">Board guest</span>}
                        </span>
                        <span className="share-role-name">{ROLE_NAMES[member.role] ?? member.role}</span>
                        {isOwner && member.role !== "owner" && (
                          <IconButton
                            icon="bin"
                            tone="danger"
                            label={`Remove ${label}`}
                            onClick={() => void change(() => api.removeMember(member.subject))}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
                {access.invites.length > 0 && (
                  <ul aria-label="Pending invites" className="share-list">
                    {access.invites.map((invite) => (
                      <li key={invite.email} className="share-row">
                        <span className="share-avatar share-avatar-invite" aria-hidden="true">
                          {initials(invite.email)}
                        </span>
                        <span className="share-who">
                          <span className="share-name">{invite.email}</span>
                          <span className="share-detail">Invited · hasn’t signed in yet</span>
                        </span>
                        <span className="share-role-name">{ROLE_NAMES[invite.role]}</span>
                        {canInvite && api.resendInvite && (
                          <button
                            type="button"
                            className="es-button es-button-small"
                            aria-label={`Send email again to ${invite.email}`}
                            onClick={() => handleResend(invite.email)}
                          >
                            Send email again
                          </button>
                        )}
                        {isOwner && (
                          <IconButton
                            icon="close"
                            tone="danger"
                            label={`Cancel invite for ${invite.email}`}
                            onClick={() => void change(() => api.deleteInvite(invite.email))}
                          />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            {isOwner && groupsApi && <GroupsSection api={groupsApi} me={me?.id ?? null} {...(me ? { myName: me.name } : {})} />}
            {isOwner && <AgentsSection api={api} />}
            <TeamTokensSection api={api} teamApi={teamApi} />
            <p className="share-footnote">
              A team role gives no access to boards. Only the people on this list can open “{name}”.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
