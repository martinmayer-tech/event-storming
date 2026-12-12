---
title: "Scope - Catch-up token"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.31"
---
# Scope - Catch-up token

**Feature:** 0000076-catch-up-token
**Version:** 0.24.31

## In Scope

- The token getter of the five REST clients and its wiring in `main.tsx` (REQ-001, ADR-0092).
- Their tests and docs.

## Out of Scope

- A retry after a 401.
- The silent catch-up errors in the Chat and History panels.

## Deferred

- None.
