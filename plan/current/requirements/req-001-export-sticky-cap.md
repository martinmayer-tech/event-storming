---
title: "Requirement: REQ-001 - Export sticky cap"
summary: "The canvas file parser takes any sticky count under the file cap."
status: "active"
version: "0.16.6"
---
# Requirement: REQ-001 - Export sticky cap

**Feature:** 0000096-export-sticky-cap
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I import any export of a canvas, however many stickies it holds.

## Functional Requirements
- Component: board-model (ADR-0112).
- `parseCanvasJson` drops the 10,000 sticky cap. The 5 MB file cap stays.
- `MAX_IMPORT_STICKIES` leaves the board-model interface.

## Acceptance Criteria
- [ ] AC-1: Large export round trip
  - Given a canvas of 10,001 stickies
  - When its export goes through `parseCanvasJson` and `importCanvas` into an empty canvas
  - Then the new canvas holds all 10,001 stickies
  - And a file over the size cap still fails

## Dependencies
- None

## Input Validation

- [ ] Input source: canvas files
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 5,242,880 characters per file, with no sticky count cap
- [ ] Failure behaviour: unchanged, `CanvasJsonError` and 400 `invalid-canvas-file`
- [ ] Logging policy: unchanged
