---
title: "Scope - Undo sticky delete"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.0"
---
# Scope - Undo sticky delete

**Feature:** 0000041-undo-sticky-delete
**Version:** 0.24.0

## In Scope

- Undo of the person's own sticky deletes, by button and by keys, with announcements (REQ-001, ADR-0056).

## Out of Scope

- Undo of edits, moves, adds, phase changes, or imports.
- Redo.
- Undo of another person's delete.
- An undo stack that survives a reload.

## Deferred

- None.
