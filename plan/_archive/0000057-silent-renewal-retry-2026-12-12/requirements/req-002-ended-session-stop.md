---
title: "Requirement: REQ-002 - Ended session stop"
summary: "A renewal that the provider refuses with a session-ending code still asks for a reload."
status: "active"
version: "0.24.12"
---
# Requirement: REQ-002 - Ended session stop

**Feature:** 0000057-silent-renewal-retry
**Source:** US-002
**Priority:** must-have

## User Story

As a member whose sign-in ended, I still see the reload prompt, so I know to sign in again.

## Functional Requirements
- Component: canvas-web.
- `RenewalError` takes `ended`, true when the provider refused the renewal (ADR-0073).
- `auth.ts` sets `ended` when the failure carries the OAuth code `invalid_grant`, `login_required`, `interaction_required`, or `consent_required`.
- `session.ts` stops with `invalid-token` for an ended renewal, as before.

## Acceptance Criteria
- [ ] AC-1: A refused renewal ends the session
  - Given a session whose provider answers `login_required`
  - When the page asks for a token
  - Then the failure is a `RenewalError` with `ended` true
  - And the canvas shows the reload prompt
- [ ] AC-2: A network failure does not end it
  - Given a renewal that fails with a plain network error while online
  - When the page asks for a token
  - Then the failure has `ended` false and `offline` false

## Dependencies
- None

## Input Validation

- [ ] Input source: the `error` field of the provider's error answer
- [ ] Allowed character pattern: compared against a fixed set of codes
- [ ] maximum length: not applicable
- [ ] Failure behaviour: an unknown code counts as a network failure
- [ ] Logging policy: unchanged
