---
title: "Requirement: REQ-001 - Trimmed server record"
summary: "A progress record over 256 KiB reaches the server with an empty start snapshot and a trimmed flag."
status: "active"
version: "0.23.2"
---
# Requirement: REQ-001 - Trimmed server record

**Feature:** 0000036-tutorial-progress-snapshot-size
**Source:** US-001
**Priority:** must-have

## User Story

As a learner on a large canvas, my tutorial step follows me to another browser, so that board size never stops my progress.

## Functional Requirements
- Component: canvas-web.
- `createSyncedTutorialProgress` measures the UTF-8 size of each record before it sends it.
- Over 262,144 bytes, it sends `start` as `{phase, stickies: [], trimmed: true}`. The step id, events, and heard state stay.
- The browser copy keeps the full start snapshot.
- `parseProgressRecord` reads `start.trimmed: true` into `startTrimmed: true` on the progress.

## Acceptance Criteria
- [ ] AC-1: A large record goes trimmed
  - Given progress with a start snapshot of 3,000 stickies
  - When the writer saves it
  - Then the server gets a body under 262,144 bytes with no start stickies, the flag, and the same step, events, and heard state
- [ ] AC-2: A small record goes whole
  - Given progress with a start snapshot of 10 stickies
  - When the writer saves it
  - Then the server gets the full start snapshot and no flag

## Dependencies
- None

## Input Validation

- [ ] Input source: the stored record, browser or server copy
- [ ] Allowed character pattern: as `parseProgressRecord` checks today
- [ ] maximum length: 262,144 bytes per server body
- [ ] Failure behaviour: a bad record loads as no progress, as today
- [ ] Logging policy: raw value not logged
