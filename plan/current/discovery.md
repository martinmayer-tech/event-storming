---
title: "Discovery - 0000153-team-roles"
summary: "Raw findings before the self-check for Team roles and the team API."
---
# Discovery - 0000153-team-roles

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000153-team-roles` at `origin/main` after PR #165 |
| Skills inbox | `empty` |
| Track | `standard` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.103`.
- Keycloak holds every person. The sync server knows a person only by the subject in the token.
- Canvas roles live in PostgreSQL: owner, editor, and viewer. Only the owner shares a canvas now.
- `add-user.sh` and `remove-user.sh` call `kcadm` inside the Keycloak container. The app has no team roles.
- The server realm imports once, on the first start. A realm that exists keeps its settings.
- Keycloak gives each client a service account. The `realm-management` roles `manage-users`, `view-users`, and `query-users` let it manage people.
- Keycloak sends set-password mail with `execute-actions-email`. It needs SMTP settings on the realm.
- Backlog: 0000152 waits for a later goal.
- Repo instructions: none.
