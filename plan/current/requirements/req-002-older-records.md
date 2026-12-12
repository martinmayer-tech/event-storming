---
title: "Requirement: REQ-002 - Older records"
summary: "Version 1 and 2 records load with no events and heard false."
status: "active"
version: "0.22.0"
---
# Requirement: REQ-002 - Older records

**Feature:** 0000031-tutorial-reload-events
**Source:** US-002
**Priority:** must-have

## User Story

As a returning learner, my saved step from an older version still loads, so that I keep my place.

## Functional Requirements
- Component: canvas-web.
- A version 1 or 2 record loads with its step, its start snapshot, `events: []`, and `heard: false`.
- A version 3 record with a bad `events` or `heard` value still loads its step, with the bad value read as empty or false.

## Acceptance Criteria
- [ ] AC-1: Version 2 loads with no actions
  - Given a stored version 2 record at `history`
  - When the store loads
  - Then it returns `stepId: "history"`, `events: []`, and `heard: false`
- [ ] AC-2: Version 1 loads with no actions
  - Given a stored version 1 record at index 4
  - When the store loads
  - Then it returns `stepId: "timeline"`, `events: []`, and `heard: false`
- [ ] AC-3: Bad action values degrade
  - Given a version 3 record with `events: ["history-opened", "evil", 7, "history-opened"]` and `heard: "yes"`
  - When the store loads
  - Then it returns `events: ["history-opened"]` and `heard: false`

## Dependencies
- REQ-001

## Input Validation

- [ ] Input source: localStorage
- [ ] Allowed character pattern: known event names only
- [ ] maximum length: 3 names
- [ ] Failure behaviour: drop unknown names and duplicates
- [ ] Logging policy: raw value not logged
