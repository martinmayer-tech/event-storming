---
title: "Requirement: REQ-001 - Tutorial engine"
summary: "Pure step checks compare the canvas with its snapshot at step start."
status: "active"
version: "0.17.0"
---
# Requirement: REQ-001 - Tutorial engine

**Feature:** 0000026-tutorial-engine
**Source:** US-001
**Priority:** must-have

## User Story

As a person new to EventStorming, I follow steps that check my canvas work, so that I learn by doing.

## Functional Requirements
- Component: canvas-web, module `src/tutorial.ts`.
- `snapshotCanvas(doc)` returns `{ phase, stickies: [{ id, kind, x, y }] }`. It holds no sticky text.
- A step is `{ id, title, body, check? }`. A step with no check needs **Next** only.
- `isStepComplete(step, current, start)` runs the check over the current snapshot and the snapshot at step start.
- `newStickiesOfKind(current, start, kind)` counts stickies of a kind whose id is absent from the start snapshot.
- `movedSticky(current, start, kind, distance)` is true when a sticky of the kind in both snapshots moved at least the distance.

## Acceptance Criteria
- [ ] AC-1: A snapshot carries no text
  - Given a document with two stickies and the Process Modelling phase
  - When the engine takes a snapshot
  - Then it lists both ids, kinds, and positions, the phase, and no text field
- [ ] AC-2: Earlier stickies do not count
  - Given a start snapshot with three domain events
  - When the current snapshot adds one domain event and one actor
  - Then `newStickiesOfKind` for domain events returns 1
  - And a sticky deleted since the start does not count
- [ ] AC-3: A check over 2,000 stickies stays fast
  - Given start and current snapshots of 2,000 stickies each
  - When the engine checks a step
  - Then the check takes under 10 ms on average over 100 runs

## Dependencies
- None

## Input Validation

- [ ] Input source: the session Yjs document through `listStickies` and `phaseOf`
- [ ] Allowed character pattern: not applicable, the snapshot holds no text
- [ ] maximum length: not applicable
- [ ] Failure behaviour: a missing sticky in either snapshot counts as absent
- [ ] Logging policy: raw value not logged
