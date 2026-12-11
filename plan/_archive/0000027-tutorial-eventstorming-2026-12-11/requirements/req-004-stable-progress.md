---
title: "Requirement: REQ-004 - Stable saved progress"
summary: "Progress version 2 stores the step id, and version 1 maps through the six original ids."
status: "active"
version: "0.18.0"
---
# Requirement: REQ-004 - Stable saved progress

**Feature:** 0000027-tutorial-eventstorming
**Source:** US-004
**Priority:** must-have

## User Story

As a learner, I keep my place when the tutorial gains steps, so that an update costs no work.

## Functional Requirements
- Component: canvas-web, `src/tutorialProgress.ts`.
- `TutorialProgress` becomes `{ stepId, start }`. `save` writes `{ version: 2, stepId, start }`.
- `load` reads version 2 by id. It reads version 1 by mapping the index through `welcome`, `big-picture`, `first-event`, `chaotic-exploration`, `timeline`, and `finish`.
- An id not in `TUTORIAL_STEPS` loads as null.
- A stored sticky with no `note` field reads as `note: false`.
- `TutorialPanel` keeps the step id and derives the index.

## Acceptance Criteria
- [ ] AC-1: Version 2 round trip
  - Given a saved step `commands` with a start snapshot
  - When a new store loads
  - Then it returns `commands` and the same snapshot
- [ ] AC-2: Version 1 maps to the same step
  - Given a stored version 1 value at index 5 with stickies that lack `note`
  - When the store loads
  - Then it returns `finish`, and each sticky reads `note: false`
- [ ] AC-3: Unknown ids load as null
  - Given a stored version 2 value with step id `nope`
  - When the store loads
  - Then it returns null

## Dependencies
- REQ-003: the note flag

## Input Validation

- [ ] Input source: browser localStorage
- [ ] Allowed character pattern: a step id from `TUTORIAL_STEPS`
- [ ] maximum length: one start snapshot
- [ ] Failure behaviour: a value that fails the check loads as null
- [ ] Logging policy: raw value not logged
