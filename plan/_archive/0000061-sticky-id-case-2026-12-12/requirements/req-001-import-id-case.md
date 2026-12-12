---
title: "Requirement: REQ-001 - Import id case"
summary: "An import stores lower-case sticky ids and treats case variants as one id."
status: "active"
version: "0.16.1"
---
# Requirement: REQ-001 - Import id case

**Feature:** 0000061-sticky-id-case
**Source:** US-001
**Priority:** must-have

## User Story

As a person who imports a canvas file, I get one sticky per id whatever its case.

## Functional Requirements
- Component: board-model (ADR-0077).
- `parseCanvasJson` lowercases each sticky id after the UUID check.
- A file that holds two ids differing only in case fails with "duplicate sticky id".
- `importCanvas` skips a sticky when the canvas holds its id in any case.

## Acceptance Criteria
- [ ] AC-1: Ids import in lower case
  - Given a file with the id `0B0E…` in upper case
  - When the file imports
  - Then the canvas holds the sticky under the lower-case id
- [ ] AC-2: Case variants count as one id
  - Given a canvas that holds a sticky under an upper-case key
  - When a file with the same id in lower case imports
  - Then the import skips it
  - And a file with both cases of one id fails as a duplicate

## Dependencies
- None

## Input Validation

- [ ] Input source: the canvas file
- [ ] Allowed character pattern: a UUID in either case
- [ ] maximum length: unchanged
- [ ] Failure behaviour: `CanvasJsonError` with "duplicate sticky id"
- [ ] Logging policy: unchanged
