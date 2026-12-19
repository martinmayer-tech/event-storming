---
title: "Scope - REST access recheck"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.85"
---
# Scope - REST access recheck

**Feature:** 0000133-rest-access-recheck
**Version:** 0.24.85

## In Scope

- the second access check on every canvas route that reads a body or writes the document, its tests, and the docs (REQ-001, ADR-0149).

## Out of Scope

- The owner routes in `api.ts`, because ownership never moves

## Deferred

- None.
