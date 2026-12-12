---
title: "Requirement: REQ-001 - Renewal retry"
summary: "A renewal that fails for a network reason keeps the canvas and retries with a backoff."
status: "active"
version: "0.24.12"
---
# Requirement: REQ-001 - Renewal retry

**Feature:** 0000057-silent-renewal-retry
**Source:** US-001
**Priority:** must-have

## User Story

As a signed-in member, I keep my canvas through a short identity provider outage, so I never reload for a blip.

## Functional Requirements
- Component: canvas-web.
- `session.ts` keeps the canvas for any `RenewalError` whose `ended` is false (ADR-0073).
- While the browser is online, the session retries after 1 s, then doubles the wait up to 30 s.
- The status reads "Offline" until a renewal succeeds. A success resets the wait.
- The browser `online` event and `destroy` clear a waiting retry.

## Acceptance Criteria
- [ ] AC-1: An online failure keeps the canvas
  - Given a connected session
  - When a renewal fails with `ended` false while the browser is online
  - Then the access stays granted and the status reads "Offline"
- [ ] AC-2: The session retries with a backoff
  - Given that failure
  - When 1 s passes, then the next renewal fails, then 2 s pass
  - Then the session authenticates again after each wait
  - And a later success returns the status to "Connected"
- [ ] AC-3: A destroyed session stops retrying
  - Given a waiting retry
  - When the page destroys the session
  - Then no further authenticate call happens

## Dependencies
- None

## Input Validation

- [ ] Input source: the identity provider's renewal answer
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the session waits and tries again
- [ ] Logging policy: unchanged
