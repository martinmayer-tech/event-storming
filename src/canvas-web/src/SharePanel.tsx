import { useState, type FormEvent } from "react";
import {
  ShareApiError,
  type CanvasAccessList,
  type InviteRole,
  type ShareApi,
} from "./shareApi";

export interface SharePanelProps {
  api: ShareApi;
}

function errorText(error: unknown): string {
  return error instanceof ShareApiError ? error.message : "The server could not be reached.";
}

/** Lists who can open the canvas. The owner also invites, withdraws, and removes. */
export function SharePanel({ api }: SharePanelProps) {
  const [open, setOpen] = useState(false);
  const [access, setAccess] = useState<CanvasAccessList | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<InviteRole>("editor");
  const [error, setError] = useState<string | null>(null);

  async function refresh(): Promise<void> {
    try {
      setAccess(await api.listAccess());
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  async function change(action: () => Promise<void>): Promise<void> {
    setError(null);
    try {
      await action();
      await refresh();
    } catch (caught) {
      setError(errorText(caught));
    }
  }

  function toggle(): void {
    const next = !open;
    setOpen(next);
    if (next) {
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
    });
  }

  const isOwner = access?.role === "owner";

  return (
    <section className="share-panel" aria-label="Sharing">
      <button type="button" aria-expanded={open} onClick={toggle}>
        Share
      </button>
      {open && (
        <div className="share-body">
          {isOwner && (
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
        </div>
      )}
    </section>
  );
}
