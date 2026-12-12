---
title: "Requirement: REQ-001 - Undo restored id"
summary: "One undo answers the id of the sticky it restored, read from the popped stack item."
status: "active"
version: "0.24.17"
---
# Requirement: REQ-001 - Undo restored id

**Feature:** 0000062-undo-delete-one-step
**Source:** US-001
**Priority:** must-have

## User Story

As an editor, one undo announces and focuses the sticky it restored, even after a deleted sticky came back.

## Functional Requirements
- Component: canvas-web (ADR-0078).
- `remove` stores the sticky id in the meta of the stack item it adds.
- `undo` answers the id from the stack item that Y.UndoManager popped and applied.
- The `ids` array goes, so no later undo answers a stale id.

## Acceptance Criteria
- [ ] AC-1: Undo names the sticky it restored
  - Given an editor deleted sticky A, then sticky B
  - And sticky B came back from another origin, such as an import
  - When the editor presses Ctrl+Z once
  - Then sticky A comes back
  - And the live region reads "Restored" with sticky A's kind and text
- [ ] AC-2: The next undo stays in step
  - Given the state after AC-1
  - When the editor deletes sticky A again and presses Ctrl+Z
  - Then sticky A comes back and the live region names sticky A

## Dependencies
- None

## Input Validation

- [ ] Input source: the editor's own delete and undo actions
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: an undo with no restored id answers null and announces nothing
- [ ] Logging policy: unchanged
