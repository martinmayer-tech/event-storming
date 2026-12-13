---
title: "Discovery - 0000112-health-other-methods"
summary: "Raw findings before the self-check for other methods on the health route."
---
# Discovery - 0000112-health-other-methods

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000111 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #113 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.66`. sync-server `0.18.24`.
- `src/sync-server/src/index.ts:203-208` answers only `GET /health`. Any other method passes to the next handler and reaches the Hocuspocus default answer.
- `src/sync-server/docs/openapi.yaml:34` states that a known path called with another method returns 404 `not-found`. `/health` defines only `get`.
- A probe (hunt pass 13, `status.mts`) sent POST, HEAD, and OPTIONS to `/health`. Each got 200 `text/plain` "Welcome to Hocuspocus!".
- The Docker Compose health checks call Keycloak, not this route. No caller uses another method on `/health`.
- Backlog: empty.
- Repo instructions: none.
