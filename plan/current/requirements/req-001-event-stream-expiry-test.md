---
title: "Requirement: REQ-001 - Event stream expiry test"
summary: "The event stream expiry test gives its token at least 1 s of life, so it fails only when the server fails to close the stream."
status: "active"
version: "0.18.4"
---
# Requirement: REQ-001 - Event stream expiry test

**Feature:** 0000049-event-stream-expiry-test
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I trust a failed expiry test to mean a server fault, so CI failures stay meaningful.

## Functional Requirements
- Component: sync-server tests.
- The expiry test waits until at least 900 ms into a clock second, then signs a 2-second token (ADR-0065).
- The token then holds between 1,000 ms and 1,100 ms of life when the stream opens.
- The test still expects a 4401 close at expiry.

## Acceptance Criteria
- [ ] AC-1: The test meets its worst case on every run
  - Given a token signed at least 900 ms into a clock second
  - When the test opens the event stream
  - Then the stream opens and sends its snapshot
- [ ] AC-2: The test still proves the close at expiry
  - Given that open stream
  - When the token reaches its `exp`
  - Then the server closes the stream with 4401
  - But a 1-second token signed that late fails to open, as the old test did at random

## Dependencies
- None

## Input Validation

- [ ] Input source: none. The test signs its own token.
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the test names the refused status
- [ ] Logging policy: the test logs no token
