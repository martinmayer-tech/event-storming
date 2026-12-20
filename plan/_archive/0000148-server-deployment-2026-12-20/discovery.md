---
title: "Discovery - 0000148-server-deployment"
summary: "Raw findings before the self-check for Deployment files for one server."
---
# Discovery - 0000148-server-deployment

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000148-server-deployment` at `origin/main` after PR #155 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.99`.
- The sync server reads `email_verified`, so a person who changes their address loses the invites until someone verifies it.
- Keycloak fills `${...}` values of the environment into a realm file at import.
- The whole stack peaked at about 780 MB of memory in a rehearsal.
- The usability plan told the moderator to use `docker compose up`, which listens on the local machine only.
- Backlog: pulled in 0000148. The other entries serve later rows.
- Repo instructions: none.
