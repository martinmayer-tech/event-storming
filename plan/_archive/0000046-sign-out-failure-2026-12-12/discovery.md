---
title: "Discovery - 0000046-sign-out-failure"
summary: "Raw findings before the self-check for the sign-out failure message."
---
# Discovery - 0000046-sign-out-failure

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000045 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `9c6864e` after PR #47 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.3`, under `max-component-version`. `canvas-web` is at `0.24.3`.
- `UserMenu.tsx:12` calls `void session.signOut()` with no catch and no pending state.
- `signOutInOrder` in `localStore.ts` stops the session, closes the store, clears local copies, then calls `signoutRedirect`.
- If a step rejects, the promise rejection goes unhandled. The person stays on the page with no message.
- A second press runs every step again. Each step tolerates a repeat: `close` swallows its own error.
- A press during a slow sign-out starts a second run at once.
- Tests: `src/canvas-web/test/auth.test.tsx` renders `UserMenu` with a fake OIDC client.
- Constraining ADRs: ADR-0013 (sign-in), ADR-0017 (local copies), ADR-0025 (keyboard access).
- Backlog: empty.
- Repo instructions: none.
