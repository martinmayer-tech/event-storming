---
title: "Requirement: REQ-001 - Proximity section"
summary: "A Proximity section of three steps before the finish."
status: "active"
version: "0.20.0"
---
# Requirement: REQ-001 - Proximity section

**Feature:** 0000029-tutorial-proximity
**Source:** US-001
**Priority:** must-have

## User Story

As a learner, I reach a Proximity section after the history step, so that I learn how nearness works on the canvas.

## Functional Requirements
- Component: canvas-web, `TUTORIAL_STEPS` in `src/tutorial.ts`, after `history`:
  - `proximity`: an intro with no check. It names the 1,000-unit reach.
  - `chat-nearby` and `voice-nearby`, as REQ-002 and REQ-003 set.
- Each of the three steps has section "Proximity".
- The finish body names no later section.

## Acceptance Criteria
- [ ] AC-1: The section sits before the finish
  - Given the step list
  - When the panel reaches the step after `history`
  - Then it reads section "Proximity", and `finish` stays last as step 23
- [ ] AC-2: The finish points nowhere else
  - Given the finish step
  - When the learner reads it
  - Then its body names no later section

## Dependencies
- None

## Input Validation

- [ ] Input source: step data
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: raw value not logged
