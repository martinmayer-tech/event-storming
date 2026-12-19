---
title: "Discovery - 0000136-production-compose-split"
summary: "Raw findings before the self-check for Production Compose without development services."
---
# Discovery - 0000136-production-compose-split

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000136-production-compose-split` at `origin/main` after PR #138 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.87`.
- The README production command layers `deploy/coturn/compose.production.yml` on `docker-compose.yml`.
- The merged result keeps the `keycloak` service in development mode, with the test realm and a default admin password.
- The database password also keeps its default, and the sync server trusts the test realm.
- All those ports bind to `127.0.0.1`, so a reverse proxy on the host is the way in.
- The tests read the Compose files as text. No test reads the merged result.
- Backlog: pulled in 0000136. The other entries serve later rows.
- Repo instructions: none.
