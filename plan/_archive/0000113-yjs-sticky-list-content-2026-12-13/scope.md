---
title: "Scope - Yjs sticky list content"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.68"
---
# Scope - Yjs sticky list content

**Feature:** 0000113-yjs-sticky-list-content
**Version:** 0.24.68

## In Scope

- The schema check, its tests, a sync-server test, and the contract (REQ-001, ADR-0129).

## Out of Scope

- Canvases that already hold such content. They load as they are, and the next edit to that sticky fails the check.

## Deferred

- None.
