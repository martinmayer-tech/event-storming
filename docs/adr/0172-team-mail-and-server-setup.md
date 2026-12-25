---
title: "ADR 0172: Team mail and server set-up"
summary: "Mailpit takes local mail. On the server, the realm and team-setup.sh add the team client, SMTP settings, and the first Owner."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0172 - Team mail and server set-up

**Feature:** 0000156-team-mail
**Decided by:** agent
**Date:** 2026-12-25T10:16:00Z

## Context

The team API asks Keycloak to email each new person (ADR-0169). Neither realm holds SMTP settings. The server realm also lacks the team roles and the team client. Keycloak imports a realm only on the first start, so a live server needs another way in.

## Decision

- The local stack runs Mailpit. The test realm sends mail to it, and its inbox shows on `127.0.0.1:8025`.
- `setup.sh` writes `TEAM_CLIENT_SECRET` and empty SMTP settings.
- The server realm holds the team roles, the team client, and its service account. Keycloak fills the secret in on import.
- `compose.server.yml` gives Keycloak the secret, and points the sync server at `http://identity:8080`.
- `deploy/server/team-setup.sh <user name>` runs on any server, new or old. It writes a missing secret, then works inside the `identity` container:
  - It adds the team roles, the team client, and the service account roles when missing, and sets the client secret.
  - It sets the SMTP settings when `SMTP_HOST` holds a value.
  - It makes the named person an Owner.
- The script restarts the sync server, so it reads the secret.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| SMTP settings in the realm file | One place for them | A live server never reads the file again | The script must set them anyway |
| A new realm import on the live server | One file holds everything | Keycloak would drop the people of the server | People must stay |

## Consequences

**Positive:**
- A live server gets the team features with one command.
- The script runs again safely, for a new SMTP account or another Owner.

**Negative:**
- Keycloak stores the SMTP password in its database. The backups hold it too.
