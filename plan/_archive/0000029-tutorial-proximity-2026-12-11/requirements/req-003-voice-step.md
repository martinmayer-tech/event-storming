---
title: "Requirement: REQ-003 - Voice step"
summary: "Joining voice completes the voice step."
status: "active"
version: "0.20.0"
---
# Requirement: REQ-003 - Voice step

**Feature:** 0000029-tutorial-proximity
**Source:** US-003
**Priority:** must-have

## User Story

As a learner, I join voice, so that I learn to talk with the people near me.

## Functional Requirements
- Component: canvas-web.
- `CanvasPage` subscribes to the voice manager. It records a `voice-joined` event each time the state moves into `joined`.
- `voice-nearby` passes on one `voice-joined` event since the step began.
- The tutorial never calls `join` itself.

## Acceptance Criteria
- [ ] AC-1: Joining voice completes the step
  - Given the learner at `voice-nearby`
  - When they select **Join voice** and the manager reaches `joined`
  - Then the panel shows "Step complete"
- [ ] AC-2: A blocked microphone keeps the step open
  - Given the learner at `voice-nearby`
  - When the manager reaches `error`
  - Then the page records no `voice-joined` event

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the voice manager state
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: no event on an error state
- [ ] Logging policy: raw value not logged
