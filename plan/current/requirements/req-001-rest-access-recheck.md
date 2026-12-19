---
title: "Requirement: REQ-001 - REST access recheck"
summary: "A REST write lands only if the caller still has access after the body arrives."
status: "active"
version: "0.24.85"
---
# Requirement: REQ-001 - REST access recheck

**Feature:** 0000133-rest-access-recheck
**Source:** US-001
**Priority:** must-have

## User Story

As an owner, I remove a person or revoke a token, so that no write of theirs lands afterwards.

## Functional Requirements
- Component: sync-server (ADR-0149).
- A document write checks the token, the canvas, the role, and the write right again after the direct connection opens.
- Chat and progress writes do the same after the body arrives.
- A refusal gives the same status and code as the first check.

## Acceptance Criteria
- [ ] AC-1: Member removed or demoted
  - Given an editor whose sticky body is still arriving
  - When the owner removes them or makes them a viewer, and the body then ends
  - Then the server answers 403 `forbidden` or 403 `read-only`
  - And the canvas holds no new sticky
- [ ] AC-2: Agent token revoked
  - Given an editor token whose sticky body is still arriving
  - When the owner revokes the token, and the body then ends
  - Then the server answers 401 `invalid-token`
  - And the canvas holds no new sticky
- [ ] AC-3: Chat and progress
  - Given a member whose chat or progress body is still arriving
  - When the owner removes them, and the body then ends
  - Then the server answers 403 `forbidden` and stores nothing

## Dependencies
- ADR-0019, ADR-0020, ADR-0021

## Input Validation

- [ ] Input source: the access state after the body arrives
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: 401 or 403 with the same code as the first check
- [ ] Logging policy: one `rejected` line, with no body and no token
