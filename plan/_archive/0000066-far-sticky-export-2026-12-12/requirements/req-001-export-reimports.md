---
title: "Requirement: REQ-001 - Export re-imports"
summary: "An export clamps each coordinate into the range, so the file imports again in full."
status: "active"
version: "0.16.3"
---
# Requirement: REQ-001 - Export re-imports

**Feature:** 0000066-far-sticky-export
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, every canvas file I export imports again in full.

## Functional Requirements
- Component: board-model (ADR-0082).
- `exportCanvas` clamps x and y into -1e8 to 1e8.
- The document keeps the stored coordinates.

## Acceptance Criteria
- [ ] AC-1: The export holds the clamped position
  - Given a canvas that holds a sticky at x 2e8 and y -3e8
  - When the canvas exports
  - Then the file holds x 100,000,000 and y -100,000,000
  - And the document still holds x 2e8 and y -3e8
- [ ] AC-2: The file imports in full
  - Given that file
  - When it imports into an empty canvas
  - Then every sticky arrives, the far one at the range edge

## Dependencies
- None

## Input Validation

- [ ] Input source: the stored canvas document
- [ ] Allowed character pattern: a finite number
- [ ] maximum length: not applicable
- [ ] Failure behaviour: none. The clamp always succeeds.
- [ ] Logging policy: unchanged
