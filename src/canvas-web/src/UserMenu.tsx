import { useState } from "react";
import type { AuthSession } from "./auth";

export interface UserMenuProps {
  session: AuthSession;
}

/** Shows who is signed in, with a sign-out button. */
export function UserMenu({ session }: UserMenuProps) {
  const [signingOut, setSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);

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
      <button type="button" disabled={signingOut} onClick={() => void signOut()}>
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
