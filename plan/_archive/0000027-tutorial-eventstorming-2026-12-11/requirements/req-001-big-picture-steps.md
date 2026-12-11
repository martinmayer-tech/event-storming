---
title: "Requirement: REQ-001 - Big Picture steps"
summary: "Steps to arrange the timeline, add people and systems, and mark hotspots."
status: "active"
version: "0.18.0"
---
# Requirement: REQ-001 - Big Picture steps

**Feature:** 0000027-tutorial-eventstorming
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I arrange the timeline and add people, systems, and hotspots, so that I can run a Big Picture session.

## Functional Requirements
- Component: canvas-web, `TUTORIAL_STEPS` in `src/tutorial.ts`, after `timeline`:
  - `arrange-timeline`: two domain events moved at least 50 canvas units since the step began. `movedStickies` counts them.
  - `people-and-systems`: one new actor and one new external system.
  - `hotspots`: one new hotspot. The body names walkthrough and reverse narrative as spoken checks.
- Each of the three steps has section "Big Picture".

## Acceptance Criteria
- [ ] AC-1: Arranging needs two moves
  - Given a start snapshot with three domain events
  - When one moves 60 units, and then a second moves 50 units
  - Then the check fails after the first move and passes after the second
- [ ] AC-2: People and systems need both kinds
  - Given a start snapshot
  - When a new actor joins, and then a new external system joins
  - Then the check fails after the actor and passes after the system
- [ ] AC-3: A peer's hotspot completes the step
  - Given two browsers on one canvas, the learner at `hotspots`
  - When the peer adds a hotspot
  - Then the learner's panel shows "Step complete" within 1 s

## Dependencies
- None

## Input Validation

- [ ] Input source: canvas snapshots
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: an unmet check keeps the step open
- [ ] Logging policy: raw value not logged
