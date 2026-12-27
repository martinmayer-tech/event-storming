# REQ-004: Delete, a new sticky in view, and the checks

## Acceptance criteria

- AC-1: Delete, or Backspace, on the Canvas view deletes the selected sticky through the delete undo. A key in the text field or the edit menu deletes nothing, and a viewer's key deletes nothing.
- AC-2: a new sticky outside the clear area pans into it at the same zoom. A sticky in view moves nothing.
- AC-3: a Playwright spec covers both with axe-core, and finds no serious or critical violation.
- AC-4: the leftover `src/e2e/playwright.local167.config.ts` is gone.
- AC-5: the ADR records the before and after numbers.
