---
title: "Requirement: REQ-001 - Events stop with a late upgrade"
summary: "The server refuses an event stream admitted during stop, and the stop ends."
status: "active"
version: "0.18.29"
---
# Requirement: REQ-001 - Events stop with a late upgrade

**Feature:** 0000130-events-stop-late-upgrade
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I stop the sync server, so that the stop ends even when an event stream upgrade is in flight.

## Functional Requirements
- Component: sync-server (ADR-0145).
- After the `admit` await, `handleUpgrade` destroys the socket when the server is stopping.

## Acceptance Criteria
- [ ] AC-1: Late admission
  - Given one open event stream and a second upgrade whose auth is pending
  - When `stop()` starts and the auth then resolves
  - Then `stop()` resolves within 2 s
  - And the second client closes without a snapshot

## Dependencies
- ADR-0021

## Input Validation

- [ ] Input source: the upgrade request
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: the socket closes with no response
- [ ] Logging policy: unchanged
