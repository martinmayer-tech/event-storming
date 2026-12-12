---
title: "Discovery - 0000057-silent-renewal-retry"
summary: "Raw findings before the self-check for the silent renewal retry fix."
---
# Discovery - 0000057-silent-renewal-retry

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000056 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `3bd0f7b` after PR #58 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.11`. `canvas-web` is at `0.24.11`.
- `auth.ts` `renew` turns any failed silent renewal into `RenewalError(!isOnline())`.
- `session.ts` `handleRefusal` keeps the canvas only for an offline `RenewalError`. Any other renewal failure stops the session with `invalid-token`.
- A short identity provider outage while the browser is online therefore ends the canvas. The page shows "Your sign-in has expired."
- `oidc-client-ts` 3.5.0 rejects a refused renewal with an `ErrorResponse`. Its `error` field names the OAuth code, such as `invalid_grant` or `login_required`. A network failure rejects with a plain `Error`.
- The offline path retries on the browser `online` event. No timer retries while the browser stays online.
- Tests: `test/auth.test.tsx`, `test/link-state.test.ts`, and `test/canvas-page.test.tsx` build `RenewalError` values.
- Constraining ADRs: ADR-0013 (OpenID Connect sign-in), ADR-0016 (reconnect and token renewal).
- Backlog: empty.
- Repo instructions: none.
