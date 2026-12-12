---
title: "Requirement: REQ-002 - Move clamp"
summary: "A drag or nudge on the page keeps the sticky within the coordinate range."
status: "active"
version: "0.24.19"
---
# Requirement: REQ-002 - Move clamp

**Feature:** 0000064-far-sticky-centre
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, every new or moved sticky stays where the view can centre it.

## Functional Requirements
- Component: canvas-web (ADR-0080).
- The page clamps a drag or nudge position into the range before it writes.
- A nudge at the edge writes nothing new and throws nothing.

## Acceptance Criteria
- [ ] AC-1: A nudge stops at the edge
  - Given a sticky at x 100,000,000 in Move mode
  - When the editor presses the right arrow
  - Then the sticky stays at x 100,000,000, and the page shows no error

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: pointer drags and Move mode keys
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the clamp, with no error
- [ ] Logging policy: unchanged
