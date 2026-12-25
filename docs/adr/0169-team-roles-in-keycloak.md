---
title: "ADR 0169: Team roles in Keycloak"
summary: "Keycloak realm roles hold the Owner and Admin team roles, and the sync server manages people through a service account."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0169 - Team roles in Keycloak

**Feature:** 0000153-team-roles
**Decided by:** agent
**Date:** 2026-12-25T02:10:15Z

## Context

The human wants Owners and Admins to manage the people of one team. Keycloak already holds every person. The canvas roles in PostgreSQL stay separate, and team roles give no access to boards.

## Decision

- Two realm roles hold the team roles: `team-owner` and `team-admin`. Every other enabled person is a Member.
- A confidential client, `sync-server-team`, has a service account with `manage-users`, `view-users`, `query-users`, and `view-realm`. The sync server calls the Keycloak admin API with it. Keycloak needs `view-realm` to list the people in a role and to read a role.
- The team API lives under `/api/v1/team`. It reads the caller's team role from Keycloak on every call, so a change applies at once.
- Owners manage everyone. Admins manage Members only, and give no team role. The team always keeps one enabled Owner.
- Removal disables the account, ends its sessions, and revokes the agent tokens that the person created. An inheritor takes over every board the person owned. The person leaves every other board.
- A new person gets a Keycloak email that asks them to verify the address and set a password.
- Without a client secret, the team API answers 503 `team-unavailable`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Team roles in PostgreSQL | One store for every role | Two lists of people that can drift apart | Keycloak already holds the people |
| Roles from the access token | No call to Keycloak | A change waits up to five minutes for a fresh token | A removed Admin could still act |
| Delete the account | No disabled accounts remain | A mistake can't be undone | The human chose disable |

## Consequences

**Positive:**
- A change of role or a removal applies on the next call.
- The same API serves the admin centre page and any script.

**Negative:**
- The sync server holds a secret that can change any person in the realm.
- A server realm imported before this change needs a script that adds the roles and the client.
