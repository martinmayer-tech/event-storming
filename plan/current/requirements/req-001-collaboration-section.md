---
title: "Requirement: REQ-001 - Collaboration section"
summary: "A Collaboration section before the finish, and an activity input to step checks."
status: "active"
version: "0.19.0"
---
# Requirement: REQ-001 - Collaboration section

**Feature:** 0000028-tutorial-collaboration
**Source:** US-001
**Priority:** must-have

## User Story

As a learner, I reach a Collaboration section after the technology step, so that I learn to work with others.

## Functional Requirements
- Component: canvas-web, `TUTORIAL_STEPS` in `src/tutorial.ts`, after `technology-notes`:
  - `collaboration`: an intro with no check.
  - `share-canvas`, `presence`, and `history`, as REQ-002 to REQ-004 set.
- Each of the four steps has section "Collaboration".
- A check takes a third argument, `TutorialActivity`, with `people` (persons present) and `events` (tutorial events since the step began).
- `TutorialPanel` takes `people` and `events` props. It counts only events after the step began.
- Events live in page memory. Stored progress keeps version 2 with no change.

## Acceptance Criteria
- [ ] AC-1: The section sits before the finish
  - Given the step list
  - When the panel reaches the step after `technology-notes`
  - Then it reads section "Collaboration", and `finish` stays last
- [ ] AC-2: Saved progress keeps its step
  - Given stored progress at `finish` from 0000027
  - When the panel loads it
  - Then it opens at `finish`, now step 20 of 20
- [ ] AC-3: Earlier events do not count
  - Given an event in the page before the step began
  - When the step begins
  - Then the check reads no events

## Dependencies
- None

## Input Validation

- [ ] Input source: page events and the presence push
- [ ] Allowed character pattern: event names from a fixed union
- [ ] maximum length: not applicable
- [ ] Failure behaviour: an unmet check keeps the step open
- [ ] Logging policy: raw value not logged
