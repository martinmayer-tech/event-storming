---
title: "Discovery - 0000156-team-mail"
summary: "Raw findings before the self-check for Team mail and server set-up."
---
# Discovery - 0000156-team-mail

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000156-team-mail` at `origin/main` after PR #168 |
| Skills inbox | `empty` |
| Track | `standard` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.25.0`.
- Keycloak sends the set-up email only when the realm holds SMTP settings. Neither realm holds them, so `mailSent` reads false.
- The test realm holds the team roles and the `sync-server-team` client. The server realm in `deploy/server/realm` holds neither.
- Keycloak imports a realm once, on the first start. The live server imported its realm before 0000153, so it needs a script.
- `setup.sh` writes four secrets and no `TEAM_CLIENT_SECRET`. It refuses to run twice.
- `compose.server.yml` sets no `KEYCLOAK_URL`, so the sync server would call Keycloak through the public address.
- `add-user.sh` shows the pattern for `kcadm`: it runs inside the `identity` container and reads secrets from its input.
- CI starts Keycloak with `docker compose up -d --wait keycloak`. A `depends_on` brings Mailpit up with it.
- The production rehearsal runs the server files and the scripts of `deploy/server` in CI.
- Backlog: 0000152 waits for a later goal.
- Repo instructions: none.
