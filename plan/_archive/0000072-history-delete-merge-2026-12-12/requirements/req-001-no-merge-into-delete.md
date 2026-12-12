---
title: "Requirement: REQ-001 - No merge into a delete"
summary: "An update after a delete gets its own history entry."
status: "active"
version: "0.18.11"
---
# Requirement: REQ-001 - No merge into a delete

**Feature:** 0000072-history-delete-merge
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, an edit after a delete shows as its own history entry.

## Functional Requirements
- Component: sync-server (ADR-0088).
- The recorder keeps the action of each actor's last entry per sticky.
- An update merges only into an add or an update.

## Acceptance Criteria
- [ ] AC-1: The delete entry stays as it was
  - Given ada deletes a sticky that another actor then restores with the same id
  - When ada changes its text within 5 s of the delete
  - Then history holds an update by ada with the new text
  - And the delete entry keeps its old excerpt and time

## Dependencies
- None

## Input Validation

- [ ] Input source: Yjs transactions on the sticky map
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: unchanged
