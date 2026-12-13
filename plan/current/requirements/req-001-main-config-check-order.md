---
title: "Requirement: REQ-001 - Main config check order"
summary: "The sync server checks DATABASE_URL before the TURN settings, as its contract states."
status: "active"
version: "0.18.22"
---
# Requirement: REQ-001 - Main config check order

**Feature:** 0000099-main-config-check-order
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I see the start-up failure the contract names first, so I fix settings in the documented order.

## Functional Requirements
- Component: sync-server (ADR-0115).
- `src/main.ts` checks the issuer, the origins, `DATABASE_URL`, then the TURN settings.

## Acceptance Criteria
- [ ] AC-1: Storage before TURN
  - Given no `DATABASE_URL`, no `SYNC_STORAGE`, and a bad `TURN_URLS`
  - When the server starts
  - Then it exits 1 with `storage-unavailable`
  - And stderr holds no `turn-config-invalid` line

## Dependencies
- None

## Input Validation

- [ ] Input source: environment variables
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: exit 1 with one JSON line on stderr
- [ ] Logging policy: unchanged. No line holds a secret or the connection string.
