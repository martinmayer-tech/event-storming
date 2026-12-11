---
title: "Requirement: REQ-003 - Technology note step"
summary: "A step completes when a sticky gains a technology note. The snapshot holds a flag, never the text."
status: "active"
version: "0.18.0"
---
# Requirement: REQ-003 - Technology note step

**Feature:** 0000027-tutorial-eventstorming
**Source:** US-003
**Priority:** must-have

## User Story

As an architect, I attach a technology note to a sticky, so that the map records how the system works.

## Functional Requirements
- Component: canvas-web.
- `SnapshotSticky` gains `note: boolean`, true when the sticky holds a note.
- `notedStickies(current, start)` counts stickies with a note that had none, or did not exist, at the start.
- `technology-notes` (section "Technology") needs one. Its body explains the **Edit** form and its Technology note field.

## Acceptance Criteria
- [ ] AC-1: The snapshot flags notes without text
  - Given a sticky with the note "PostgreSQL 16 secret"
  - When the engine takes a snapshot
  - Then the sticky shows `note: true`, and the snapshot holds no note text
- [ ] AC-2: A new note completes the step
  - Given a start snapshot with one noted sticky and one plain sticky
  - When the plain sticky gains a note
  - Then the check passes, and it failed before the edit

## Dependencies
- REQ-002: the step order

## Input Validation

- [ ] Input source: the session Yjs document
- [ ] Allowed character pattern: not applicable, only a flag
- [ ] maximum length: not applicable
- [ ] Failure behaviour: a missing flag in a stored snapshot reads as false
- [ ] Logging policy: raw value not logged
