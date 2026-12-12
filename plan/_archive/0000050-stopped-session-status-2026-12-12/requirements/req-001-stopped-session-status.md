---
title: "Requirement: REQ-001 - Stopped session status"
summary: "Once sign-out stops the session, the status line reads Not syncing and no late provider event changes it."
status: "active"
version: "0.24.6"
---
# Requirement: REQ-001 - Stopped session status

**Feature:** 0000050-stopped-session-status
**Source:** US-001
**Priority:** must-have

## User Story

As a signed-in person, I see that the canvas no longer syncs once sign-out has stopped it, so I never trust a dead link.

## Functional Requirements
- Component: canvas-web.
- `ConnectionStatus` gains `stopped`. `destroy` sets it and tells each status listener before it clears them (ADR-0066).
- After `destroy`, a provider event never changes the status.
- The status line shows "Not syncing" with the class `status-stopped`.

## Acceptance Criteria
- [ ] AC-1: A stopped session reports stopped
  - Given a connected session
  - When sign-out calls `destroy`
  - Then each status listener hears `stopped`, and the session status stays `stopped`
  - But a later provider event leaves it at `stopped`
- [ ] AC-2: The page shows Not syncing
  - Given the canvas page for a session that stops
  - When the session reports `stopped`
  - Then the status line reads "Not syncing"

## Dependencies
- None

## Input Validation

- [ ] Input source: none. The state comes from the session.
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: not applicable
- [ ] Logging policy: the session logs nothing new
