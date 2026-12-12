---
title: "Requirement: REQ-001 - Storage error logs"
summary: "A failed tutorial progress query or history page read logs storage-error with its pg code."
status: "active"
version: "0.18.1"
---
# Requirement: REQ-001 - Storage error logs

**Feature:** 0000038-storage-error-codes
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I see the storage code of each failed tutorial progress or history query, so that I can find the cause.

## Functional Requirements
- Component: sync-server.
- A new `storageError.ts` exports `errorCode`. It returns the string `code` of an error, or `undefined`.
- The access, agent token, and canvas stores import it in place of their own copies.
- `createPostgresTutorialProgressStore` takes `log`. A failed `get` or `put` logs `storage-error` with `canvasId` and `code`, then throws the same error.
- `createPostgresHistoryStore` takes `log`. A failed `page` logs the same line, then throws.
- The routes still answer 500 `server-error`.

## Acceptance Criteria
- [ ] AC-1: A failed query logs its code
  - Given a pool whose query rejects with a pg code
  - When the tutorial progress store reads or writes, or the history store reads a page
  - Then the store logs one `storage-error` line with the canvas id and that code
  - And the store throws the same error
- [ ] AC-2: The line holds no record or subject
  - Given the same failure
  - When the store logs it
  - Then the line holds only the keys `event`, `canvasId`, and `code`

## Dependencies
- None

## Input Validation

- [ ] Input source: the pg error
- [ ] Allowed character pattern: the `code` string only
- [ ] maximum length: a pg code of 5 characters
- [ ] Failure behaviour: a missing code logs no `code` value
- [ ] Logging policy: raw value not logged
