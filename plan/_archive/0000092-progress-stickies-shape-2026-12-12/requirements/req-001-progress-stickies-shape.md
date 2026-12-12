---
title: "Requirement: REQ-001 - Progress stickies shape"
summary: "The progress record check refuses a start sticky that is not an object."
status: "active"
version: "0.18.18"
---
# Requirement: REQ-001 - Progress stickies shape

**Feature:** 0000092-progress-stickies-shape
**Source:** US-001
**Priority:** must-have

## User Story

As a client, I get a refusal for a progress record the spec forbids.

## Functional Requirements
- Component: sync-server (ADR-0108).
- `isProgressRecord` refuses a record whose `start.stickies` holds a value that is not a plain object.
- A list of objects, or an empty list, stays valid.

## Acceptance Criteria
- [ ] AC-1: Non-object start sticky
  - Given a progress record whose start sticky list holds a number, a string, null, or an array
  - When a member sends it to PUT
  - Then the route answers 400 `invalid-body` and stores nothing
  - And a record with a list of objects saves

## Dependencies
- None

## Input Validation

- [ ] Input source: the PUT body
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged, 256 KiB body
- [ ] Failure behaviour: 400 `invalid-body`
- [ ] Logging policy: unchanged
