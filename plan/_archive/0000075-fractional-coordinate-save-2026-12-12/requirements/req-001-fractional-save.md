---
title: "Requirement: REQ-001 - Fractional save"
summary: "The Edit form saves a sticky whose x or y holds a fraction."
status: "active"
version: "0.24.24"
---
# Requirement: REQ-001 - Fractional save

**Feature:** 0000075-fractional-coordinate-save
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, a sticky dragged at any zoom saves from the Edit form.

## Functional Requirements
- Component: canvas-web (ADR-0091).
- The X and Y inputs take any finite number in range, fractions included.
- The range check of ADR-0080 still applies.

## Acceptance Criteria
- [ ] AC-1: A fractional position saves
  - Given a sticky at x 123.5
  - When the facilitator changes its text and clicks **Save**
  - Then the form passes the browser's checks
  - And the sticky holds the new text at x 123.5

## Dependencies
- None

## Input Validation

- [ ] Input source: the X and Y number inputs
- [ ] Allowed character pattern: a finite number
- [ ] maximum length: 100,000,000 either way (ADR-0080)
- [ ] Failure behaviour: **Save** stays disabled
- [ ] Logging policy: unchanged
