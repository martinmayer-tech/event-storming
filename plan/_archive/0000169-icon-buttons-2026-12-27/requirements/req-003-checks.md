# REQ-003: The change passes its checks

## Acceptance criteria

- AC-1: unit tests cover the icon set, `IconButton`, the tooltip, and both renames in place.
- AC-2: a Playwright spec checks the icon buttons, their tooltips, and both renames, and finds no serious or critical axe-core violation.
- AC-3: every spec that read a button's words, or pressed **Save** on the name, passes with the new controls.
- AC-4: the board keeps drawing only after a change, and the CI performance gate passes.

## Out of scope

Visual regression screenshots in CI.
