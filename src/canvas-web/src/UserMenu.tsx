import type { AuthSession } from "./auth";

export interface UserMenuProps {
  session: AuthSession;
}

/** Shows who is signed in, with a sign-out button. */
export function UserMenu({ session }: UserMenuProps) {
  return (
    <nav className="user-menu" aria-label="Account" data-testid="user-menu">
      <span className="user-name">{session.username}</span>
      <button type="button" onClick={() => void session.signOut()}>
        Sign out
      </button>
    </nav>
  );
}
