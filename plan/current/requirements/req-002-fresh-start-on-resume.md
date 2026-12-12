---
title: "Requirement: REQ-002 - Fresh start on resume"
summary: "A trimmed start keeps the browser start for the same step, or takes a fresh snapshot when the panel opens."
status: "active"
version: "0.23.2"
---
# Requirement: REQ-002 - Fresh start on resume

**Feature:** 0000036-tutorial-progress-snapshot-size
**Source:** US-002
**Priority:** must-have

## User Story

As a learner, a resumed step checks my actions from the resume, so that old stickies never complete a step for me.

## Functional Requirements
- Component: canvas-web.
- `pullTutorialProgress` keeps the browser start snapshot when a trimmed server record names the same step as the browser copy.
- Otherwise it saves the trimmed record to the browser copy.
- When the tutorial panel opens on a trimmed start, it takes a snapshot of the canvas as the start, clears the flag, and saves.

## Acceptance Criteria
- [ ] AC-1: The browser start wins for the same step
  - Given a browser copy at step `history` with a full start, and a trimmed server record at `history`
  - When the pull runs
  - Then the browser copy keeps its start snapshot and takes the server events and heard state
- [ ] AC-2: The panel takes a fresh start on open
  - Given a trimmed record at a step that counts new domain events, on a canvas with domain events
  - When the person opens the tutorial panel
  - Then the step shows as not complete, and the saved start holds the canvas stickies with no flag

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: the server record and the browser copy
- [ ] Allowed character pattern: as `parseProgressRecord` checks today
- [ ] maximum length: not applicable
- [ ] Failure behaviour: a bad server record leaves the browser copy, as today
- [ ] Logging policy: raw value not logged
