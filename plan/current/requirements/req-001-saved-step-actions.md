---
title: "Requirement: REQ-001 - Saved step actions"
summary: "Progress saves the event names of the current step and the heard state."
status: "active"
version: "0.22.0"
---
# Requirement: REQ-001 - Saved step actions

**Feature:** 0000031-tutorial-reload-events
**Source:** US-001
**Priority:** must-have

## User Story

As a learner, I reload the page after an action, so that the step I finished stays finished.

## Functional Requirements
- Component: canvas-web, with a browser test in e2e.
- `TutorialProgress` gains `events: TutorialEvent[]` and `heard: boolean`. The store writes version 3.
- `events` holds each distinct event name since the step began, in first-seen order, at most one of each.
- The panel activity reads the stored names plus the page events since the step began.
- The panel activity reads `heard` as true when the prop or the record holds true.
- The panel saves when a new event name or the heard state arrives, and on each step change.
- A step change empties `events` and keeps `heard`.

## Acceptance Criteria
- [ ] AC-1: Events and heard round-trip
  - Given a store that saved `events: ["history-opened"]` and `heard: true`
  - When a new store for the same subject and canvas loads
  - Then it returns the same events and heard state
- [ ] AC-2: The panel restores a finished step
  - Given the learner at the history step opened **History**
  - When the panel mounts again from the saved progress with no page events
  - Then the panel shows "Step complete"
  - And a step change saves `events: []` with `heard` kept
- [ ] AC-3: A reload in the browser keeps the step complete
  - Given the learner at the history step in Chromium opened **History**
  - When the page reloads and the learner opens **Tutorial**
  - Then the step shows "Step complete" within 1 s

## Dependencies
- None

## Input Validation

- [ ] Input source: localStorage, which a script on the page can change
- [ ] Allowed character pattern: each event must equal a known `TutorialEvent` name
- [ ] maximum length: 3 names, one of each
- [ ] Failure behaviour: unknown names drop. A non-array or non-boolean value loads as empty or false.
- [ ] Logging policy: raw value not logged
