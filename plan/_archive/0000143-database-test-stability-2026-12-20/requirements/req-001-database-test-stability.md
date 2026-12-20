---
title: "Requirement: REQ-001 - Stable database and order tests"
summary: "The sync-server suite holds with ties and machine pauses."
status: "active"
version: "0.18.35"
---
# Requirement: REQ-001 - Stable database and order tests

**Feature:** 0000143-database-test-stability
**Source:** US-001
**Priority:** must-have

## User Story

As the agent, I run the sync-server suite on a busy machine, so that a failure means a real fault.

## Functional Requirements
- Component: sync-server (ADR-0160).
- The kind filter and export tests compare stickies without relying on list position for one millisecond.
- `resetDatabase` drops all eight tables in one statement.
- The sync-server Vitest config sets `testTimeout` and `hookTimeout` to 30 s.

## Acceptance Criteria
- [ ] AC-1: Tie
  - Given `Date.now` frozen for the kind filter and export tests
  - When the tests run 6 times
  - Then each run passes
- [ ] AC-2: Pause
  - Given the sync-server Vitest config and `test/pg.ts`
  - When a repo test reads them
  - Then both limits read 30000
  - And `resetDatabase` sends one drop statement

## Dependencies
- ADR-0004

## Input Validation

- [ ] Input source: test fixtures only
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a test fails with its message
- [ ] Logging policy: unchanged
