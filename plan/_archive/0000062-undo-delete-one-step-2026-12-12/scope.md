---
title: "Scope - Undo delete one step"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.17"
---
# Scope - Undo delete one step

**Feature:** 0000062-undo-delete-one-step
**Version:** 0.24.17

## In Scope

- The undo answer in `src/canvas-web/src/deleteUndo.ts` (REQ-001, ADR-0078).
- Its tests and docs.

## Out of Scope

- How Y.UndoManager skips a stack item whose undo changes nothing. That stays as Yjs sets it.
- Redo of a delete, which the page does not offer.

## Deferred

- None.
