---
title: "Discovery - 0000056-import-status-announcement"
summary: "Raw findings before the self-check for the import status announcement fix."
---
# Discovery - 0000056-import-status-announcement

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000055 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `44b4ccc` after PR #57 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.10`. `canvas-web` is at `0.24.10`.
- `CanvasJsonControls.tsx` renders the `role="status"` line with `hidden` until a status message exists.
- A `hidden` element sits outside the accessibility tree. The line enters the tree with its text already set, so many screen readers announce nothing.
- The style `.canvas-json-message` sets `margin: 0`, so an empty line takes no height.
- Many unit and Playwright tests read `getByRole("status")` and expect one element, the connection line.
- `handleFile` clears the message before each import, so a repeat result changes the text and announces again.
- Tests: `test/canvas-json-controls.test.tsx` reads the status text.
- Constraining ADRs: ADR-0012 (canvas JSON format and merge import).
- Backlog: empty.
- Repo instructions: none.
