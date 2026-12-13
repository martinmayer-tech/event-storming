---
title: "Scope - Yjs single-value fields"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.66"
---
# Scope - Yjs single-value fields

**Feature:** 0000111-yjs-single-value-fields
**Version:** 0.24.66

## In Scope

- The schema check, its tests, a sync-server test, and the contract (REQ-001, ADR-0127).

## Out of Scope

- Canvases that already hold a multi-value field. They load as they are, and the next edit to that sticky fails the check.

## Deferred

- None.
