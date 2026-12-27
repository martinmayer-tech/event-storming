import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";

/** The refs and the key handler that give a panel its focus rules (REQ-003, ADR-0025). */
export type PanelFocus = {
  /** Goes on the panel `h2`, which carries `tabIndex={-1}`. */
  heading: RefObject<HTMLHeadingElement | null>;
  /** Goes on the button that opens and closes the panel. */
  toggle: RefObject<HTMLButtonElement | null>;
  /** Goes on the open panel. Escape closes the panel and focuses its toggle. */
  handleKeyDown(event: KeyboardEvent<HTMLElement>): void;
  /** Closes the panel and focuses its toggle, as Escape does. The panel's close button calls it. */
  dismiss(): void;
};

/**
 * Moves focus to the panel heading each time the panel opens.
 * Escape inside the open panel calls `close` and moves focus back to the toggle.
 */
export function usePanelFocus(open: boolean, close: () => void): PanelFocus {
  const heading = useRef<HTMLHeadingElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      heading.current?.focus();
    }
  }, [open]);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>): void {
    if (event.key !== "Escape") {
      return;
    }
    // The panel handles this Escape, so no outer handler acts on it too.
    event.preventDefault();
    event.stopPropagation();
    dismiss();
  }

  function dismiss(): void {
    close();
    toggle.current?.focus();
  }

  return { heading, toggle, handleKeyDown, dismiss };
}
