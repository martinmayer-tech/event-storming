---
title: "Requirement: REQ-004 - Saved progress"
summary: "Tutorial progress lives in localStorage per subject and canvas, and sign-out clears it."
status: "active"
version: "0.17.0"
---
# Requirement: REQ-004 - Saved progress

**Feature:** 0000026-tutorial-engine
**Source:** US-004
**Priority:** must-have

## User Story

As a learner, I reload the page and keep my step, so that an interruption costs no work.

## Functional Requirements
- Component: canvas-web, `src/tutorialProgress.ts`.
- `createTutorialProgress(subject, canvasId, storage?)` returns `load()`, `save(progress)`, and `clear()`.
- The key is `event-storming:tutorial:{subject}:{canvasId}`. The value is JSON `{ version: 1, step, start }`.
- `load()` returns null for a missing, malformed, or out-of-range value.
- `clearAllTutorialProgress(storage?)` removes every key that starts with `event-storming:tutorial:`. `main.tsx` calls it in the sign-out `clearCopies` step.
- A storage that throws, or no storage, makes every call a no-op. The tutorial then runs without saved progress.
- With no subject, the page keeps progress in memory only.

## Acceptance Criteria
- [ ] AC-1: Progress survives a reload
  - Given a saved step 4 with its start snapshot
  - When a new progress store for the same subject and canvas loads
  - Then it returns step 4 and the same start snapshot
- [ ] AC-2: Bad values and broken storage are safe
  - Given a stored value of bad JSON, of a step out of range, or a storage that throws
  - When the store loads or saves
  - Then load returns null and no call throws
- [ ] AC-3: Sign-out clears every tutorial key
  - Given tutorial keys for two canvases and one unrelated key
  - When `clearAllTutorialProgress` runs
  - Then both tutorial keys are gone and the unrelated key stays

## Dependencies
- REQ-001: the snapshot shape

## Input Validation

- [ ] Input source: browser localStorage
- [ ] Allowed character pattern: JSON with numbers and sticky ids
- [ ] maximum length: one start snapshot, at most one entry per sticky
- [ ] Failure behaviour: a value that fails the shape check loads as null
- [ ] Logging policy: raw value not logged
