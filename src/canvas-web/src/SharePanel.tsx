import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ShareApiError,
  type AgentToken,
  type CanvasAccessList,
  type InviteRole,
  type IssuedAgentToken,
  type ShareApi,
} from "./shareApi";
import { usePanelFocus } from "./usePanelFocus";
import { codePointLength } from "./historyApi";

export interface SharePanelProps {
  api: ShareApi;
  /** Hears each invite the server accepts. It receives no email (ADR-0040). */
  onInvite?: () => void;
}

/** Plain text for the sharing refusals a person can act on (ADR-0170). */
const SHARE_ERRORS: Record<string, string> = {
  "already-shared": "That person already has access or an invite. Ask the owner to change their role.",
};

function errorText(error: unknown): string {
  if (!(error instanceof ShareApiError)) return "The server could not be reached.";
  return (error.code && SHARE_ERRORS[error.code]) ?? error.message;
}

/** Plain text for the agent token refusals the spec names. Other refusals keep the generic text. */
const AGENT_ERRORS: Record<string, string> = {
  "token-limit": "This canvas already holds 20 agent tokens. Revoke one before you add another.",
  "invalid-body": "The server refused the agent name or permission.",
  "token-not-found": "That agent token no longer exists.",
};

function agentErrorText(error: unknown): string {
  const code = error instanceof ShareApiError ? error.code : undefined;
  return (code && AGENT_ERRORS[code]) ?? errorText(error);
}

/** The most code points the server accepts in an agent name (REQ-001, ADR-0079). */
const MAX_AGENT_NAME_LENGTH = 64;

/**
 * Lets the owner issue, list, and revoke agent tokens (ADR-0019).
 * The panel unmounts this section when it closes, so the secret leaves the page with it.
 */
function AgentsSection({ api }: { api: ShareApi }) {
  const [tokens, setTokens] = useState<AgentToken[] | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<InviteRole>("editor");
  const [issued, setIssued] = useState<IssuedAgentToken | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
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
      setError(`Use at most ${MAX_AGENT_NAME_LENGTH} characters for the agent name.`);
      return;
    }
    void change(async () => {
      setIssued(await api.issueAgentToken({ name: agentName, role }));
      setName("");
    });
  }

  function handleRevoke(token: AgentToken): void {
    void change(async () => {
      await api.revokeAgentToken(token.id);
      setNotice(`Revoked ${token.name}.`);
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
      <h2 id="share-agents-heading">Agents</h2>
      <form className="share-invite" onSubmit={handleAdd}>
        <label htmlFor="share-agent-name">Agent name</label>
        <input
          id="share-agent-name"
          type="text"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <label htmlFor="share-agent-role">Agent permission</label>
        <select
          id="share-agent-role"
          value={role}
          onChange={(event) => setRole(event.target.value as InviteRole)}
        >
          <option value="editor">Editor</option>
          <option value="viewer">Viewer</option>
        </select>
        <button type="submit">Add agent</button>
      </form>
      {issued && (
        <div className="share-secret">
          <label htmlFor="share-agent-secret">New agent token</label>
          <input
            id="share-agent-secret"
            type="text"
            readOnly
            value={issued.token}
            onFocus={(event) => event.target.select()}
          />
          <p>Copy it now. The token will not show again.</p>
          <button type="button" onClick={() => void handleCopy(issued.token)}>
            Copy
          </button>{" "}
          <button type="button" onClick={handleDone}>
            Done
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <p className="share-notice" aria-live="polite">
        {notice}
      </p>
      {tokens &&
        (tokens.length === 0 ? (
          <p>No agent has a token for this canvas.</p>
        ) : (
          <ul aria-label="Agent tokens" className="share-list">
            {tokens.map((token) => (
              <li key={token.id}>
                <span>{token.name}</span>{" "}
                <span className="share-role">
                  {token.role}, expires {token.expiresAt.slice(0, 10)}
                </span>
                <button type="button" aria-label={`Revoke ${token.name}`} onClick={() => handleRevoke(token)}>
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}

/** Lists who can open the canvas. The owner and editors invite. Only the owner withdraws and removes. */
export function SharePanel({ api, onInvite }: SharePanelProps) {
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const [access, setAccess] = useState<CanvasAccessList | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>("editor");
  const [error, setError] = useState<string | null>(null);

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

  async function change(action: () => Promise<void>): Promise<void> {
    if (running.current) return;
    running.current = true;
    setError(null);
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
      // The panel never shows the list of an earlier open.
      setAccess(null);
      setError(null);
      void refresh();
    }
  }

  function handleInvite(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    void change(async () => {
      await api.putInvite(address, role);
      setEmail("");
      onInvite?.();
    });
  }

  const isOwner = access?.role === "owner";
  // Editors invite new people, and the server refuses them any other change (ADR-0170).
  const canInvite = isOwner || access?.role === "editor";

  return (
    <section className="share-panel" aria-label="Sharing">
      <button ref={focus.toggle} type="button" aria-expanded={open} onClick={toggle}>
        Share
      </button>
      {open && (
        <div className="share-body" onKeyDown={focus.handleKeyDown}>
          <h2 ref={focus.heading} tabIndex={-1}>
            Sharing
          </h2>
          {canInvite && (
            <form className="share-invite" onSubmit={handleInvite}>
              <label htmlFor="share-email">Email</label>
              <input
                id="share-email"
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <label htmlFor="share-role">Role</label>
              <select
                id="share-role"
                value={role}
                onChange={(event) => setRole(event.target.value as InviteRole)}
              >
                <option value="editor">Editor</option>
                <option value="viewer">Viewer</option>
              </select>
              <button type="submit">Invite</button>
            </form>
          )}
          {error && <p role="alert">{error}</p>}
          {!access && !error && <p role="status">Loading members</p>}
          {access && (
            <>
              <ul aria-label="Members" className="share-list">
                {access.members.map((member) => {
                  const name = member.email ?? member.subject;
                  return (
                    <li key={member.subject}>
                      <span>{name}</span> <span className="share-role">{member.role}</span>
                      {isOwner && member.role !== "owner" && (
                        <button
                          type="button"
                          aria-label={`Remove ${name}`}
                          onClick={() => void change(() => api.removeMember(member.subject))}
                        >
                          Remove
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
              {access.invites.length > 0 && (
                <ul aria-label="Pending invites" className="share-list">
                  {access.invites.map((invite) => (
                    <li key={invite.email}>
                      <span>{invite.email}</span>{" "}
                      <span className="share-role">{invite.role}, invited</span>
                      {isOwner && (
                        <button
                          type="button"
                          aria-label={`Withdraw ${invite.email}`}
                          onClick={() => void change(() => api.deleteInvite(invite.email))}
                        >
                          Withdraw
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
          {isOwner && <AgentsSection api={api} />}
        </div>
      )}
    </section>
  );
}
