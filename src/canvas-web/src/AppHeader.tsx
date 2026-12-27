import type { ReactNode } from "react";

export interface AppHeaderProps {
  /** The account controls at the right end, such as the user menu. */
  children?: ReactNode;
}

/** The header of the pages outside the board: the app mark and name, then the account controls (ADR-0179). */
export function AppHeader({ children }: AppHeaderProps) {
  return (
    <header className="app-header">
      <a className="app-brand" href="/">
        <span className="app-logo" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 20 20">
            <rect x="2" y="2" width="7" height="7" fill="#ff9f1c" />
            <rect x="11" y="2" width="7" height="7" fill="#4fa3f7" />
            <rect x="2" y="11" width="7" height="7" fill="#c9a7eb" />
            <rect x="11" y="11" width="7" height="7" fill="#ff3d9a" />
          </svg>
        </span>
        Event Storming
      </a>
      {children}
    </header>
  );
}
