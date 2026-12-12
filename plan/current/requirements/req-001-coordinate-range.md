---
title: "Requirement: REQ-001 - Coordinate range"
summary: "Every sticky input path refuses a coordinate past 1e8, which the view can centre at any scale."
status: "active"
version: "0.16.2"
---
# Requirement: REQ-001 - Coordinate range

**Feature:** 0000064-far-sticky-centre
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, every new or moved sticky stays where the view can centre it.

## Functional Requirements
- Component: board-model (ADR-0080).
- board-model exports `MAX_COORDINATE`, 1e8.
- `addSticky` and `updateSticky` throw a RangeError for x or y past the range.
- `parseStickyInput` and `parseStickyPatch` throw `StickyInputError`, so REST answers 400 `invalid-sticky`.
- `parseCanvasJson` throws `CanvasJsonError`, so an import fails whole.
- The stored-document check keeps finite only, so a canvas that already holds a far sticky keeps syncing.

## Acceptance Criteria
- [ ] AC-1: The model refuses a far coordinate
  - Given a canvas
  - When a caller adds or moves a sticky to x 100,000,001
  - Then the call throws and the canvas stays as it was
  - But x 100,000,000 passes
- [ ] AC-2: REST refuses a far coordinate
  - Given an editor's token
  - When the editor posts a sticky with y -100,000,001
  - Then the route answers 400 `invalid-sticky`
- [ ] AC-3: Import refuses a far coordinate
  - Given a canvas file with one sticky at x 1e9
  - When the file imports
  - Then the import fails with a message that names the sticky's x, and adds nothing

## Dependencies
- None

## Input Validation

- [ ] Input source: sticky writes from the page, REST, MCP, and canvas files
- [ ] Allowed character pattern: a finite number from -1e8 to 1e8
- [ ] maximum length: not applicable
- [ ] Failure behaviour: RangeError, 400 `invalid-sticky`, or `CanvasJsonError`
- [ ] Logging policy: unchanged
