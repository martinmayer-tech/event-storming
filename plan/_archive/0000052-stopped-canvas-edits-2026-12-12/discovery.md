---
title: "Discovery - 0000052-stopped-canvas-edits"
summary: "Raw findings before the self-check for the stopped canvas edits fix."
---
# Discovery - 0000052-stopped-canvas-edits

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000051 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `7ab843d` after PR #53 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.6`. `canvas-web` is at `0.24.6`.
- Sign-out stops the session first, through `stopSession` in `main.tsx:78`. If sign-out then fails, the page stays open (ADR-0062).
- `destroy` in `session.ts:401` stops the provider and destroys the doc. The status turns `stopped` and reads "Not syncing" (ADR-0066).
- `CanvasPage.tsx:328` sets `readOnly` from the access state alone. A stopped page still offers **Add sticky**, **Edit**, **Delete**, **Import JSON**, drag, and the phase select.
- An edit on a destroyed doc never syncs and never reaches the local copy.
- The read-only page already exists for viewers. It drops the add form, the edit and delete buttons, import, and drag, and disables the phase select.
- Tests: `test/canvas-page.test.tsx:215` drives a fake session to `stopped`.
- Constraining ADRs: ADR-0062 (sign-out failure), ADR-0066 (stopped status), ADR-0014 (roles and the viewer read-only page).
- Backlog: empty.
- Repo instructions: none.
