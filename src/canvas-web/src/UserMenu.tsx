import { useEffect, useState } from "react";
import type { AuthSession } from "./auth";
import type { TeamApi } from "./teamApi";

export interface UserMenuProps {
  session: AuthSession;
  /** Asks for the caller's team role. Owners and Admins get a Team link (ADR-0171). */
  teamApi?: TeamApi;
}

/** Shows who is signed in, links to Your account and, for Owners and Admins, Team, and a sign-out button. */
export function UserMenu({ session, teamApi }: UserMenuProps) {
  const [signingOut, setSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);
  const [manager, setManager] = useState(false);

  useEffect(() => {
    if (!teamApi) return;
    let live = true;
    // A refusal or a server without team features shows no link.
    teamApi.me().then(
      (me) => {
        if (live) setManager(me.role === "owner" || me.role === "admin");
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [teamApi]);

  // A failed sign-out shows an alert and enables the button for a retry (ADR-0062).
  async function signOut() {
    setSigningOut(true);
    setFailed(false);
    try {
      await session.signOut();
    } catch {
      setFailed(true);
      setSigningOut(false);
    }
  }

  return (
    <nav className="user-menu" aria-label="Account" data-testid="user-menu">
      <span className="user-name">{session.username}</span>
      <a href="/account">Your account</a>
      {manager && <a href="/team">Team</a>}
      <button
        type="button"
        className="es-button es-button-secondary es-button-small"
        disabled={signingOut}
        onClick={() => void signOut()}
      >
        {signingOut ? "Signing out" : "Sign out"}
      </button>
      {failed && (
        <p role="alert" className="user-menu-message">
          Sign-out did not finish. Try again.
        </p>
      )}
    </nav>
  );
}
