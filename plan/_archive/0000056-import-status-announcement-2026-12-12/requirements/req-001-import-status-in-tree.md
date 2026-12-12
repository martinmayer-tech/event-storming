---
title: "Requirement: REQ-001 - Import status in the accessibility tree"
summary: "A live region waits in the Canvas file group from the first render, so screen readers announce each import result."
status: "active"
version: "0.24.11"
---
# Requirement: REQ-001 - Import status in the accessibility tree

**Feature:** 0000056-import-status-announcement
**Source:** US-001
**Priority:** must-have

## User Story

As a screen reader user, I hear the result of each import, so I know what the import added.

## Functional Requirements
- Component: canvas-web.
- `CanvasJsonControls` renders an empty `aria-live="polite"` region from the first render, with no `hidden` attribute (ADR-0072).
- An import result adds the role `status` line inside that region. At rest the page keeps one role `status` element, the connection line.

## Acceptance Criteria
- [ ] AC-1: The live region waits in the tree
  - Given the Canvas file group before any import
  - When a screen reader reads the page
  - Then it finds an empty live region with no `hidden` attribute
- [ ] AC-2: A result lands inside the same region
  - Given the empty live region
  - When an import succeeds
  - Then a role `status` line inside that region holds "Imported {n} stickies. Skipped {m}."

## Dependencies
- None

## Input Validation

- [ ] Input source: the canvas JSON file, unchanged
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed import empties the live region and shows the alert
- [ ] Logging policy: unchanged
