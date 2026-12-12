---
title: "Requirement: REQ-001 - Import status in the accessibility tree"
summary: "The import status line stays in the accessibility tree from the first render, so screen readers announce each result."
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
- `CanvasJsonControls` renders the role `status` line with no `hidden` attribute (ADR-0072).
- Before any import the line holds no text. An import result changes only its text.

## Acceptance Criteria
- [ ] AC-1: The line waits in the tree
  - Given the Canvas file group before any import
  - When a screen reader reads the page
  - Then it finds an empty role `status` line with no `hidden` attribute
- [ ] AC-2: A result changes the text of the same line
  - Given the empty status line
  - When an import succeeds
  - Then the same element holds "Imported {n} stickies. Skipped {m}."

## Dependencies
- None

## Input Validation

- [ ] Input source: the canvas JSON file, unchanged
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed import empties the status line and shows the alert
- [ ] Logging policy: unchanged
