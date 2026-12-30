import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AppHeader } from "./AppHeader";
import { ExpiryField } from "./ExpiryField";
import { Icon } from "./Icon";
import { IconButton } from "./IconButton";
import { codePointLength } from "./historyApi";
import {
  TeamApiError,
  type IssuedTeamToken,
  type Person,
  type TeamAgentToken,
  type TeamAgentTokenApi,
  type TeamApi,
} from "./teamApi";
import { DEFAULT_EXPIRY, isLongLived, timeLeftText, type ExpiryChoiceId } from "./tokenExpiry";
import { RenameForm, RenewalForm, TokenStatusBadge, dateText, tokenStatus, type RenewalMode } from "./TokenRenewal";
import "./agent-tokens-page.css";

export interface AgentTokensPageProps {
  /** The caller, and the agent tokens of the team (ADR-0194). */
  api: Pick<TeamApi, "me"> & TeamAgentTokenApi;
  /** The account controls for the app header, such as the user menu. */
  account?: ReactNode;
}

type TokenRole = TeamAgentToken["role"];

const ROLE_LABELS: Record<TokenRole, string> = { editor: "Editor", viewer: "Viewer" };
const KIND_LABELS: Record<TeamAgentToken["scope"], string> = { canvas: "Board token", team: "Team token" };

/** The message a Member sees, which also answers a not-allowed refusal. */
const MEMBERS_ONLY = "Only Owners and Admins manage agent tokens.";

/** Short sentences for the refusals a person can act on (ADR-0194). Other refusals keep the generic text. */
const TOKEN_ERRORS: Record<string, string> = {
  "token-limit": "The team holds the most agent tokens allowed. Revoke one before you add another.",
  "not-allowed": MEMBERS_ONLY,
  "rate-limited": "Too many requests. Wait a minute, then try again.",
  "invalid-body": "The server refused the agent token name, permission, or end time.",
  "token-not-found": "That agent token no longer exists.",
};

function errorText(error: unknown): string {
  if (!(error instanceof TeamApiError)) return "The server could not be reached.";
  return (error.code && TOKEN_ERRORS[error.code]) ?? "The server refused the change. Try again.";
}

/** The most code points the server accepts in an agent token name (ADR-0079). */
const MAX_NAME_LENGTH = 64;

/** The elements that Tab reaches in the confirm dialog. */
const TABBABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])";

/**
 * Asks before a revoke (ADR-0185). Its first button takes focus, Tab stays inside it, and Escape
 * closes it. Focus goes back to the button that opened it, or to the page title.
 */
function ConfirmRevoke(props: { token: TeamAgentToken; expired: boolean; onCancel: () => void; onConfirm: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    box.current?.querySelector<HTMLElement>("button")?.focus();
    return () => {
      if (opener?.isConnected && opener !== document.body) opener.focus();
      else document.getElementById("agent-tokens-title")?.focus();
    };
  }, []);
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.stopPropagation();
      props.onCancel();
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
      <div ref={box} className="es-dialog" role="dialog" aria-modal="true" aria-labelledby={id} onKeyDown={handleKeyDown}>
        <h2 id={id}>
          {props.expired ? "Remove" : "Revoke"} {props.token.name}?
        </h2>
        <p>
          {props.expired
            ? "The expired token leaves this list, and nobody can regenerate it. You can’t undo this."
            : "The agent loses access to every board of this token at once. You can’t undo this."}
        </p>
        <div className="es-dialog-actions">
          <button type="button" className="es-button es-button-secondary" onClick={props.onCancel}>
            Cancel
          </button>
          <button type="button" className="es-button es-button-danger" onClick={props.onConfirm}>
            {props.expired ? "Remove" : "Revoke"}
          </button>
        </div>
      </div>
    </>
  );
}

/** The board names of a token, each a link to its board. A team token may have none yet. */
function BoardLinks({ token }: { token: TeamAgentToken }) {
  if (token.boards.length === 0) return <span className="agent-tokens-muted">No boards yet</span>;
  return (
    <ul className="agent-tokens-boards">
      {token.boards.map((board) => (
        <li key={board.canvasId}>
          <a href={`/c/${encodeURIComponent(board.canvasId)}`}>{board.name}</a>
        </li>
      ))}
    </ul>
  );
}

/**
 * The admin centre page for every agent token of the server (ADR-0194). Owners and Admins see each
 * board token and team token, revoke any of them, and issue team tokens. Members see a short message.
 */
export function AgentTokensPage({ api, account }: AgentTokensPageProps) {
  const [me, setMe] = useState<Person | null>(null);
  const [tokens, setTokens] = useState<TeamAgentToken[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [confirming, setConfirming] = useState<TeamAgentToken | null>(null);
  const [renewing, setRenewing] = useState<{ token: TeamAgentToken; mode: RenewalMode } | null>(null);
  const [renaming, setRenaming] = useState<TeamAgentToken | null>(null);
  const [issued, setIssued] = useState<IssuedTeamToken | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState<TokenRole>("editor");
  const [expiresIn, setExpiresIn] = useState<ExpiryChoiceId>(DEFAULT_EXPIRY);
  // One change runs at a time, so a double click issues one token (ADR-0071).
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    api
      .me()
      .then(async (caller) => {
        if (!live) return;
        setMe(caller);
        if (caller.role === "member") return;
        const list = await api.listAgentTokens();
        if (live) setTokens(list);
      })
      .catch((caught: unknown) => {
        if (live) setError(errorText(caught));
      });
    return () => {
      live = false;
    };
  }, [api]);

  async function refresh(): Promise<void> {
    setTokens(await api.listAgentTokens());
  }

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
      await refresh().catch(() => undefined);
      setError(errorText(caught));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  function handleIssue(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const tokenName = name.trim();
    // HTML maxLength counts UTF-16 units, so the page counts code points as the server does.
    if (codePointLength(tokenName) > MAX_NAME_LENGTH) {
      setError(`Use at most ${MAX_NAME_LENGTH} characters for the agent token name.`);
      return;
    }
    void change(async () => {
      setIssued(await api.issueTeamToken({ name: tokenName, role, expiresIn }));
      setName("");
    });
  }

  function handleRevoke(token: TeamAgentToken): void {
    setConfirming(null);
    const expired = tokenStatus(token) === "expired";
    void change(async () => {
      await api.revokeAgentToken(token.id);
      setNotice(expired ? `Removed ${token.name}.` : `Revoked ${token.name}.`);
    });
  }

  function handleRenew(token: TeamAgentToken, mode: RenewalMode, expiresIn: ExpiryChoiceId): void {
    void change(async () => {
      setIssued(await api.rotateAgentToken(token.id, expiresIn));
      setRenewing(null);
      setNotice(mode === "rotate" ? `Rotated ${token.name}.` : `Regenerated ${token.name}.`);
    });
  }

  function handleRename(token: TeamAgentToken, newName: string): void {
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

  const manager = me !== null && me.role !== "member";

  return (
    <div className="app-shell">
      {/* While the confirm dialog is open, the page behind it takes no focus and no clicks. */}
      <div inert={confirming !== null}>
        <AppHeader>{account}</AppHeader>
        <main className="app-main agent-tokens-page" aria-busy={busy}>
          <h1 id="agent-tokens-title" tabIndex={-1}>
            Agent tokens
          </h1>
          <p className="app-intro">
            <a href="/team">Back to Team</a>
          </p>
          {me && !manager && <p className="app-intro">{MEMBERS_ONLY}</p>}
          {manager && (
            <p className="app-intro">
              Agent tokens let AI agents work on boards. Revoke a token to stop its agent at once. Rotate it for a
              fresh secret, or regenerate one that expired.
            </p>
          )}
          {error && (
            <p role="alert" className="team-message">
              {error}
            </p>
          )}
          <p className="team-notice" aria-live="polite">
            {notice}
          </p>
          {!me && !error && <p role="status">Loading agent tokens</p>}
          {manager && !tokens && !error && <p role="status">Loading agent tokens</p>}
          {manager && issued && (
            <div className="share-secret agent-tokens-secret">
              <label htmlFor="agent-tokens-secret">{issued.scope === "canvas" ? "New board token" : "New team token"}</label>
              <input
                id="agent-tokens-secret"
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
          {manager && renaming && (
            <RenameForm
              key={renaming.id}
              id="agent-tokens-rename"
              name={renaming.name}
              busy={busy}
              onCancel={() => setRenaming(null)}
              onConfirm={(newName) => handleRename(renaming, newName)}
            />
          )}
          {manager && renewing && (
            <RenewalForm
              key={renewing.token.id}
              id="agent-tokens-renew"
              name={renewing.token.name}
              mode={renewing.mode}
              busy={busy}
              onCancel={() => setRenewing(null)}
              onConfirm={(expiresIn) => handleRenew(renewing.token, renewing.mode, expiresIn)}
            />
          )}
          {manager && tokens && (
            <div className="team-table-frame">
              <table aria-label="Agent tokens" className="team-table agent-tokens-table">
                <thead>
                  <tr>
                    <th scope="col">Agent token name</th>
                    <th scope="col">Kind</th>
                    <th scope="col">Board</th>
                    <th scope="col">Token permission</th>
                    <th scope="col">Issued by</th>
                    <th scope="col">Status</th>
                    <th scope="col">Ends on</th>
                    <th scope="col" className="team-actions-head">
                      <span className="visually-hidden">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tokens.length === 0 && (
                    <tr>
                      <td colSpan={8} className="agent-tokens-muted">
                        No agent has a token.
                      </td>
                    </tr>
                  )}
                  {tokens.map((token) => {
                    const status = tokenStatus(token);
                    const expired = status === "expired";
                    const long = !expired && isLongLived(token.expiresAt);
                    const rowClass = expired ? "agent-tokens-expired" : long ? "agent-tokens-long" : undefined;
                    return (
                      <tr key={token.id} className={rowClass}>
                        <td className="team-person-name">{token.name}</td>
                        <td>{KIND_LABELS[token.scope]}</td>
                        <td>
                          <BoardLinks token={token} />
                        </td>
                        <td>{ROLE_LABELS[token.role]}</td>
                        <td>{token.issuer.name}</td>
                        <td>
                          <TokenStatusBadge status={status} />
                        </td>
                        <td>
                          <span className="agent-tokens-ends">
                            <span>{expired ? `Expired ${dateText(token.expiresAt)}` : dateText(token.expiresAt)}</span>
                            {!expired && <span className="agent-tokens-muted">{timeLeftText(token.expiresAt)}</span>}
                            {long && (
                              <span className="es-badge es-badge-warning agent-tokens-long-badge">
                                <Icon name="warning" size={14} />
                                More than 90 days left
                              </span>
                            )}
                          </span>
                        </td>
                        <td className="team-actions agent-tokens-actions">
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
                            icon="bin"
                            tone="danger"
                            label={`${expired ? "Remove" : "Revoke"} ${token.name}`}
                            onClick={() => setConfirming(token)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {manager && tokens && (
            <form className="agent-tokens-form" aria-labelledby="agent-tokens-form-title" onSubmit={handleIssue}>
              <h2 id="agent-tokens-form-title">Create a team token</h2>
              <p className="es-help">A team token can create boards and works only on the boards it creates.</p>
              <div className="es-field">
                <label htmlFor="agent-tokens-name">Agent token name</label>
                <input
                  id="agent-tokens-name"
                  className="es-input"
                  type="text"
                  required
                  aria-describedby="agent-tokens-name-help"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <p id="agent-tokens-name-help" className="es-help">
                  The agent appears under this name on the board.
                </p>
              </div>
              <div className="agent-tokens-row">
                <div className="es-field">
                  <label htmlFor="agent-tokens-role">Token permission</label>
                  <select
                    id="agent-tokens-role"
                    className="es-select"
                    value={role}
                    onChange={(event) => setRole(event.target.value as TokenRole)}
                  >
                    <option value="editor">Editor</option>
                    <option value="viewer">Viewer</option>
                  </select>
                </div>
                <ExpiryField id="agent-tokens-expiry" value={expiresIn} onChange={setExpiresIn} />
              </div>
              <div>
                <button type="submit" className="es-button es-button-primary" disabled={busy}>
                  Create team token
                </button>
              </div>
            </form>
          )}
        </main>
      </div>
      {confirming && (
        <ConfirmRevoke
          token={confirming}
          expired={tokenStatus(confirming) === "expired"}
          onCancel={() => setConfirming(null)} onConfirm={() => handleRevoke(confirming)} />
      )}
    </div>
  );
}
