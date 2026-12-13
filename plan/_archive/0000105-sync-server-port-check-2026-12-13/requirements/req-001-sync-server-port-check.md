---
title: "Requirement: REQ-001 - Sync server port check"
summary: "A bad or busy PORT writes one JSON line that names the port problem."
status: "active"
version: "0.18.23"
---
# Requirement: REQ-001 - Sync server port check

**Feature:** 0000105-sync-server-port-check
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I read one JSON line that names a bad or busy port when the server cannot start.

## Functional Requirements
- Component: sync-server (ADR-0121).
- `main.ts` accepts `PORT` only as an integer from 0 to 65535. It checks it after `DATABASE_URL` and before the TURN settings.
- `createSyncServer` rejects when the port cannot open.
- `main.ts` writes `listen-failed` with the error code for that failure.

## Acceptance Criteria
- [ ] AC-1: Bad port
  - Given `PORT=abc` or `PORT=70000`
  - When the server starts
  - Then it exits 1 with `{"event":"port-config-invalid","reason":"PORT must be an integer from 0 to 65535"}`
  - And it writes no `storage-unavailable` line
- [ ] AC-2: Busy port
  - Given another process listens on the port
  - When the server starts with memory storage
  - Then it exits 1 with one stderr line, `{"event":"listen-failed","code":"EADDRINUSE"}`

## Dependencies
- None

## Input Validation

- [ ] Input source: the `PORT` environment variable
- [ ] Allowed character pattern: `^[0-9]+$`
- [ ] maximum length: a value up to 65535
- [ ] Failure behaviour: exit 1 with one JSON line
- [ ] Logging policy: the line holds no secret and no connection string
