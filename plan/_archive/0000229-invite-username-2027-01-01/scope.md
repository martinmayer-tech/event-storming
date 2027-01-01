---
title: "Scope - An invited person picks a username"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - An invited person picks a username

**Feature:** 0000229-invite-username
**Version:** 0.63.0

## In Scope

- The set-up page, its routes, and the `account-setup` role (REQ-001, ADR-0233).
- The live username check and the 409 on a race (REQ-002).
- A changed address and the board invites (REQ-003, ADR-0235).
- The username policy, optional names, and names that follow a rename (REQ-004, ADR-0234).
- Both realm files, the user profile file, `team-setup.sh`, `add-user.sh`, and the server guide (REQ-005).

## Out of Scope

- A password field in the app. Keycloak keeps the password page.
- Renames from the app's account page. The Keycloak account console covers them.
- Rewriting stored history or chat names. The views resolve them by subject.
- Running anything on the live server, which only the human reaches.

## Deferred

- Nothing deferred.
