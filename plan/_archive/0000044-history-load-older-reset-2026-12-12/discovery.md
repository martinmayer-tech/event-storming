---
title: "Discovery - 0000044-history-load-older-reset"
summary: "Raw findings before the self-check for the History load older reset."
---
# Discovery - 0000044-history-load-older-reset

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000043 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `96dfa6c` after PR #45 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.1`, under `max-component-version`. `canvas-web` is at `0.24.1`.
- `HistoryPanel.tsx` stays mounted while closed. Its state lives across each close and open.
- `loadOlder` sets `loadingOlder` to true. Both of its callbacks return early when the generation changed, before they reset `loadingOlder`.
- The open effect resets the state, entries, cursor, and older failure, but not `loadingOlder`.
- A close during an older page load therefore leaves **Load older** disabled on every later open, until a reload.
- Tests: `src/canvas-web/test/history-panel.test.tsx`.
- Constraining ADRs: ADR-0023 (history) and ADR-0025 (keyboard access).
- Backlog: empty.
- Repo instructions: none.
