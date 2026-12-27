import { createContext, useContext, type KeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconButton } from "./IconButton";

/** The element that holds the open side panels of the board, or null outside the board. */
export const SidePanelHost = createContext<HTMLElement | null>(null);

type SidePanelProps = {
  /** Closes the panel and moves focus back to its dock button. */
  onClose(): void;
  children: ReactNode;
};

/**
 * The container of one open panel (ADR-0183). On the board it renders into the side column, so the
 * panel slides in at the right while its button stays in the dock. Elsewhere it renders in place.
 * The panel inside keeps its own heading, focus rules, and behaviour.
 */
export function SidePanel({ onClose, children }: SidePanelProps) {
  const host = useContext(SidePanelHost);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  }

  const body = (
    <div className="side-panel" onKeyDown={handleKeyDown}>
      <IconButton icon="close" label="Close panel" className="side-panel-close" onClick={onClose} />
      {children}
    </div>
  );
  return host ? createPortal(body, host) : body;
}
