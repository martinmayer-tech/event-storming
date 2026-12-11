---
title: "Requirement: REQ-002 - Process and design steps"
summary: "Steps for the Process Modelling and Software Design phases, with a section per step."
status: "active"
version: "0.18.0"
---
# Requirement: REQ-002 - Process and design steps

**Feature:** 0000027-tutorial-eventstorming
**Source:** US-002
**Priority:** must-have

## User Story

As a modeller, I add commands, policies, read models, and aggregates in their phases, so that I learn the later formats.

## Functional Requirements
- Component: canvas-web, after `hotspots`:
  - `process-modelling`: the phase is Process Modelling.
  - `commands`, `policies`, `read-models`: one new sticky of that kind each.
  - `software-design`: the phase is Software Design.
  - `aggregates`: one new aggregate.
- `TutorialStep` gains `section`. The panel shows the section above "Step {n} of {total}".
- Every step from 0000026 takes section "Big Picture", apart from `finish`, which takes "Wrap-up".

## Acceptance Criteria
- [ ] AC-1: The steps run in order with sections
  - Given `TUTORIAL_STEPS`
  - When a test reads the ids and sections
  - Then the 16 ids run from `welcome` to `finish` in the design order, each with its section
- [ ] AC-2: Each kind step passes only on its kind
  - Given a start snapshot for `commands`, `policies`, `read-models`, and `aggregates`
  - When a sticky of another kind joins, and then one of the step's kind
  - Then each check fails first and passes second
- [ ] AC-3: Phase steps read the phase
  - Given a canvas in Big Picture
  - When the phase moves to Process Modelling and then Software Design
  - Then `process-modelling` and then `software-design` pass

## Dependencies
- REQ-001: the step order

## Input Validation

- [ ] Input source: canvas snapshots
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: an unmet check keeps the step open
- [ ] Logging policy: raw value not logged
