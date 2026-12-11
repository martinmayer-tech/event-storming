---
title: "Requirement: REQ-003 - Presence step"
summary: "Two persons in the presence list complete the presence step."
status: "active"
version: "0.19.0"
---
# Requirement: REQ-003 - Presence step

**Feature:** 0000028-tutorial-collaboration
**Source:** US-003
**Priority:** must-have

## User Story

As a facilitator, I see a second person arrive in the presence list, so that I know who is in the session.

## Functional Requirements
- Component: canvas-web.
- `CanvasPage` counts the presence actors of kind `human` and passes the count as `people`.
- `presence` passes when `people` is two or more.

## Acceptance Criteria
- [ ] AC-1: A second person completes the step
  - Given the learner at `presence` and alone on the canvas
  - When a second person opens the canvas
  - Then the panel shows "Step complete" within 1 s
- [ ] AC-2: An agent does not count
  - Given one person and one agent present
  - When the check runs
  - Then it fails

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the presence push
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: no presence push reads as zero people
- [ ] Logging policy: raw value not logged
