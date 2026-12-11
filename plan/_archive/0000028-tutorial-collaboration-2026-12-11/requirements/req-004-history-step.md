---
title: "Requirement: REQ-004 - History step"
summary: "Opening History completes the history step."
status: "active"
version: "0.19.0"
---
# Requirement: REQ-004 - History step

**Feature:** 0000028-tutorial-collaboration
**Source:** US-004
**Priority:** must-have

## User Story

As a learner, I open the edit history, so that I learn who changed what.

## Functional Requirements
- Component: canvas-web.
- `HistoryPanel` takes an optional `onOpen` callback. It calls it each time the panel opens.
- The page records a `history-opened` event.
- `history` passes on one `history-opened` event since the step began.

## Acceptance Criteria
- [ ] AC-1: Opening History completes the step
  - Given the learner at `history`
  - When they open **History**
  - Then the panel shows "Step complete"
- [ ] AC-2: Closing History adds no event
  - Given an open History panel
  - When the learner closes it
  - Then `onOpen` does not run

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the history panel callback
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: an unmet check keeps the step open
- [ ] Logging policy: raw value not logged
