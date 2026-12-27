import { fireEvent, screen } from "@testing-library/react";

/** Opens the Stickies panel of the board, which holds the add form and the sticky list (ADR-0183). */
export function openStickies(): void {
  fireEvent.click(screen.getByRole("button", { name: "Stickies" }));
}

/** Opens the board user menu, which holds Export JSON, Import JSON, and Sign out (ADR-0183). */
export function openMenu(): void {
  fireEvent.click(screen.getByRole("button", { name: /^Your menu/ }));
}
