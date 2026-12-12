---
title: "Requirement: REQ-001 - Export case-variant ids"
summary: "Every export imports again, also with case-variant sticky ids."
status: "active"
version: "0.16.4"
---
# Requirement: REQ-001 - Export case-variant ids

**Feature:** 0000088-export-case-variant-ids
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas member, I can import every file that export gives me.

## Functional Requirements
- Component: board-model (ADR-0104).
- `exportCanvas` writes the first sticky per case-folded id, in `listStickies` order.
- It writes no later case variant of that id.

## Acceptance Criteria
- [ ] AC-1: Case-variant pair
  - Given a canvas that holds a sticky under an upper-case id and another under the same id in lower case
  - When the canvas exports and the file imports into an empty canvas
  - Then the import succeeds with 1 sticky, the first one in `listStickies` order
- [ ] AC-2: Distinct ids
  - Given a canvas with stickies whose ids differ beyond case
  - When the canvas exports
  - Then the file holds every sticky

## Dependencies
- None

## Input Validation

- [ ] Input source: the live canvas document
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: export omits a later case variant
- [ ] Logging policy: unchanged
