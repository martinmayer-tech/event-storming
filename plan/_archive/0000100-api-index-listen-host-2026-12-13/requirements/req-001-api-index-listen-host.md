---
title: "Requirement: REQ-001 - API index listen host"
summary: "The API index states the host and port the sync server binds."
status: "active"
version: "0.24.3"
---
# Requirement: REQ-001 - API index listen host

**Feature:** 0000100-api-index-listen-host
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I read the address the sync server binds in the API index.

## Functional Requirements
- Component: e2e (ADR-0116).
- `docs/api-index.md` states the host and default port that `src/sync-server/src/main.ts` binds.
- A repo guard fails when the two differ.

## Acceptance Criteria
- [ ] AC-1: Address matches
  - Given `src/main.ts` binds host `0.0.0.0` with default port 1234
  - When the repo guard reads the API index
  - Then the index states `0.0.0.0:1234`
  - And any other listen address fails the guard

## Dependencies
- None

## Input Validation

- [ ] Input source: repo files
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the guard fails with both addresses
- [ ] Logging policy: none
