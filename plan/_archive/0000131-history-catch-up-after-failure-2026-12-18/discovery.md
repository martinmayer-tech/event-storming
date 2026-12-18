---
title: "Discovery - 0000131-history-catch-up-after-failure"
summary: "Raw findings before the self-check for history catch-up after a failed load."
---
# Discovery - 0000131-history-catch-up-after-failure

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000130 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #131 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.82`. canvas-web `0.24.33`.
- The ninth-goal code review found the defect. Probe `hist-failed.test.tsx`: the first history load fails, then the link returns to connected.
- The catch-up rows render under the "History is unavailable" alert, and Load older stays hidden.
- `runCatchUp` in `src/canvas-web/src/HistoryPanel.tsx` updates rows and the cursor but never sets the panel state.
- Backlog: empty.
- Repo instructions: none.
