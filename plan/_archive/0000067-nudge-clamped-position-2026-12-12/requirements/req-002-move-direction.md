---
title: "Requirement: REQ-002 - Move direction"
summary: "A nudge or drag never moves a sticky against its direction, or on an axis it left alone."
status: "active"
version: "0.24.22"
---
# Requirement: REQ-002 - Move direction

**Feature:** 0000067-nudge-clamped-position
**Source:** US-002
**Priority:** must-have

## User Story

As a participant, a nudge or drag never moves a sticky against its direction, or on the axis I did not move.

## Functional Requirements
- Component: canvas-web (ADR-0083).
- An axis the move leaves alone keeps its value, even past the range.
- An axis whose clamp would go against the move keeps its value.
- `handleMove` writes only the axes that change.

## Acceptance Criteria
- [ ] AC-1: No move against the key
  - Given an older sticky at x 200,000,000 in Move mode
  - When the user presses ArrowRight
  - Then the sticky stays at x 200,000,000
  - But ArrowLeft moves it to x 100,000,000
- [ ] AC-2: No move on the other axis
  - Given an older sticky at y 200,000,000 in Move mode
  - When the user presses ArrowRight
  - Then x grows by 10 and y stays at 200,000,000

## Dependencies
- None

## Input Validation

- [ ] Input source: arrow keys in Move mode and drags
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: no write on an axis that would go the wrong way
- [ ] Logging policy: unchanged
