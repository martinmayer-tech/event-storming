---
title: "Requirement: REQ-001 - Undo sticky delete"
summary: "An editor undoes their own sticky delete with a button or Ctrl or Cmd+Z, and the sticky returns whole."
status: "active"
version: "0.24.0"
---
# Requirement: REQ-001 - Undo sticky delete

**Feature:** 0000041-undo-sticky-delete
**Source:** US-001
**Priority:** must-have

## User Story

As an editor, I undo my own sticky delete. A slip then costs nothing.

## Functional Requirements
- Component: canvas-web.
- `deleteUndo.ts` deletes a sticky in a transaction with its own origin. A `Y.UndoManager` on the `stickies` root tracks only that origin, one delete per step.
- After a delete, the live region reads "Deleted {kind name}: {text}". An **Undo delete** button shows while the stack holds a delete.
- **Undo delete**, or Ctrl+Z or Cmd+Z with focus outside an input, a textarea, a select, or editable text, restores the latest delete.
- After a restore, the live region reads "Restored {kind name}: {text}", and focus moves to the sticky's **Edit** button.
- A viewer sees no **Undo delete**, and the keys do nothing.
- Edits, moves, and other people's changes never enter the stack.

## Acceptance Criteria
- [ ] AC-1: Undo delete restores the sticky
  - Given an editor who deleted a sticky with a note
  - When they press **Undo delete**
  - Then the sticky returns with its id, kind, text, note, and position
  - And focus moves to its **Edit** button, and the live region names it
- [ ] AC-2: The keys undo outside a text field
  - Given two deletes
  - When the editor presses Ctrl+Z twice with focus on the page
  - Then both stickies return, latest first
  - But Ctrl+Z in the **Sticky text** box restores nothing
- [ ] AC-3: Only the person's own deletes undo
  - Given a sticky that another client deleted, and a local move
  - When the editor presses **Undo delete** or Ctrl+Z
  - Then nothing changes, and the button does not show

## Dependencies
- None

## Input Validation

- [ ] Input source: the page's own deletes
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: an empty stack does nothing
- [ ] Logging policy: raw value not logged
