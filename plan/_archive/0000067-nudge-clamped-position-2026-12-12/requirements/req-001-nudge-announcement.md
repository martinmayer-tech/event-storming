---
title: "Requirement: REQ-001 - Nudge announcement"
summary: "The live region reads the position a nudge wrote, not the position the key asked for."
status: "active"
version: "0.24.22"
---
# Requirement: REQ-001 - Nudge announcement

**Feature:** 0000067-nudge-clamped-position
**Source:** US-001
**Priority:** must-have

## User Story

As a keyboard user, the live region reads where the sticky ends up after each nudge.

## Functional Requirements
- Component: canvas-web (ADR-0083).
- `handleMove` returns the position it wrote, or the unchanged position.
- The nudge announces that position.

## Acceptance Criteria
- [ ] AC-1: The edge nudge reads the edge
  - Given a sticky at x 100,000,000 in Move mode
  - When the user presses ArrowRight
  - Then the sticky stays at x 100,000,000
  - And the live region reads x 100000000

## Dependencies
- None

## Input Validation

- [ ] Input source: arrow keys in Move mode
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: none
- [ ] Logging policy: unchanged
