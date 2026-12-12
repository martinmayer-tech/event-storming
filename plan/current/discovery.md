---
title: "Discovery - 0000050-stopped-session-status"
summary: "Raw findings before the self-check for the stopped session status."
---
# Discovery - 0000050-stopped-session-status

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000049 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `3ec46c1` after PR #51 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.5`. `canvas-web` is at `0.24.5`.
- Sign-out stops the session first (`signOutInOrder` in `localStore.ts`). `destroy` in `session.ts` clears the status listeners, then stops the provider.
- The page keeps its last status. After a failed sign-out, the 0000046 browser check saw "Connected" beside the alert.
- `ConnectionStatus` holds `connected`, `reconnecting`, and `offline`. `CanvasPage.tsx` maps each to a label and a `status-{state}` class.
- `refresh` in `session.ts` can still run after `destroy`, because the provider reports its own close.
- Tests: `src/canvas-web/test/link-state.test.ts` drives a stub provider. `canvas-page.test.tsx` drives a fake session.
- Constraining ADRs: ADR-0016 (reconnect and token renewal), ADR-0062 (sign-out failure).
- Backlog: empty.
- Repo instructions: none.
