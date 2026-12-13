---
title: "Requirement: REQ-001 - Memory invite order"
summary: "Both access stores list a re-invited email last."
status: "active"
version: "0.18.20"
---
# Requirement: REQ-001 - Memory invite order

**Feature:** 0000094-memory-invite-order
**Source:** US-001
**Priority:** must-have

## User Story

As an owner, I see invites in the same order whichever store runs.

## Functional Requirements
- Component: sync-server (ADR-0110).
- The memory access store lists invites by invite time, as the PostgreSQL store does.
- A re-invite moves the email to the end of the list.

## Acceptance Criteria
- [ ] AC-1: Re-invite order
  - Given an owner who invites one email, then a second, then the first again
  - When the owner reads the access list
  - Then both stores list the second email before the first
  - And the first email holds its new role

## Dependencies
- None

## Input Validation

- [ ] Input source: unchanged
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: unchanged
- [ ] Logging policy: unchanged
