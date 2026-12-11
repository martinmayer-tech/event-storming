---
title: "Requirement: REQ-002 - Chaotic exploration steps"
summary: "Six steps teach a Big Picture start: phase, domain events, and the timeline."
status: "active"
version: "0.17.0"
---
# Requirement: REQ-002 - Chaotic exploration steps

**Feature:** 0000026-tutorial-engine
**Source:** US-002
**Priority:** must-have

## User Story

As a facilitator, I learn to set Big Picture, add domain events, and arrange them, so that I can start a session.

## Functional Requirements
- Component: canvas-web, `TUTORIAL_STEPS` in `src/tutorial.ts`, in this order:
  1. `welcome`: EventStorming maps a business process with sticky notes. A Big Picture session starts with chaotic exploration. A link to https://www.eventstorming.com/ opens in a new tab. No check.
  2. `big-picture`: set the canvas phase to Big Picture. Check: the phase is `big-picture`.
  3. `first-event`: add an orange domain event in the past tense, such as "Order placed". Check: one new domain event.
  4. `chaotic-exploration`: add four more domain events without discussion. Check: four new domain events.
  5. `timeline`: move a domain event to start a timeline from left to right. Check: a domain event moved at least 50 canvas units.
  6. `finish`: a summary, and that later sections cover the timeline, hotspots, and collaboration. No check.
- Each step body states that work by any collaborator on the canvas counts.

## Acceptance Criteria
- [ ] AC-1: The steps run in order
  - Given `TUTORIAL_STEPS`
  - When a test reads the ids
  - Then they are `welcome`, `big-picture`, `first-event`, `chaotic-exploration`, `timeline`, and `finish`
- [ ] AC-2: Each check passes only on its canvas work
  - Given a start snapshot for each checked step
  - When the current snapshot holds the step's work, and then lacks one part of it
  - Then the check passes for the first and fails for the second
- [ ] AC-3: Moves below 50 canvas units do not count
  - Given a domain event at (0, 0) in the start snapshot of `timeline`
  - When it moves to (30, 30) and then to (50, 0)
  - Then the check fails and then passes

## Dependencies
- REQ-001: the engine

## Input Validation

- [ ] Input source: canvas snapshots from REQ-001
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: an unmet check keeps the step open
- [ ] Logging policy: raw value not logged
