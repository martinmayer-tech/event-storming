---
title: "Requirement: REQ-001 - Health other methods"
summary: "Any method on /health other than GET gets 404 not-found as JSON."
status: "active"
version: "0.18.25"
---
# Requirement: REQ-001 - Health other methods

**Feature:** 0000112-health-other-methods
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I get the documented 404 `not-found` JSON for any method on `/health` other than GET.

## Functional Requirements
- Component: sync-server (ADR-0128).
- The health handler answers any method on `/health` other than GET with 404 and `{"error":"not-found"}` as `application/json`.
- `GET /health` still answers 200 `{"status":"ok"}`, with or without a query string.

## Acceptance Criteria
- [ ] AC-1: Other methods get 404
  - Given a running sync server
  - When a client sends POST, HEAD, PUT, DELETE, or OPTIONS to `/health`
  - Then it gets 404 with `Content-Type: application/json`
  - And the body, if any, is `{"error":"not-found"}`

## Dependencies
- None

## Input Validation

- [ ] Input source: HTTP method and path
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: 404 `not-found`
- [ ] Logging policy: none
