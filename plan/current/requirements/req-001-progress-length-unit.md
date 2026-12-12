---
title: "Requirement: REQ-001 - Progress length unit"
summary: "The progress check counts the step id and event names in code points."
status: "active"
version: "0.18.19"
---
# Requirement: REQ-001 - Progress length unit

**Feature:** 0000093-progress-length-unit
**Source:** US-001
**Priority:** must-have

## User Story

As a client, I get the length limits the spec states.

## Functional Requirements
- Component: sync-server (ADR-0109).
- `isProgressRecord` counts the step id and each event name in code points.
- The limits stay 1 to 64 for the step id and 32 for an event name.

## Acceptance Criteria
- [ ] AC-1: Code point limits
  - Given a progress record with a step id of 64 emoji and an event name of 32 emoji
  - When a member sends it to PUT
  - Then the route answers 204
  - And a step id of 65 emoji or an event name of 33 emoji gets 400 `invalid-body`

## Dependencies
- None

## Input Validation

- [ ] Input source: the PUT body
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 64 code points for the step id, 32 for an event name
- [ ] Failure behaviour: 400 `invalid-body`
- [ ] Logging policy: unchanged
