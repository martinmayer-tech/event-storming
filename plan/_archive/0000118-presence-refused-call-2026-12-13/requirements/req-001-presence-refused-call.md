---
title: "Requirement: REQ-001 - Presence refused call"
summary: "A canvas route call that the server refuses with 403 marks no presence."
status: "active"
version: "0.18.28"
---
# Requirement: REQ-001 - Presence refused call

**Feature:** 0000118-presence-refused-call
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas member, I see an actor in presence only after the server accepted its call.

## Functional Requirements
- Component: sync-server (ADR-0134).
- The dispatch runs the viewer `read-only` check and the person-only route check before it marks presence.
- A call refused with 403 marks no presence.

## Acceptance Criteria
- [ ] AC-1: Refused call marks no presence
  - Given a viewer agent token on a canvas
  - When the agent calls `GET /tutorial-progress` and `POST /stickies`, and both get 403
  - Then the owner's presence list holds no entry for the agent
  - And each refusal keeps its code, `forbidden` or `read-only`

## Dependencies
- None

## Input Validation

- [ ] Input source: canvas route calls
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: 403 with no presence entry
- [ ] Logging policy: unchanged
