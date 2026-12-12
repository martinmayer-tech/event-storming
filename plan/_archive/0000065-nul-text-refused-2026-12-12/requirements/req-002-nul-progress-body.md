---
title: "Requirement: REQ-002 - NUL progress body"
summary: "A tutorial progress body with U+0000 in a string or key gets 400 invalid-body."
status: "active"
version: "0.18.6"
---
# Requirement: REQ-002 - NUL progress body

**Feature:** 0000065-nul-text-refused
**Source:** US-002
**Priority:** must-have

## User Story

As an API client, a progress body that holds a NUL character gets 400 `invalid-body`, not 500.

## Functional Requirements
- Component: sync-server (ADR-0081).
- `isProgressRecord` returns false when any string or object key in the body holds U+0000.
- `isProgressRecord` also returns false for a body nested 32 levels or more, so no walk overflows the stack.
- `PUT /tutorial-progress` then answers 400 `invalid-body`, as for any other bad body.

## Acceptance Criteria
- [ ] AC-1: The route refuses a NUL body
  - Given a member's token
  - When the member puts a version 3 record whose start phase holds U+0000
  - Then the route answers 400 `invalid-body`
  - And a later GET returns no record

## Dependencies
- None

## Input Validation

- [ ] Input source: `PUT /api/v1/canvases/{canvasId}/tutorial-progress`
- [ ] Allowed character pattern: JSON with no U+0000 in any string or key, nested under 32 levels
- [ ] maximum length: 262144 bytes, unchanged
- [ ] Failure behaviour: 400 `invalid-body`
- [ ] Logging policy: unchanged
