---
title: "Requirement: REQ-001 - Size and rate limits for signed-in users"
summary: "Each limit stops abuse and stays far above the workshop targets."
status: "active"
version: "0.24.87"
---
# Requirement: REQ-001 - Size and rate limits for signed-in users

**Feature:** 0000135-signed-in-user-limits
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I want the server to hold each person to fair limits, so that nobody can slow my workshop.

## Functional Requirements
- Component: board-model, sync-server, canvas-web (ADR-0151).
- A canvas holds at most 20,000 stickies. Edits, moves, and deletes still work on a full canvas.
- One person owns at most 500 canvases. Canvases that others share do not count.
- One caller may make 300 REST calls in 10 s, and 100 of them may write.

## Acceptance Criteria
- [ ] AC-1: Sticky cap
  - Given a canvas at the cap
  - When a browser, a Yjs agent, or a REST call adds a sticky
  - Then the server refuses the add and the stored canvas stays at the cap
  - And an edit and a delete still pass
- [ ] AC-2: Owner cap
  - Given a person who owns the most canvases allowed
  - When that person opens an unclaimed canvas
  - Then the server refuses with `canvas-limit` and claims nothing
  - And that person still opens their own canvases
- [ ] AC-3: Call limit
  - Given a caller at the limit
  - When the caller makes one more call
  - Then the server answers 429 `rate-limited` and reads no canvas
  - And another caller still gets an answer

## Dependencies
- ADR-0020, ADR-0049, ADR-0112

## Input Validation

- [ ] Input source: REST calls, Yjs updates, and WebSocket connections
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: 20,000 stickies, 500 canvases, and 300 calls in 10 s
- [ ] Failure behaviour: 409 `canvas-full`, 429 `rate-limited`, or the close reason `canvas-limit`
- [ ] Logging policy: the canvas id and the reason, and no body
