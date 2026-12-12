---
title: "Scope - Owner email refresh"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.24"
---
# Scope - Owner email refresh

**Feature:** 0000069-owner-email-refresh
**Version:** 0.24.24

## In Scope

- The self-invite refusal in the invite route (REQ-001, ADR-0085).
- The member email refresh in `resolveRole` and the length guard (REQ-002).
- Their tests and docs.

## Out of Scope

- Email uniqueness across members. Keycloak keeps one account per email.

## Deferred

- None.
